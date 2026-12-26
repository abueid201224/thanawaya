import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Plus,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Trash2,
  Volume2,
  X
} from 'lucide-react';
import type { DailyScheduleSlot } from '../types';
import { useAccessibleModal } from '../hooks/useAccessibleModal';
import {
  COACHING_TONE_LABELS_AR,
  DAYS_OF_WEEK_AR,
  PEAK_ENERGY_LABELS_AR,
  calculateBacklogSharePercent,
  createDefaultOnboardingProfile,
  createLateNightBacklogStressProfile,
  dispatchSmartReminder,
  generateSmartScheduleFromOnboarding,
  getBrowserNotificationPermission,
  getRecommendedSleepRangeForAge,
  isMinimumSleepMet,
  requestBrowserNotificationPermission,
  type BacklogLevel,
  type CoachingTone,
  type FixedLessonCommitment,
  type NotificationPermissionState,
  type OnboardingProfile,
  type OnboardingSubjectState,
  type PeakEnergyWindow,
  type SmartCoachingPlan,
  type SubjectDifficulty
} from '../services/onboardingScheduleService';
import { resilientAudio } from '../services/resilientAudioService';

export interface OnboardingWizardViewProps {
  initialStage?: 'welcome' | 'wizard';
  initialProfile?: OnboardingProfile;
  isModal?: boolean;
  onComplete: (result: {
    profile: OnboardingProfile;
    schedule: DailyScheduleSlot[];
    coachingPlan: SmartCoachingPlan;
  }) => void;
  onSkip?: () => void;
  onCancel?: () => void;
}

const WIZARD_STEPS: Array<{ step: 1 | 2 | 3 | 4; shortTitle: string; fullTitle: string }> = [
  { step: 1, shortTitle: 'الروتين والنشاط', fullTitle: 'روتين اليوم والنشاط الحيوي' },
  { step: 2, shortTitle: 'الدروس الثابتة', fullTitle: 'مواعيد الدروس والالتزامات الثابتة' },
  { step: 3, shortTitle: 'المواد والتراكمات', fullTitle: 'حالة المواد المقررة والتراكمات' },
  { step: 4, shortTitle: 'التنبيهات والتحفيز', fullTitle: 'تفضيلات التنبيهات والتحفيز' }
];

export const OnboardingWizardView: React.FC<OnboardingWizardViewProps> = ({
  initialStage = 'welcome',
  initialProfile,
  isModal = false,
  onComplete,
  onSkip,
  onCancel
}) => {
  const [stage, setStage] = useState<'welcome' | 'wizard'>(initialStage);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [profile, setProfile] = useState<OnboardingProfile>(() =>
    initialProfile ? { ...initialProfile } : createDefaultOnboardingProfile()
  );
  const dialogRef = useAccessibleModal<HTMLDivElement>({
    isOpen: Boolean(isModal),
    onClose: () => onCancel?.()
  });

  // Step 2: Lesson draft builder
  const [lessonSubject, setLessonSubject] = useState('');
  const [lessonStart, setLessonStart] = useState('15:30');
  const [lessonEnd, setLessonEnd] = useState('17:30');
  const [lessonCommute, setLessonCommute] = useState('30');
  const [lessonDays, setLessonDays] = useState<number[]>([6, 2]); // السبت والثلاثاء
  const [lessonError, setLessonError] = useState('');

  // Step 3: Custom subject draft
  const [customSubjectName, setCustomSubjectName] = useState('');
  const [customSubjectDifficulty, setCustomSubjectDifficulty] = useState<SubjectDifficulty>('medium');

  // Step 4: Notification permission state & preview notice
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermissionState>(() =>
    getBrowserNotificationPermission()
  );
  const [testReminderToast, setTestReminderToast] = useState<{
    titleAr: string;
    bodyAr: string;
    viaLabel: string;
  } | null>(null);

  const sleepStatus = useMemo(
    () => isMinimumSleepMet(profile.wakeTime, profile.sleepTime, profile.studentAge ?? 17),
    [profile.wakeTime, profile.sleepTime, profile.studentAge]
  );

  const sleepAgeRecommendation = useMemo(
    () => getRecommendedSleepRangeForAge(profile.studentAge ?? 17),
    [profile.studentAge]
  );

  const handleRunLateNightStressTest = () => {
    const stressProfile = createLateNightBacklogStressProfile(profile.studentAge ?? 17);
    const generated = generateSmartScheduleFromOnboarding(stressProfile);
    resilientAudio.playAttentionChime();
    onComplete({
      profile: stressProfile,
      schedule: generated.schedule,
      coachingPlan: generated.coachingPlan
    });
  };

  const liveBacklogShare = useMemo(
    () => calculateBacklogSharePercent(profile.subjects),
    [profile.subjects]
  );

  const toggleLessonDay = (dayIdx: number) => {
    setLessonDays((prev) =>
      prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx]
    );
  };

  const handleAddLesson = () => {
    const cleanName = lessonSubject.trim();
    if (!cleanName) {
      setLessonError('أدخل اسم المادة أو الالتزام الثابت أولاً.');
      return;
    }
    if (lessonStart >= lessonEnd) {
      setLessonError('يجب أن يكون وقت نهاية الدرس بعد وقت البداية.');
      return;
    }
    if (lessonDays.length === 0) {
      setLessonError('اختر يوماً واحداً على الأقل من أيام الأسبوع.');
      return;
    }
    const commuteVal = Math.max(0, Math.min(240, Number.parseInt(lessonCommute || '0', 10) || 0));
    const newLesson: FixedLessonCommitment = {
      id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subjectNameAr: cleanName,
      daysOfWeek: [...lessonDays].sort((a, b) => a - b),
      timeStart: lessonStart,
      timeEnd: lessonEnd,
      commuteRoundTripMinutes: commuteVal
    };
    setProfile((prev) => ({
      ...prev,
      fixedLessons: [...prev.fixedLessons, newLesson]
    }));
    setLessonSubject('');
    setLessonError('');
  };

  const handleRemoveLesson = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      fixedLessons: prev.fixedLessons.filter((l) => l.id !== id)
    }));
  };

  const updateSubject = (id: string, patch: Partial<OnboardingSubjectState>) => {
    setProfile((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) => (sub.id === id ? { ...sub, ...patch } : sub))
    }));
  };

  const handleAddCustomSubject = () => {
    const cleanName = customSubjectName.trim();
    if (!cleanName) return;
    const slug = `CUSTOM_${Date.now().toString(36).toUpperCase()}`;
    const nextSubject: OnboardingSubjectState = {
      id: `sub_${Date.now()}`,
      subjectCode: slug,
      nameAr: cleanName,
      progressPercent: 40,
      backlogLevel: 'none',
      backlogTopicsNote: '',
      difficulty: customSubjectDifficulty,
      isCustom: true
    };
    setProfile((prev) => ({
      ...prev,
      subjects: [...prev.subjects, nextSubject]
    }));
    setCustomSubjectName('');
  };

  const handleRemoveCustomSubject = (id: string) => {
    setProfile((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((s) => s.id !== id)
    }));
  };

  const handleRequestNotifications = async () => {
    const nextPermission = await requestBrowserNotificationPermission();
    setNotificationPermission(nextPermission);
    setProfile((prev) => ({
      ...prev,
      reminders: {
        ...prev.reminders,
        browserNotificationsEnabled: nextPermission === 'granted'
      }
    }));
    if (nextPermission === 'granted') {
      resilientAudio.playSuccessChime();
    } else {
      resilientAudio.playAttentionChime();
    }
  };

  const handleTestReminder = () => {
    const toneMeta = COACHING_TONE_LABELS_AR[profile.reminders.coachingTone];
    const res = dispatchSmartReminder(
      {
        titleAr: 'تجربة تنبيه المذاكرة الذكي',
        bodyAr: toneMeta.sampleMessage
      },
      { browserNotificationsEnabled: profile.reminders.browserNotificationsEnabled }
    );
    if (res.shouldPlayAudio) {
      resilientAudio.playSuccessChime();
    }
    setTestReminderToast({
      titleAr: res.titleAr,
      bodyAr: res.bodyAr,
      viaLabel:
        res.deliveredVia === 'browser_notification'
          ? 'تم الإرسال عبر إشعارات المتصفح + تنبيه صوتي'
          : 'تم الإرسال عبر التنبيه المرئي والصوتي داخل التطبيق'
    });
  };

  const handleGenerateSchedule = () => {
    const finalProfile: OnboardingProfile = {
      ...profile,
      updatedAt: new Date().toISOString()
    };
    const generated = generateSmartScheduleFromOnboarding(finalProfile);
    resilientAudio.playSuccessChime();
    onComplete({
      profile: finalProfile,
      schedule: generated.schedule,
      coachingPlan: generated.coachingPlan
    });
  };

  const dayNameByIndex = (idx: number) =>
    DAYS_OF_WEEK_AR.find((d) => d.index === idx)?.shortAr || '';

  const wrapperClass = isModal
    ? 'fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto'
    : 'min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center py-6 px-4 sm:px-6 lg:px-8';

  const cardContainerClass = isModal
    ? 'w-full max-w-4xl bg-[#f4f6fa] dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col'
    : 'w-full max-w-4xl mx-auto bg-[#f4f6fa] dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden';

  return (
    <div
      dir="rtl"
      className={wrapperClass}
      role={isModal ? 'dialog' : undefined}
      aria-modal={isModal || undefined}
      aria-labelledby={isModal ? 'onboarding-modal-title' : undefined}
    >
      <div ref={isModal ? dialogRef : undefined} tabIndex={isModal ? -1 : undefined} className={cardContainerClass}>
        {/* STAGE 1: WELCOME SCREEN */}
        {stage === 'welcome' && (
          <div className="p-6 sm:p-10 space-y-8">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-bold text-blue-700 dark:text-blue-400 tracking-wide">
                  Thanaweya Amma Math Copilot · الصف الثالث الثانوي (علمي رياضة)
                </p>
                <h1 id={isModal ? 'onboarding-modal-title' : undefined} className="text-2xl sm:text-4xl font-extrabold text-slate-950 dark:text-white leading-[1.48] tracking-normal">
                  أهلاً بك! لنبنِ يومك الدراسي على مقاس تركيزك والتزاماتك
                </h1>
                <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                  في دقيقتين فقط، سيُنشئ لك المخطط الذكي جدولاً شخصياً محلياً بالكامل يعتمد على معايير{' '}
                  <strong className="text-slate-950 dark:text-white font-bold">الدراسة النشطة (Active Recall)</strong>{' '}
                  و<strong className="text-slate-950 dark:text-white font-bold">التكرار المتباعد (Spaced Repetition)</strong>{' '}
                  دون أن يتعارض مع نومك أو دروسك أو صلاتك.
                </p>
              </div>
              {isModal && onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  aria-label="إغلاق معالج الإعداد"
                  className="p-2 rounded-xl text-slate-800 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Three Feature Cards (Flat hairline border, zero pill clutter, zero accent stripes) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                  جدولة مرنة حول الدروس والنوم
                </h2>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  يخصم تلقائياً مواعيد النوم الصحي، الدروس الخصوصية، وقت المواصلات، الصلوات، والوجبات قبل توزيع المذاكرة.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                  معالجة التراكمات مع الجديد
                </h2>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  يخصص 25% إلى 40% من وقتك اليومي لتعويض التراكمات بتوازن مدروس مع الدروس الجديدة حتى لا يطغى أحدهما.
                </p>
              </div>

              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="w-10 h-10 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <h2 className="text-sm font-bold text-slate-950 dark:text-white">
                  تنبيهات ذكية وتحفيز مستمر
                </h2>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  اختر نبرة التوجيه المفضلة لديك مع إشعارات بداية الجلسة، استراحة البومودورو، والمراجعة المسائية السريعة.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setStage('wizard')}
                className="min-h-[46px] px-6 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>ابدأ الآن وإعداد يومك الدراسي</span>
              </button>

              {onSkip && (
                <button
                  type="button"
                  onClick={onSkip}
                  className="min-h-[46px] px-5 py-3 rounded-xl bg-[#f4f6fa] dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
                >
                  تخطي مؤقتاً واستخدام الجدول الافتراضي
                </button>
              )}
            </div>
          </div>
        )}

        {/* STAGE 2: 4-STEP MULTI-STEP WIZARD */}
        {stage === 'wizard' && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Wizard Header + Progress Bar */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 space-y-4 shrink-0 bg-slate-50/80 dark:bg-slate-950/60">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-blue-700 dark:text-blue-400 tabular-nums">
                    الخطوة {currentStep} من 4 · إعداد الجدول الشخصي (محلي بالكامل)
                  </p>
                  <h2 id={isModal ? 'onboarding-modal-title' : undefined} className="text-lg sm:text-xl font-extrabold text-slate-950 dark:text-white">
                    {WIZARD_STEPS[currentStep - 1].fullTitle}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!isModal && onSkip && (
                    <button
                      type="button"
                      onClick={onSkip}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      تخطي الآن
                    </button>
                  )}
                  {isModal && onCancel && (
                    <button
                      type="button"
                      onClick={onCancel}
                      aria-label="إغلاق النافذة"
                      className="p-2 rounded-lg text-slate-800 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Step Progress Bar */}
              <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="خطوات الإعداد">
                {WIZARD_STEPS.map((item) => {
                  const isActive = item.step === currentStep;
                  const isDone = item.step < currentStep;
                  return (
                    <button
                      key={item.step}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setCurrentStep(item.step)}
                      className="text-right space-y-1.5 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md p-1"
                    >
                      <div
                        className={`h-1.5 w-full rounded-full transition-colors ${
                          isActive
                            ? 'bg-blue-700 dark:bg-blue-500'
                            : isDone
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-slate-200 dark:bg-slate-800 group-hover:bg-slate-300 dark:group-hover:bg-slate-700'
                        }`}
                      />
                      <span
                        className={`block text-[11px] sm:text-xs truncate ${
                          isActive
                            ? 'font-bold text-slate-950 dark:text-white'
                            : isDone
                            ? 'font-semibold text-emerald-800 dark:text-emerald-300'
                            : 'font-medium text-slate-900 dark:text-slate-400'
                        }`}
                      >
                        {item.step}. {item.shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wizard Scrollable Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {/* STEP 1: Daily Routine & Peak Energy */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  {/* Wake, Sleep & Student Age */}
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                        العمر ومواعيد النوم الصحي (حماية إلزامية مطابقة للعمر)
                      </h3>
                      <button
                        type="button"
                        onClick={handleRunLateNightStressTest}
                        className="min-h-[34px] px-3 py-1.5 rounded-lg border border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        اختبار: تراكمات كبيرة + دروس متأخرة ليلاً
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          عمر الطالب (سنة)
                        </span>
                        <input
                          type="number"
                          min={12}
                          max={25}
                          dir="ltr"
                          value={profile.studentAge ?? 17}
                          onChange={(e) => {
                            const parsed = Number.parseInt(e.target.value, 10);
                            setProfile((prev) => ({
                              ...prev,
                              studentAge: Number.isNaN(parsed) ? 17 : Math.max(12, Math.min(25, parsed))
                            }));
                          }}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-950 text-slate-950 dark:text-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          وقت الاستيقاظ المعتاد
                        </span>
                        <input
                          type="time"
                          dir="ltr"
                          value={profile.wakeTime}
                          onChange={(e) => setProfile((prev) => ({ ...prev, wakeTime: e.target.value }))}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-950 text-slate-950 dark:text-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          وقت النوم المستهدف
                        </span>
                        <input
                          type="time"
                          dir="ltr"
                          value={profile.sleepTime}
                          onChange={(e) => setProfile((prev) => ({ ...prev, sleepTime: e.target.value }))}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-950 text-slate-950 dark:text-white text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                    </div>

                    <p className="text-[11px] font-medium text-slate-900 dark:text-slate-400">
                      المعدل الصحي لعمر {profile.studentAge ?? 17} سنة ({sleepAgeRecommendation.ageGroupLabelAr}):{' '}
                      <strong className="text-slate-900 dark:text-slate-100">{sleepAgeRecommendation.rangeLabelAr}</strong> يومياً.
                    </p>

                    {sleepStatus.hasWarning ? (
                      <div
                        role="alert"
                        className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                        <p className="leading-relaxed">{sleepStatus.warningAr}</p>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5 font-medium tabular-nums">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          مدة النوم الصحية المحمية: {sleepStatus.hours} ساعة (مطابقة لعمر {profile.studentAge ?? 17} سنة: {sleepStatus.recommendedRangeAr}).
                        </span>
                      </p>
                    )}
                  </section>

                  {/* Peak Energy Window */}
                  <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                      وقت ذروتك الذهنية (نضع فيه المواد الصعبة والدروس الجديدة)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(['morning', 'afternoon', 'evening'] as PeakEnergyWindow[]).map((key) => {
                        const meta = PEAK_ENERGY_LABELS_AR[key];
                        const isSelected = profile.peakEnergy === key;
                        const Icon = key === 'morning' ? Sun : key === 'afternoon' ? Sunset : Moon;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setProfile((prev) => ({ ...prev, peakEnergy: key }))}
                            className={`text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                              isSelected
                                ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-slate-950 dark:text-white'
                                : 'bg-[#f4f6fa] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-700 dark:text-blue-400' : 'text-slate-800 dark:text-slate-400'}`} />
                              <span dir="ltr" className="text-[11px] font-mono tabular-nums text-slate-900 dark:text-slate-300">
                                {meta.rangeLabel}
                              </span>
                            </div>
                            <div className="text-sm font-bold">{meta.title}</div>
                            <p className="text-[11px] text-slate-900 dark:text-slate-300 leading-relaxed">
                              {meta.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Prayer Breaks */}
                  <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                          فواصل الصلاة المرنة
                        </h3>
                        <p className="text-xs text-slate-900 dark:text-slate-300">
                          فترات محمية إلزامياً لا يوضع داخلها أي حصة مذاكرة عند تفعيلها.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-800 dark:text-slate-200 select-none">
                        <input
                          type="checkbox"
                          checked={profile.prayersEnabled}
                          onChange={(e) =>
                            setProfile((prev) => ({ ...prev, prayersEnabled: e.target.checked }))
                          }
                          className="w-4 h-4 rounded accent-blue-700"
                        />
                        <span>حماية أوقات الصلاة</span>
                      </label>
                    </div>

                    {profile.prayersEnabled && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {profile.prayerBreaks.map((pr) => (
                          <div
                            key={pr.id}
                            className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 space-y-2"
                          >
                            <label className="flex items-center justify-between gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer">
                              <span>{pr.nameAr}</span>
                              <input
                                type="checkbox"
                                checked={pr.enabled}
                                onChange={(e) =>
                                  setProfile((prev) => ({
                                    ...prev,
                                    prayerBreaks: prev.prayerBreaks.map((item) =>
                                      item.id === pr.id ? { ...item, enabled: e.target.checked } : item
                                    )
                                  }))
                                }
                                className="w-4 h-4 accent-blue-700"
                              />
                            </label>
                            <input
                              type="time"
                              dir="ltr"
                              disabled={!pr.enabled}
                              aria-label={`وقت ${pr.nameAr}`}
                              value={pr.timeStart}
                              onChange={(e) =>
                                setProfile((prev) => ({
                                  ...prev,
                                  prayerBreaks: prev.prayerBreaks.map((item) =>
                                    item.id === pr.id ? { ...item, timeStart: e.target.value } : item
                                  )
                                }))
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs font-mono tabular-nums disabled:opacity-50"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Meals & Physical Exercise Break */}
                  <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                      مواعيد الوجبات والراحة البدنية
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {profile.meals.map((meal) => (
                        <div
                          key={meal.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 flex items-center justify-between gap-3"
                        >
                          <label className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={meal.enabled}
                              onChange={(e) =>
                                setProfile((prev) => ({
                                  ...prev,
                                  meals: prev.meals.map((m) =>
                                    m.id === meal.id ? { ...m, enabled: e.target.checked } : m
                                  )
                                }))
                              }
                              className="w-4 h-4 accent-blue-700"
                            />
                            <span>{meal.nameAr}</span>
                          </label>
                          <input
                            type="time"
                            dir="ltr"
                            disabled={!meal.enabled}
                            aria-label={`وقت ${meal.nameAr}`}
                            value={meal.timeStart}
                            onChange={(e) =>
                              setProfile((prev) => ({
                                ...prev,
                                meals: prev.meals.map((m) =>
                                  m.id === meal.id ? { ...m, timeStart: e.target.value } : m
                                )
                              }))
                            }
                            className="w-28 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs font-mono tabular-nums disabled:opacity-50"
                          />
                        </div>
                      ))}

                      <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 flex items-center justify-between gap-3">
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-slate-100 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={profile.exerciseBreak.enabled}
                            onChange={(e) =>
                              setProfile((prev) => ({
                                ...prev,
                                exerciseBreak: { ...prev.exerciseBreak, enabled: e.target.checked }
                              }))
                            }
                            className="w-4 h-4 accent-blue-700"
                          />
                          <span>رياضة خفيفة (30 د)</span>
                        </label>
                        <input
                          type="time"
                          dir="ltr"
                          disabled={!profile.exerciseBreak.enabled}
                          aria-label="وقت الرياضة الخفيفة"
                          value={profile.exerciseBreak.timeStart}
                          onChange={(e) =>
                            setProfile((prev) => ({
                              ...prev,
                              exerciseBreak: { ...prev.exerciseBreak, timeStart: e.target.value }
                            }))
                          }
                          className="w-28 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs font-mono tabular-nums disabled:opacity-50"
                        />
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* STEP 2: Fixed Lessons & Commitments */}
              {currentStep === 2 && (
                <div className="space-y-5">
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    أضف مواعيد المدرسة أو الدروس الخصوصية الثابتة، مع مدة المواصلات ذهاباً وإياباً (اختياري) ليخصمها المحرك تلقائياً قبل الدرس وبعده.
                  </p>

                  {/* Lesson Form */}
                  <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <label className="block space-y-1 sm:col-span-2 lg:col-span-1">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">اسم المادة / الدرس</span>
                        <input
                          type="text"
                          value={lessonSubject}
                          onChange={(e) => setLessonSubject(e.target.value)}
                          placeholder="مثال: درس التفاضل"
                          className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">من الساعة</span>
                        <input
                          type="time"
                          dir="ltr"
                          value={lessonStart}
                          onChange={(e) => setLessonStart(e.target.value)}
                          className="w-full min-h-[40px] px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs font-mono tabular-nums"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">إلى الساعة</span>
                        <input
                          type="time"
                          dir="ltr"
                          value={lessonEnd}
                          onChange={(e) => setLessonEnd(e.target.value)}
                          className="w-full min-h-[40px] px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs font-mono tabular-nums"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">المواصلات ذهاب وعودة (د)</span>
                        <input
                          type="number"
                          min={0}
                          max={240}
                          step={5}
                          dir="ltr"
                          value={lessonCommute}
                          onChange={(e) => setLessonCommute(e.target.value)}
                          className="w-full min-h-[40px] px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs font-mono tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">أيام الأسبوع</span>
                      <div className="flex flex-wrap gap-2">
                        {DAYS_OF_WEEK_AR.map((d) => {
                          const active = lessonDays.includes(d.index);
                          return (
                            <button
                              key={d.index}
                              type="button"
                              onClick={() => toggleLessonDay(d.index)}
                              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-blue-700 border-blue-300 text-white'
                                  : 'bg-[#f4f6fa] dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-500'
                              }`}
                            >
                              {d.shortAr}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {lessonError && (
                      <p role="alert" className="text-xs text-rose-700 dark:text-rose-400 font-semibold">
                        {lessonError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleAddLesson}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 dark:bg-blue-600 hover:bg-slate-300/80 dark:hover:bg-blue-500 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة هذا الالتزام للجدول</span>
                    </button>
                  </div>

                  {/* Added Lessons List */}
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                      الالتزامات المضافة ({profile.fixedLessons.length})
                    </h3>
                    {profile.fixedLessons.length === 0 ? (
                      <div className="p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-900 dark:text-slate-400">
                        لم تضف دروساً ثابتة بعد. يمكنك المتابعة مباشرة إذا كنت تذاكر ذاتياً اليوم.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {profile.fixedLessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#f4f6fa] dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="text-sm font-bold text-slate-950 dark:text-white">
                                {lesson.subjectNameAr}
                              </div>
                              <div className="text-xs text-slate-900 dark:text-slate-300 flex flex-wrap items-center gap-2 tabular-nums">
                                <span dir="ltr" className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                  {lesson.timeStart} – {lesson.timeEnd}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{lesson.daysOfWeek.map(dayNameByIndex).join('، ')}</span>
                                {lesson.commuteRoundTripMinutes > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>مواصلات {lesson.commuteRoundTripMinutes} د</span>
                                  </>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveLesson(lesson.id)}
                              aria-label={`حذف ${lesson.subjectNameAr}`}
                              className="p-2 rounded-lg text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3: Subject Progress & Backlog */}
              {currentStep === 3 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      حدّد نسبة إنجازك في كل مادة، ومستوى التراكمات إن وجد، وصعوبة المادة بالنسبة لك.
                    </p>
                    <span className="text-xs font-bold text-blue-800 dark:text-blue-300 tabular-nums">
                      {liveBacklogShare > 0
                        ? `حصة التراكمات المقترحة: ${liveBacklogShare}% من وقت المذاكرة`
                        : 'لا توجد تراكمات: 100% للتقدم الجديد والمراجعة'}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {profile.subjects.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950 space-y-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                            <h4 className="text-sm font-bold text-slate-950 dark:text-white">{sub.nameAr}</h4>
                          </div>
                          {sub.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomSubject(sub.id)}
                              aria-label={`حذف مادة ${sub.nameAr}`}
                              className="text-xs font-semibold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                            >
                              إزالة المادة
                            </button>
                          )}
                        </div>

                        {/* Progress Slider (explicit label, value & unit) */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <label
                              htmlFor={`progress-${sub.id}`}
                              className="font-semibold text-slate-700 dark:text-slate-300"
                            >
                              نسبة الإنجاز الحالية في المنهج
                            </label>
                            <span className="font-mono font-bold text-slate-950 dark:text-white tabular-nums">
                              {sub.progressPercent}%
                            </span>
                          </div>
                          <input
                            id={`progress-${sub.id}`}
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={sub.progressPercent}
                            onChange={(e) =>
                              updateSubject(sub.id, { progressPercent: Number.parseInt(e.target.value, 10) })
                            }
                            className="w-full accent-blue-700 cursor-pointer"
                          />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Backlog Level */}
                          <div className="space-y-1.5">
                            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                              حالة التراكمات
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: 'none', label: 'لا يوجد' },
                                  { id: 'medium', label: 'متوسط' },
                                  { id: 'large', label: 'كبير' }
                                ] as Array<{ id: BacklogLevel; label: string }>
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateSubject(sub.id, { backlogLevel: opt.id })}
                                  className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                                    sub.backlogLevel === opt.id
                                      ? 'bg-slate-100 dark:bg-blue-600 text-slate-950 border-slate-300 dark:border-blue-600'
                                      : 'bg-[#f4f6fa] dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Difficulty */}
                          <div className="space-y-1.5">
                            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                              مستوى الصعوبة بالنسبة لك
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {(
                                [
                                  { id: 'easy', label: 'سهل' },
                                  { id: 'medium', label: 'متوسط' },
                                  { id: 'hard', label: 'صعب' }
                                ] as Array<{ id: SubjectDifficulty; label: string }>
                              ).map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateSubject(sub.id, { difficulty: opt.id })}
                                  className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors whitespace-nowrap ${
                                    sub.difficulty === opt.id
                                      ? 'bg-blue-700 dark:bg-blue-500 text-white border-blue-300 dark:border-blue-500'
                                      : 'bg-[#f4f6fa] dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {sub.backlogLevel !== 'none' && (
                          <label className="block space-y-1">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              أسماء الدروس المتراكمة (اختياري)
                            </span>
                            <input
                              type="text"
                              value={sub.backlogTopicsNote}
                              onChange={(e) => updateSubject(sub.id, { backlogTopicsNote: e.target.value })}
                              placeholder="مثال: التفاضل الضمني، الباب الثاني كهرباء"
                              className="w-full min-h-[38px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                          </label>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Add Custom Subject */}
                  <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      إضافة مادة أخرى (مثل اللغة العربية أو الإنجليزية)
                    </h4>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={customSubjectName}
                        onChange={(e) => setCustomSubjectName(e.target.value)}
                        placeholder="اسم المادة الإضافية..."
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <select
                        value={customSubjectDifficulty}
                        onChange={(e) => setCustomSubjectDifficulty(e.target.value as SubjectDifficulty)}
                        aria-label="صعوبة المادة الإضافية"
                        className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                      >
                        <option value="easy">سهل</option>
                        <option value="medium">متوسط</option>
                        <option value="hard">صعب</option>
                      </select>
                      <button
                        type="button"
                        onClick={handleAddCustomSubject}
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-100 dark:bg-blue-600 hover:bg-slate-300/80 dark:hover:bg-blue-500 text-slate-950 text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إضافة مادة</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: Smart Reminders & Coaching Tone */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  {/* Browser Notification Permission */}
                  <section className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 max-w-xl">
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white flex items-center gap-2">
                          <Bell className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                          <span>تنبيهات المتصفح (Web Notifications)</span>
                        </h3>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          عند السماح ستصلك تنبيهات الحصص عبر المتصفح؛ وفي حال الرفض أو عدم الدعم سيعمل البديل المرئي والصوتي تلقائياً داخل التطبيق.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRequestNotifications}
                        className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {notificationPermission === 'granted'
                          ? 'إشعارات المتصفح مفعّلة'
                          : 'طلب إذن الإشعارات'}
                      </button>
                    </div>

                    <div className="text-xs font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <Volume2 className="w-4 h-4 shrink-0" />
                      <span>
                        الحالة الحالية:{' '}
                        {notificationPermission === 'granted'
                          ? 'مسموح (متصفح + تنبيه صوتي داخلي)'
                          : notificationPermission === 'denied'
                          ? 'تم الرفض في المتصفح — تم تفعيل البديل المرئي والصوتي تلقائياً'
                          : notificationPermission === 'unsupported'
                          ? 'المتصفح لا يدعم الإشعارات — سيعمل التنبيه المرئي والصوتي داخل التطبيق'
                          : 'بانتظار موافقتك (البديل المرئي والصوتي جاهز دائماً)'}
                      </span>
                    </div>
                  </section>

                  {/* Coaching Tone */}
                  <section className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                      نبرة التوجيه والتحفيز المفضلة
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(['calm_supportive', 'energetic_competitive', 'practical_direct'] as CoachingTone[]).map(
                        (toneKey) => {
                          const meta = COACHING_TONE_LABELS_AR[toneKey];
                          const isSelected = profile.reminders.coachingTone === toneKey;
                          return (
                            <button
                              key={toneKey}
                              type="button"
                              onClick={() =>
                                setProfile((prev) => ({
                                  ...prev,
                                  reminders: { ...prev.reminders, coachingTone: toneKey }
                                }))
                              }
                              className={`text-right p-4 rounded-xl border transition-colors cursor-pointer space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                                isSelected
                                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-slate-950 dark:text-white'
                                  : 'bg-[#f4f6fa] dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold">{meta.title}</span>
                                {isSelected && <Check className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />}
                              </div>
                              <p className="text-xs text-slate-900 dark:text-slate-300 leading-relaxed">
                                {meta.subtitle}
                              </p>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </section>

                  {/* Reminder Toggles */}
                  <section className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                      اختر التذكيرات التي تحتاجها
                    </h3>
                    <div className="space-y-2.5">
                      {(
                        [
                          {
                            key: 'sessionStartReminder' as const,
                            title: 'تنبيه بداية كل جلسة مذاكرة',
                            desc: 'تذكير مختصر عند حلول موعد الحصة الأولى وتدريب اليوم.'
                          },
                          {
                            key: 'pomodoroBreakReminder' as const,
                            title: 'تنبيه استراحة البومودورو',
                            desc: 'يحميك من الإرهاق الذهني ويذكرك بأخذ فاصل تعافٍ لا يقل عن 10 دقائق.'
                          },
                          {
                            key: 'eveningReviewReminder' as const,
                            title: 'تذكير المراجعة المسائية السريعة',
                            desc: 'جلسة استدعاء نشط قصيرة قبل النوم لتثبيت القوانين.'
                          }
                        ]
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#f4f6fa] dark:bg-slate-950 flex items-center justify-between gap-4 cursor-pointer"
                        >
                          <div className="space-y-0.5">
                            <span className="block text-sm font-bold text-slate-950 dark:text-white">
                              {item.title}
                            </span>
                            <span className="block text-xs text-slate-900 dark:text-slate-300">
                              {item.desc}
                            </span>
                          </div>
                          <input
                            type="checkbox"
                            checked={profile.reminders[item.key]}
                            onChange={(e) =>
                              setProfile((prev) => ({
                                ...prev,
                                reminders: { ...prev.reminders, [item.key]: e.target.checked }
                              }))
                            }
                            className="w-5 h-5 accent-blue-700 shrink-0"
                          />
                        </label>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleTestReminder}
                        className="min-h-[38px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>معاينة تنبيه تجريبي الآن</span>
                      </button>
                    </div>

                    {testReminderToast && (
                      <div
                        role="status"
                        className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-emerald-100 space-y-1"
                      >
                        <div className="font-bold">{testReminderToast.titleAr}</div>
                        <p>{testReminderToast.bodyAr}</p>
                        <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                          {testReminderToast.viaLabel}
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </div>

            {/* Wizard Footer Navigation */}
            <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (currentStep > 1) {
                    setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
                  } else if (!isModal) {
                    setStage('welcome');
                  } else if (onCancel) {
                    onCancel();
                  }
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#f4f6fa] dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>{currentStep === 1 ? (isModal ? 'إلغاء' : 'رجوع') : 'السابق'}</span>
              </button>

              {currentStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3 | 4)}
                  className="min-h-[42px] px-6 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>التالي</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleGenerateSchedule}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>توليد جدولي الذكي الآن</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OnboardingWizardView;

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  BookOpen,
  Coffee,
  Zap,
  Check,
  X,
  Target,
  RefreshCw,
  MessageCircle
} from 'lucide-react';
import { DailyScheduleSlot, SlotType, PriorityLevel, DynamicRescheduleResult } from '../types';
import { calculateDynamicReschedule } from '../services/reschedulingEngine';
import { buildDailyPlanWhatsAppUrl } from '../services/whatsAppEducationalService';
import {
  REMEDIAL_UPDATED_EVENT,
  buildRemedialScheduleSlot,
  dismissRemedialRecommendation,
  loadRemedialRecommendations,
  markRemedialRecommendationApplied,
  type SmartRemedialRecommendation
} from '../services/remedialRecommendationService';
import { SmartCoachingBanner } from './SmartCoachingBanner';
import type {
  ReminderPreferences,
  SmartCoachingPlan
} from '../services/onboardingScheduleService';
import { useAccessibleModal } from '../hooks/useAccessibleModal';

interface DailyPlannerViewProps {
  schedule: DailyScheduleSlot[];
  onUpdateSchedule: (newSchedule: DailyScheduleSlot[]) => void;
  onSelectSlotForTutor: (slot: DailyScheduleSlot) => void;
  onOpenBreakGuide: () => void;
  coachingPlan?: SmartCoachingPlan | null;
  reminderPreferences?: ReminderPreferences | null;
  onEditOnboarding: () => void;
}

const POMODORO_STORAGE_KEY = 'thanaweya_pomodoro_state_v1';

interface StoredPomodoroState {
  remainingSeconds: number;
  isRunning: boolean;
  mode: 'study' | 'break';
  targetEndTimeMs?: number;
}

function loadSavedPomodoroState(): StoredPomodoroState {
  if (typeof window === 'undefined') {
    return { remainingSeconds: 50 * 60, isRunning: false, mode: 'study' };
  }
  try {
    const raw = window.localStorage.getItem(POMODORO_STORAGE_KEY);
    if (!raw) return { remainingSeconds: 50 * 60, isRunning: false, mode: 'study' };
    const parsed = JSON.parse(raw) as StoredPomodoroState;
    if (parsed.isRunning && parsed.targetEndTimeMs) {
      const now = Date.now();
      const diffSec = Math.max(0, Math.round((parsed.targetEndTimeMs - now) / 1000));
      return {
        remainingSeconds: diffSec,
        isRunning: diffSec > 0,
        mode: parsed.mode || 'study',
        targetEndTimeMs: parsed.targetEndTimeMs
      };
    }
    return {
      remainingSeconds: typeof parsed.remainingSeconds === 'number' ? parsed.remainingSeconds : 50 * 60,
      isRunning: false,
      mode: parsed.mode || 'study'
    };
  } catch {
    return { remainingSeconds: 50 * 60, isRunning: false, mode: 'study' };
  }
}

function savePomodoroState(state: StoredPomodoroState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota
  }
}

export const DailyPlannerView: React.FC<DailyPlannerViewProps> = ({
  schedule,
  onUpdateSchedule,
  onSelectSlotForTutor,
  onOpenBreakGuide,
  coachingPlan = null,
  reminderPreferences = null,
  onEditOnboarding
}) => {
  // Persistent Timer State for active study session
  const initialPomodoro = useMemo(() => loadSavedPomodoroState(), []);
  const [timerSeconds, setTimerSeconds] = useState(initialPomodoro.remainingSeconds);
  const [isTimerRunning, setIsTimerRunning] = useState(initialPomodoro.isRunning);
  const [timerMode, setTimerMode] = useState<'study' | 'break'>(initialPomodoro.mode);

  // Dynamic Reschedule Modal / Notification State
  const [rescheduleResult, setRescheduleResult] = useState<DynamicRescheduleResult | null>(null);
  const rescheduleModalRef = useAccessibleModal<HTMLDivElement>({
    isOpen: Boolean(rescheduleResult),
    onClose: () => setRescheduleResult(null)
  });

  // Modal / Form state for adding/editing slots
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const slotModalRef = useAccessibleModal<HTMLDivElement>({
    isOpen: isModalOpen,
    onClose: () => setIsModalOpen(false)
  });

  const [formTimeStart, setFormTimeStart] = useState('16:00');
  const [formTimeEnd, setFormTimeEnd] = useState('17:30');
  const [formSubjectCode, setFormSubjectCode] = useState('CALCULUS');
  const [formTopic, setFormTopic] = useState('');
  const [formSlotType, setFormSlotType] = useState<SlotType>('study');
  const [formPriority, setFormPriority] = useState<PriorityLevel>('high');
  const [formAiReason, setFormAiReason] = useState('');

  // Smart Remedial Recommendations linked from Speed Drills & Smart Exams
  const [remedialRecommendations, setRemedialRecommendations] = useState<
    SmartRemedialRecommendation[]
  >(() => loadRemedialRecommendations().filter((item) => !item.addedSlotId));
  const [remedialAddedNotice, setRemedialAddedNotice] = useState<string>('');

  const timerZeroTriggeredRef = useRef(false);

  // Sync remedial recommendations if updated or backup restored
  useEffect(() => {
    const syncRecommendations = () => {
      setRemedialRecommendations(
        loadRemedialRecommendations().filter((item) => !item.addedSlotId)
      );
    };
    window.addEventListener(REMEDIAL_UPDATED_EVENT, syncRecommendations);
    window.addEventListener('thanaweya-backup-restored', syncRecommendations);
    return () => {
      window.removeEventListener(REMEDIAL_UPDATED_EVENT, syncRecommendations);
      window.removeEventListener('thanaweya-backup-restored', syncRecommendations);
    };
  }, []);

  // Synchronize active timer state to localStorage whenever it changes
  useEffect(() => {
    savePomodoroState({
      remainingSeconds: timerSeconds,
      isRunning: isTimerRunning,
      mode: timerMode,
      targetEndTimeMs: isTimerRunning ? Date.now() + timerSeconds * 1000 : undefined
    });
  }, [timerSeconds, isTimerRunning, timerMode]);

  // Handle Timer Countdown cleanly with unmount cleanup and single-fire completion guard
  useEffect(() => {
    if (!isTimerRunning) {
      return;
    }

    if (timerSeconds <= 0) {
      setIsTimerRunning(false);
      savePomodoroState({
        remainingSeconds: 0,
        isRunning: false,
        mode: timerMode
      });
      if (!timerZeroTriggeredRef.current && timerMode === 'study') {
        timerZeroTriggeredRef.current = true;
        onOpenBreakGuide();
      }
      return;
    }

    timerZeroTriggeredRef.current = false;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [isTimerRunning, timerSeconds, timerMode, onOpenBreakGuide]);

  const handleToggleTimer = () => {
    const nextRunning = !isTimerRunning;
    setIsTimerRunning(nextRunning);
    savePomodoroState({
      remainingSeconds: timerSeconds,
      isRunning: nextRunning,
      mode: timerMode,
      targetEndTimeMs: nextRunning ? Date.now() + timerSeconds * 1000 : undefined
    });
  };

  const handleToggleMode = () => {
    const nextMode = timerMode === 'study' ? 'break' : 'study';
    const nextSeconds = nextMode === 'study' ? 50 * 60 : 10 * 60;
    setTimerMode(nextMode);
    setTimerSeconds(nextSeconds);
    setIsTimerRunning(false);
    timerZeroTriggeredRef.current = false;
    savePomodoroState({
      remainingSeconds: nextSeconds,
      isRunning: false,
      mode: nextMode
    });
  };

  const handleResetTimer = () => {
    const defaultSeconds = timerMode === 'study' ? 50 * 60 : 10 * 60;
    setIsTimerRunning(false);
    timerZeroTriggeredRef.current = false;
    setTimerSeconds(defaultSeconds);
    savePomodoroState({
      remainingSeconds: defaultSeconds,
      isRunning: false,
      mode: timerMode
    });
  };

  const formatTimer = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleToggleSlotCompleted = (slotId: string) => {
    const updated = schedule.map((s) =>
      s.id === slotId ? { ...s, isCompleted: !s.isCompleted } : s
    );
    onUpdateSchedule(updated);
  };

  const handleDeleteSlot = (slotId: string) => {
    onUpdateSchedule(schedule.filter((s) => s.id !== slotId));
  };

  const handleOpenAddModal = () => {
    setEditingSlotId(null);
    setFormTimeStart('16:00');
    setFormTimeEnd('17:15');
    setFormSubjectCode('CALCULUS');
    setFormTopic('');
    setFormSlotType('study');
    setFormPriority('high');
    setFormAiReason('حصة تركيز وتطبيق على أسئلة الامتحانات');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (slot: DailyScheduleSlot) => {
    setEditingSlotId(slot.id);
    setFormTimeStart(slot.timeStart);
    setFormTimeEnd(slot.timeEnd);
    setFormSubjectCode(slot.subjectCode);
    setFormTopic(slot.topic);
    setFormSlotType(slot.slotType);
    setFormPriority(slot.priority);
    setFormAiReason(slot.aiPriorityReason || '');
    setIsModalOpen(true);
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();

    const subjectNameMap: Record<string, string> = {
      ARABIC: 'اللغة العربية',
      ENGLISH: 'اللغة الإنجليزية',
      CALCULUS: 'التفاضل والتكامل',
      ALGEBRA: 'الجبر والهندسة الفراغية',
      ALGEBRA_SOLID_GEO: 'الجبر والهندسة الفراغية',
      STATICS: 'الاستاتيكا',
      DYNAMICS: 'الديناميكا',
      PHYSICS: 'الفيزياء',
      CHEMISTRY: 'الكيمياء',
      LANGUAGES: 'اللغات',
      BREAK: 'استراحة وتجديد النشاط'
    };

    if (editingSlotId) {
      // Edit
      const updated = schedule.map((slot) => {
        if (slot.id === editingSlotId) {
          return {
            ...slot,
            timeStart: formTimeStart,
            timeEnd: formTimeEnd,
            subjectCode: formSubjectCode,
            subjectNameAr: subjectNameMap[formSubjectCode] || formSubjectCode,
            topic: formTopic,
            slotType: formSlotType,
            priority: formPriority,
            aiPriorityReason: formAiReason
          };
        }
        return slot;
      });
      onUpdateSchedule(updated);
    } else {
      // Add
      const newSlot: DailyScheduleSlot = {
        id: `slot_${Date.now()}`,
        timeStart: formTimeStart,
        timeEnd: formTimeEnd,
        subjectCode: formSubjectCode,
        subjectNameAr: subjectNameMap[formSubjectCode] || formSubjectCode,
        topic: formTopic,
        slotType: formSlotType,
        priority: formPriority,
        isCompleted: false,
        aiPriorityReason: formAiReason || 'حصة مضافة ومخصصة وفق خطتك'
      };
      onUpdateSchedule([...schedule, newSlot]);
    }

    setIsModalOpen(false);
  };

  const completedCount = schedule.filter((s) => s.isCompleted).length;
  const progressPercent = Math.round((completedCount / (schedule.length || 1)) * 100);

  const handleTriggerDynamicReschedule = () => {
    const result = calculateDynamicReschedule(schedule);
    setRescheduleResult(result);
  };

  const handleApplyReschedule = () => {
    if (rescheduleResult) {
      onUpdateSchedule(rescheduleResult.redistributedSlots);
      setRescheduleResult(null);
    }
  };

  const handleAcceptRemedialRecommendation = (rec: SmartRemedialRecommendation) => {
    const newSlot = buildRemedialScheduleSlot(rec, schedule);
    onUpdateSchedule([...schedule, newSlot]);
    const updated = markRemedialRecommendationApplied(rec.id, newSlot.id);
    setRemedialRecommendations(updated.filter((item) => !item.addedSlotId));
    setRemedialAddedNotice(
      `تمت إضافة حصة «${rec.topic}» لمدة ${rec.recommendedMinutes} دقيقة إلى جدول اليوم (${newSlot.timeStart} - ${newSlot.timeEnd}).`
    );
  };

  const handleDismissRemedialRecommendation = (recId: string) => {
    const updated = dismissRemedialRecommendation(recId);
    setRemedialRecommendations(updated.filter((item) => !item.addedSlotId));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner: Daily Routine & Priority Overview */}
      <div className="rounded-3xl bg-slate-100 border border-slate-300 p-6 lg:p-7 relative overflow-hidden shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-blue-900 text-xs font-semibold">
              <Sparkles className="w-4 h-4 text-blue-900 shrink-0" />
              <span>المخطط الدراسي اليومي الذكي • معدل وفق أهدافك الدراسية</span>
            </div>
            <h2 className="text-2xl lg:text-3xl font-bold text-slate-950 tracking-tight">
              جدولك اليومي للدراسة والمذاكرة والتدريب
            </h2>
            <p className="text-slate-950 text-sm leading-relaxed">
              تم توزيع الجلسات اليومية بين الفهم والتدريب العملي والاستراحات الموجهة. المعلم الذكي يواكب تقدمك ويقترح لك الأولوية في كل حصة لتغطية النقاط التي لا يخلو منها الامتحان.
            </p>

            {/* Quick stats in banner */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs bg-slate-200 px-3.5 py-2 rounded-xl border border-slate-300 tabular-nums">
                <Target className="w-4 h-4 text-emerald-950 shrink-0" />
                <span className="text-slate-950">إنجاز اليوم:</span>
                <span className="font-bold text-emerald-950 font-mono">
                  {completedCount} من {schedule.length} مهام ({progressPercent}%)
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs bg-slate-200 px-3.5 py-2 rounded-xl border border-slate-300 tabular-nums">
                <Clock className="w-4 h-4 text-blue-900 shrink-0" />
                <span className="text-slate-950">إجمالي الساعات المجدولة:</span>
                <span className="font-bold text-blue-900 font-mono">٦ ساعات و ٣٠ دقيقة</span>
              </div>
              <a
                href={buildDailyPlanWhatsAppUrl(schedule)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors shadow-xs"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>مشاركة الجدول على واتساب</span>
              </a>
            </div>
          </div>

          {/* Pomodoro Timer Widget */}
          <div className="bg-slate-200 border border-slate-300 rounded-2xl p-5 min-w-[290px] shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-950 shrink-0" />
                <span className="text-xs font-bold text-slate-950">
                  {timerMode === 'study' ? 'جلسة تركيز ومذاكرة (بومودورو)' : 'استراحة نشطة موجهة'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleMode}
                className="text-xs font-semibold text-blue-900 hover:text-blue-900 hover:underline cursor-pointer rounded px-1.5 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                تبديل لل{timerMode === 'study' ? 'استراحة' : 'مذاكرة'}
              </button>
            </div>

            {/* Timer Display */}
            <div className="text-center py-2.5 bg-slate-100 rounded-xl border border-slate-600 font-mono tabular-nums text-3xl font-extrabold tracking-wider text-amber-950">
              {formatTimer(timerSeconds)}
            </div>

            {/* Timer Controls */}
            <div className="flex items-center gap-2 justify-center">
              <button
                type="button"
                onClick={handleToggleTimer}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  isTimerRunning
                    ? 'bg-amber-700 hover:bg-amber-800 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                }`}
              >
                {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isTimerRunning ? 'إيقاف مؤقت' : 'بدء الجلسة'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetTimer}
                className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-950 border border-slate-600 transition-all cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                title="إعادة ضبط المؤقت"
                aria-label="إعادة ضبط المؤقت"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenBreakGuide}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-purple-100 border border-purple-400/50 text-purple-950 hover:bg-purple-100 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
                title="فتح كبسولة نصائح الاستراحة وتحفيز فاينمان"
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>نصائح الراحة</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Smart Onboarding Coaching Card & Re-generate Trigger */}
      <SmartCoachingBanner
        coachingPlan={coachingPlan}
        reminderPreferences={reminderPreferences}
        schedule={schedule}
        onEditOnboarding={onEditOnboarding}
      />

      {/* Smart Coach 25-min Remedial Recommendation Banner (Linked from Speed Drills & Smart Exams) */}
      {(remedialRecommendations.length > 0 || remedialAddedNotice) && (
        <section
          aria-label="توصية الموجه الذكي بناءً على أدائك الأخير"
          className="rounded-2xl bg-amber-50 dark:bg-slate-900 border-2 border-amber-400 dark:border-amber-500 p-4 sm:p-5 space-y-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950 dark:text-amber-200">
              <Zap className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
              <span>توصية الموجه الذكي بناءً على أدائك الأخير</span>
            </div>
            {remedialAddedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{remedialAddedNotice}</span>
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {remedialRecommendations.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl bg-[#f4f6fa] dark:bg-slate-950 border border-amber-300 dark:border-slate-700 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-slate-950 dark:text-white">
                      {rec.subjectNameAr}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-950 border border-rose-300 font-bold tabular-nums">
                      الدقة: {rec.accuracyPercent}%
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-950 border border-blue-300 font-bold tabular-nums">
                      المدة المقترحة: {rec.recommendedMinutes} دقيقة
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">
                    {rec.topic}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {rec.reasonTextAr}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() => handleAcceptRemedialRecommendation(rec)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>إضافة للجدول اليومي بنقرة واحدة</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDismissRemedialRecommendation(rec.id)}
                    aria-label="تجاهل التوصية"
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold cursor-pointer"
                  >
                    لاحقاً
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Schedule Actions & Add Slot Button (on light workspace background) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-700 shrink-0" />
          <h3 className="text-lg font-bold text-slate-900">جدول مهام اليوم الدراسي التفاعلي</h3>
          <span className="text-xs text-slate-700 font-mono font-bold tabular-nums">
            ({schedule.length} حصص وفترات)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleTriggerDynamicReschedule}
            className="min-h-[40px] bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-300 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
          >
            <RefreshCw className="w-3.5 h-3.5 text-indigo-800" />
            <span>إعادة الجدولة الذكية (Dynamic Re-scheduling)</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="min-h-[40px] bg-blue-700 hover:bg-blue-800 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-md shadow-blue-700/25 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة حصة أو تدريب جديد</span>
          </button>
        </div>
      </div>

      {/* Schedule Slots List */}
      <div className="space-y-3.5">
        {schedule.map((slot) => {
          const isBreak = slot.slotType === 'break';

          const cardSurfaceClass = slot.isCompleted
            ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 shadow-xs'
            : isBreak
            ? 'bg-purple-50/80 dark:bg-purple-950/40 border-purple-300 dark:border-purple-700 shadow-xs'
            : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 shadow-sm';

          const slotTypeLabel =
            slot.slotType === 'study'
              ? 'مذاكرة ومفاهيم'
              : slot.slotType === 'practice'
              ? 'تدريب وحل مسائل'
              : slot.slotType === 'revision'
              ? 'مراجعة ختامية'
              : 'راحة وتنفس';

          return (
            <div
              key={slot.id}
              data-printable-card="true"
              className={`rounded-2xl border transition-colors p-4 lg:p-5 relative avoid-page-break ${cardSurfaceClass}`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left Block: Checkbox, Time, Title */}
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Completion Toggle */}
                  <button
                    type="button"
                    onClick={() => handleToggleSlotCompleted(slot.id)}
                    aria-label={slot.isCompleted ? `إلغاء إكمال ${slot.topic}` : `تحديد ${slot.topic} كمكتمل`}
                    className={`mt-1 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                      slot.isCompleted
                        ? 'bg-emerald-700 border-emerald-300 text-white'
                        : 'bg-[#f4f6fa] dark:bg-slate-950 border-slate-500 dark:border-slate-500 hover:border-blue-600 text-transparent'
                    }`}
                    title={slot.isCompleted ? 'إلغاء الإكمال' : 'تحديد كمكتمل'}
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </button>

                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      {/* Time Window Indicator (WCAG AAA high contrast) */}
                      <span
                        dir="ltr"
                        className="font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-950 dark:bg-slate-950 dark:text-blue-200 border border-slate-300 dark:border-slate-600 tabular-nums shrink-0"
                      >
                        {slot.timeStart} - {slot.timeEnd}
                      </span>

                      {/* Clean unboxed metadata (Subject · Type) */}
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-slate-900 dark:text-slate-100">
                        <span className={isBreak ? 'text-purple-950 dark:text-purple-200' : 'text-blue-950 dark:text-blue-200'}>
                          {slot.subjectNameAr}
                        </span>
                        <span aria-hidden="true" className="text-slate-900 dark:text-slate-300">·</span>
                        <span className="text-slate-800 dark:text-slate-200 font-semibold">
                          {slotTypeLabel}
                        </span>
                      </div>

                      {/* Completion Dual-Coded State */}
                      {slot.isCompleted && (
                        <span className="inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-950 border border-emerald-400 dark:bg-emerald-900/80 dark:text-emerald-100 dark:border-emerald-500">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-800 dark:text-emerald-200 shrink-0" />
                          <span>تم الإنجاز</span>
                        </span>
                      )}

                      {/* Priority State */}
                      {slot.priority === 'critical' && !slot.isCompleted && (
                        <span className="inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-lg bg-rose-100 text-rose-950 border border-rose-400 dark:bg-rose-950 dark:text-rose-100 dark:border-rose-500/80">
                          <Zap className="w-3.5 h-3.5 text-rose-800 dark:text-rose-200 shrink-0" />
                          <span>أهمية قصوى</span>
                        </span>
                      )}
                      {slot.priority === 'high' && !slot.isCompleted && (
                        <span className="inline-flex items-center gap-1 font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-950 border border-amber-400 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-500/80">
                          <span>أولوية مرتفعة</span>
                        </span>
                      )}
                    </div>

                    {/* Topic Title */}
                    <h4
                      className={`text-base font-bold leading-snug ${
                        slot.isCompleted
                          ? 'text-slate-800 dark:text-slate-200 line-through'
                          : 'text-slate-950 dark:text-white'
                      }`}
                    >
                      {slot.topic}
                    </h4>

                    {/* AI Dynamic Priority Reason */}
                    {slot.aiPriorityReason && (
                      <div className="flex items-start gap-2 text-xs text-indigo-950 dark:text-indigo-100 bg-indigo-50 dark:bg-indigo-950 border border-indigo-200 dark:border-indigo-700/80 rounded-xl p-3 mt-1.5 leading-relaxed font-medium">
                        <Sparkles className="w-4 h-4 text-indigo-800 dark:text-indigo-200 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">توجيه الأولوية الذكي: </span>
                          <span>{slot.aiPriorityReason}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Block: Action Buttons */}
                <div className="flex items-center flex-wrap gap-2 mr-10 lg:mr-0 no-print shrink-0">
                  {!isBreak && (
                    <button
                      type="button"
                      onClick={() => onSelectSlotForTutor(slot)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white border border-blue-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                      title="بدء استشارة ومذاكرة هذا الدرس مع المعلم الذكي"
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0" />
                      <span>شرح الدرس الذكي</span>
                    </button>
                  )}

                  {isBreak && (
                    <button
                      type="button"
                      onClick={onOpenBreakGuide}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-purple-700 hover:bg-purple-800 text-white border border-purple-300 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 focus-visible:ring-offset-1"
                    >
                      <Coffee className="w-3.5 h-3.5 shrink-0" />
                      <span>نصائح الراحة والتحفيز</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenEditModal(slot)}
                    className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600 transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                    title="تعديل توقيت أو بيانات الحصة"
                    aria-label="تعديل توقيت أو بيانات الحصة"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteSlot(slot.id)}
                    className="min-h-[40px] min-w-[40px] p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-900 text-slate-800 dark:text-slate-100 hover:text-rose-900 dark:hover:text-rose-100 border border-slate-300 dark:border-slate-600 hover:border-rose-400 transition-colors cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                    title="حذف هذه الحصة"
                    aria-label="حذف هذه الحصة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="planner-slot-modal-title"
        >
          <div
            ref={slotModalRef}
            tabIndex={-1}
            className="bg-slate-100 border border-slate-300 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-300">
              <h3 id="planner-slot-modal-title" className="text-lg font-bold text-slate-950 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-900" />
                <span>{editingSlotId ? 'تعديل موعد وحصة بالجدول' : 'إضافة حصة دراسية جديدة للجدول'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="إغلاق نافذة الحصة"
                className="p-1 rounded-lg hover:bg-slate-300/80 text-slate-800 hover:text-slate-950 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4 text-xs">
              {/* Times */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="planner-slot-start-time" className="block text-slate-950 font-semibold mb-1">وقت البدء (س:د)</label>
                  <input
                    id="planner-slot-start-time"
                    type="time"
                    value={formTimeStart}
                    onChange={(e) => setFormTimeStart(e.target.value)}
                    required
                    className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 font-mono focus:outline-none focus:border-blue-400"
                  />
                </div>
                <div>
                  <label htmlFor="planner-slot-end-time" className="block text-slate-950 font-semibold mb-1">وقت الانتهاء (س:د)</label>
                  <input
                    id="planner-slot-end-time"
                    type="time"
                    value={formTimeEnd}
                    onChange={(e) => setFormTimeEnd(e.target.value)}
                    required
                    className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 font-mono focus:outline-none focus:border-blue-400"
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label htmlFor="planner-slot-subject" className="block text-slate-950 font-semibold mb-1">المادة الدراسية</label>
                <select
                  id="planner-slot-subject"
                  value={formSubjectCode}
                  onChange={(e) => setFormSubjectCode(e.target.value)}
                  className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 focus:outline-none focus:border-blue-400"
                >
                  <option value="ARABIC">اللغة العربية</option>
                  <option value="ENGLISH">اللغة الإنجليزية</option>
                  <option value="CALCULUS">التفاضل والتكامل</option>
                  <option value="ALGEBRA_SOLID_GEO">الجبر والهندسة الفراغية</option>
                  <option value="STATICS">الاستاتيكا</option>
                  <option value="DYNAMICS">الديناميكا</option>
                  <option value="PHYSICS">الفيزياء</option>
                  <option value="CHEMISTRY">الكيمياء</option>
                  <option value="BREAK">استراحة وتجديد النشاط</option>
                </select>
              </div>

              {/* Topic */}
              <div>
                <label htmlFor="planner-slot-topic" className="block text-slate-950 font-semibold mb-1">عنوان الدرس / المهمة المستهدفة</label>
                <input
                  id="planner-slot-topic"
                  type="text"
                  value={formTopic}
                  onChange={(e) => setFormTopic(e.target.value)}
                  placeholder="مثلاً: حل مسائل المعدلات الزمنية على الدائرة والكرة"
                  required
                  className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 placeholder-slate-700 focus:outline-none focus:border-blue-400"
                />
              </div>

              {/* Type and Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="planner-slot-type" className="block text-slate-950 font-semibold mb-1">نوع الجلسة</label>
                  <select
                    id="planner-slot-type"
                    value={formSlotType}
                    onChange={(e) => setFormSlotType(e.target.value as SlotType)}
                    className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 focus:outline-none focus:border-blue-400"
                  >
                    <option value="study">مذاكرة وفهم مفاهيم</option>
                    <option value="practice">تدريب وحل مسائل</option>
                    <option value="revision">مراجعة سريعة</option>
                    <option value="break">استراحة وتنفس</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="planner-slot-priority" className="block text-slate-950 font-semibold mb-1">درجة الأولوية</label>
                  <select
                    id="planner-slot-priority"
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as PriorityLevel)}
                    className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 focus:outline-none focus:border-blue-400"
                  >
                    <option value="critical">أهمية قصوى (مؤكدة بالامتحان)</option>
                    <option value="high">مرتفعة</option>
                    <option value="medium">متوسطة</option>
                  </select>
                </div>
              </div>

              {/* AI Reason */}
              <div>
                <label className="block text-slate-950 font-semibold mb-1">سبب الأولوية أو ملاحظة شخصية</label>
                <textarea
                  value={formAiReason}
                  onChange={(e) => setFormAiReason(e.target.value)}
                  placeholder="مثلاً: حل 5 مسائل امتحانات سابقة لتثبيت الفكرة"
                  rows={2}
                  className="w-full bg-slate-200 border border-slate-300 rounded-xl px-3 py-2 text-slate-950 placeholder-slate-700 focus:outline-none focus:border-blue-400"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-300">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-200 text-slate-950 hover:bg-slate-300 font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
                >
                  حفظ في الجدول
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dynamic Re-scheduling Confirmation Modal */}
      {rescheduleResult && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-md flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-modal-title"
        >
          <div
            ref={rescheduleModalRef}
            tabIndex={-1}
            className="bg-slate-100 border border-slate-300 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-300">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-950 flex items-center justify-center border border-indigo-400/50">
                  <RefreshCw className="w-5 h-5 text-indigo-950" />
                </div>
                <div>
                  <h3 id="reschedule-modal-title" className="text-base font-bold text-slate-950">محرك الجدولة الديناميكي (Dynamic Re-scheduling)</h3>
                  <span className="text-xs text-indigo-950 font-mono">خوارزمية موازنة العبء الدراسي التلقائية</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRescheduleResult(null)}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-slate-900 hover:text-slate-950 hover:bg-slate-300/80 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Results stats */}
            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="p-3 bg-slate-200 rounded-xl border border-slate-300">
                <span className="text-slate-900">الحصص التي أعيد توزيعها:</span>
                <div className="text-base font-bold text-slate-950 mt-0.5">{rescheduleResult.slotsModified} حصص غير مكتملة</div>
              </div>
              <div className="p-3 bg-slate-200 rounded-xl border border-slate-300">
                <span className="text-slate-900">فترة التطبيق المقترحة:</span>
                <div className="text-base font-bold text-indigo-950 mt-0.5 font-mono">١٨:٠٠ إلى ٢٢:٣٠</div>
              </div>
            </div>

            {/* Recovery strategy explanation */}
            <div className="p-4 rounded-2xl bg-indigo-100 border border-indigo-300 text-xs text-slate-950 space-y-1.5 leading-relaxed">
              <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>استراتيجية التعافي والتركيز الذكية:</span>
              </div>
              <p>{rescheduleResult.recoveryStrategy}</p>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleResult(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs text-slate-950 hover:text-slate-950 bg-slate-200 hover:bg-slate-300 cursor-pointer font-semibold"
              >
                إلغاء والاحتفاظ بالجدول الحالي
              </button>
              <button
                onClick={handleApplyReschedule}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/30 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>اعتماد وتطبيق الجدول الموزع آلياً</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

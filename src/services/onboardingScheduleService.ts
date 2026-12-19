import type { DailyScheduleSlot, PriorityLevel } from '../types';
import type { StorageBackend } from './studyPersistenceService';

export const ONBOARDING_COMPLETED_KEY = 'thanaweya_onboarding_completed_v1';
export const ONBOARDING_PROFILE_KEY = 'thanaweya_onboarding_profile_v1';
export const ONBOARDING_COACHING_KEY = 'thanaweya_onboarding_coaching_v1';
export const ONBOARDING_UPDATED_EVENT = 'thanaweya-onboarding-updated';

export type PeakEnergyWindow = 'morning' | 'afternoon' | 'evening';
export type CoachingTone = 'calm_supportive' | 'energetic_competitive' | 'practical_direct';
export type BacklogLevel = 'none' | 'medium' | 'large';
export type SubjectDifficulty = 'easy' | 'medium' | 'hard';

export interface TimeInterval {
  start: number; // minutes since 00:00 (0..1440)
  end: number;   // minutes since 00:00 (0..1440)
  label: string;
  kind: 'sleep' | 'lesson' | 'commute' | 'prayer' | 'meal' | 'exercise';
}

export interface PrayerBreakSlot {
  id: string;
  nameAr: string;
  timeStart: string; // HH:MM
  durationMinutes: number;
  enabled: boolean;
}

export interface MealBreakSlot {
  id: string;
  nameAr: string;
  timeStart: string; // HH:MM
  durationMinutes: number;
  enabled: boolean;
}

export interface FixedLessonCommitment {
  id: string;
  subjectNameAr: string;
  daysOfWeek: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  timeStart: string; // HH:MM
  timeEnd: string;   // HH:MM
  commuteRoundTripMinutes: number; // split evenly before & after lesson
}

export interface OnboardingSubjectState {
  id: string;
  subjectCode: string;
  nameAr: string;
  progressPercent: number; // 0..100
  backlogLevel: BacklogLevel;
  backlogTopicsNote: string;
  difficulty: SubjectDifficulty;
  isCustom?: boolean;
}

export interface ReminderPreferences {
  browserNotificationsEnabled: boolean;
  coachingTone: CoachingTone;
  sessionStartReminder: boolean;
  pomodoroBreakReminder: boolean;
  eveningReviewReminder: boolean;
}

export interface OnboardingProfile {
  version: number;
  studentAge?: number; // 12..22 (defaults to 17 for Grade 12 / Thanaweya Amma)
  wakeTime: string; // HH:MM
  sleepTime: string; // HH:MM
  peakEnergy: PeakEnergyWindow;
  prayersEnabled: boolean;
  prayerBreaks: PrayerBreakSlot[];
  meals: MealBreakSlot[];
  exerciseBreak: {
    enabled: boolean;
    timeStart: string;
    durationMinutes: number;
  };
  fixedLessons: FixedLessonCommitment[];
  subjects: OnboardingSubjectState[];
  reminders: ReminderPreferences;
  updatedAt: string;
}

export interface OnboardingCompletionRecord {
  completed: boolean;
  skipped: boolean;
  completedAt: string;
  mode: 'wizard' | 'default_skip';
}

export interface SmartCoachingPlan {
  headlineAr: string;
  summaryTextAr: string;
  rationalePointsAr: string[];
  totalStudyMinutes: number;
  backlogMinutes: number;
  backlogSharePercent: number;
  deferredBacklogMinutes?: number;
  newStudyMinutes: number;
  revisionMinutes: number;
  breakMinutes: number;
  freeWindowCount: number;
  totalFreeMinutes: number;
  studentAge?: number;
  recommendedSleepRangeLabelAr?: string;
  rawSleepHours?: number;
  sleepHours: number;
  sleepAutoProtected?: boolean;
  effectiveSleepTime?: string;
  lateLessonSleepConflictAr?: string;
  overlapCount?: number;
  minBreakGapMinutes?: number;
  hasSleepWarning: boolean;
  sleepWarningAr?: string;
  peakEnergy: PeakEnergyWindow;
  coachingTone: CoachingTone;
  targetDayIndex: number;
  generatedAt: string;
  blockedIntervals: TimeInterval[];
}

export interface SmartReminderItem {
  id: string;
  type: 'session_start' | 'pomodoro_break' | 'evening_review';
  timeHHMM: string;
  titleAr: string;
  bodyAr: string;
  relatedSlotId?: string;
}

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export interface ReminderDispatchResult {
  deliveredVia: 'browser_notification' | 'in_app_fallback';
  permission: NotificationPermissionState;
  titleAr: string;
  bodyAr: string;
  shouldPlayAudio: boolean;
}

export interface GeneratedOnboardingScheduleResult {
  schedule: DailyScheduleSlot[];
  coachingPlan: SmartCoachingPlan;
  reminders: SmartReminderItem[];
}

export const DAYS_OF_WEEK_AR: Array<{ index: number; shortAr: string; fullAr: string }> = [
  { index: 6, shortAr: 'السبت', fullAr: 'السبت' },
  { index: 0, shortAr: 'الأحد', fullAr: 'الأحد' },
  { index: 1, shortAr: 'الإثنين', fullAr: 'الإثنين' },
  { index: 2, shortAr: 'الثلاثاء', fullAr: 'الثلاثاء' },
  { index: 3, shortAr: 'الأربعاء', fullAr: 'الأربعاء' },
  { index: 4, shortAr: 'الخميس', fullAr: 'الخميس' },
  { index: 5, shortAr: 'الجمعة', fullAr: 'الجمعة' }
];

export const COACHING_TONE_LABELS_AR: Record<
  CoachingTone,
  { title: string; subtitle: string; sampleMessage: string }
> = {
  calm_supportive: {
    title: 'هادئ وداعم',
    subtitle: 'نبرة لطيفة تقلل التوتر وتحمي توازنك النفسي.',
    sampleMessage: 'خذ نفساً عميقاً، خطوة واحدة مركزة الآن تصنع فرقاً كبيراً بنهاية اليوم.'
  },
  energetic_competitive: {
    title: 'حماسي وتنافسي',
    subtitle: 'تحفيز قوي وتحديات قصيرة لرفع سرعتك وإنجازك.',
    sampleMessage: 'جاهز للجولة القادمة؟ أنهِ هذه الحصة بتركيز كامل واحتفظ بسلسلة التفوق.'
  },
  practical_direct: {
    title: 'عملي ومباشر',
    subtitle: 'تعليمات مختصرة وواضحة تركز على التنفيذ الفوري.',
    sampleMessage: 'ابدأ الجلسة الآن: 50 دقيقة حل مركز، تليها 10 دقائق راحة بعيداً عن الشاشة.'
  }
};

export const PEAK_ENERGY_LABELS_AR: Record<
  PeakEnergyWindow,
  { title: string; rangeLabel: string; startMin: number; endMin: number; description: string }
> = {
  morning: {
    title: 'الفترة الصباحية',
    rangeLabel: '07:00 – 12:00',
    startMin: 7 * 60,
    endMin: 12 * 60,
    description: 'أعلى صفاء ذهني لاستيعاب المفاهيم الجديدة والمسائل المركبة.'
  },
  afternoon: {
    title: 'فترة الظهيرة والعصر',
    rangeLabel: '12:00 – 17:00',
    startMin: 12 * 60,
    endMin: 17 * 60,
    description: 'مناسبة للتدريب التفاعلي والمواد التي تحتاج تحليلاً وخطوات متتابعة.'
  },
  evening: {
    title: 'الفترة المسائية',
    rangeLabel: '17:00 – 22:00',
    startMin: 17 * 60,
    endMin: 22 * 60,
    description: 'مناسبة للتركيز العميق الهادئ بعد انتهاء الدروس والالتزامات اليومية.'
  }
};

export function createDefaultOnboardingSubjects(): OnboardingSubjectState[] {
  return [
    {
      id: 'sub_calculus',
      subjectCode: 'CALCULUS',
      nameAr: 'التفاضل والتكامل',
      progressPercent: 45,
      backlogLevel: 'medium',
      backlogTopicsNote: 'قواعد الاشتقاق الضمني والمعدلات الزمنية',
      difficulty: 'hard'
    },
    {
      id: 'sub_algebra',
      subjectCode: 'ALGEBRA',
      nameAr: 'الجبر والهندسة الفراغية',
      progressPercent: 55,
      backlogLevel: 'none',
      backlogTopicsNote: '',
      difficulty: 'medium'
    },
    {
      id: 'sub_statics',
      subjectCode: 'STATICS',
      nameAr: 'الاستاتيكا',
      progressPercent: 50,
      backlogLevel: 'none',
      backlogTopicsNote: '',
      difficulty: 'medium'
    },
    {
      id: 'sub_dynamics',
      subjectCode: 'DYNAMICS',
      nameAr: 'الديناميكا',
      progressPercent: 35,
      backlogLevel: 'medium',
      backlogTopicsNote: 'قوانين نيوتن وتطبيقات الحركة',
      difficulty: 'hard'
    },
    {
      id: 'sub_physics',
      subjectCode: 'PHYSICS',
      nameAr: 'الفيزياء',
      progressPercent: 40,
      backlogLevel: 'none',
      backlogTopicsNote: '',
      difficulty: 'hard'
    }
  ];
}

export function createDefaultOnboardingProfile(): OnboardingProfile {
  return {
    version: 1,
    studentAge: 17,
    wakeTime: '07:00',
    sleepTime: '23:00',
    peakEnergy: 'evening',
    prayersEnabled: true,
    prayerBreaks: [
      { id: 'pr_dhuhr', nameAr: 'صلاة الظهر', timeStart: '12:15', durationMinutes: 15, enabled: true },
      { id: 'pr_asr', nameAr: 'صلاة العصر', timeStart: '15:20', durationMinutes: 15, enabled: true },
      { id: 'pr_maghrib', nameAr: 'صلاة المغرب', timeStart: '17:50', durationMinutes: 15, enabled: true },
      { id: 'pr_isha', nameAr: 'صلاة العشاء', timeStart: '19:15', durationMinutes: 15, enabled: true }
    ],
    meals: [
      { id: 'ml_breakfast', nameAr: 'الإفطار', timeStart: '07:30', durationMinutes: 25, enabled: true },
      { id: 'ml_lunch', nameAr: 'الغداء', timeStart: '14:30', durationMinutes: 35, enabled: true },
      { id: 'ml_dinner', nameAr: 'العشاء', timeStart: '20:30', durationMinutes: 25, enabled: true }
    ],
    exerciseBreak: {
      enabled: true,
      timeStart: '17:00',
      durationMinutes: 30
    },
    fixedLessons: [],
    subjects: createDefaultOnboardingSubjects(),
    reminders: {
      browserNotificationsEnabled: false,
      coachingTone: 'calm_supportive',
      sessionStartReminder: true,
      pomodoroBreakReminder: true,
      eveningReviewReminder: true
    },
    updatedAt: new Date().toISOString()
  };
}

/**
 * Built-in stress-test case: student with severe backlog across all 5 subjects
 * and late-night private lessons plus an unhealthy attempted bedtime (01:00 -> 06:30).
 */
export function createLateNightBacklogStressProfile(studentAge = 17): OnboardingProfile {
  const base = createDefaultOnboardingProfile();
  return {
    ...base,
    studentAge,
    wakeTime: '06:30',
    sleepTime: '01:00', // Only 5.5h raw sleep -> engine must auto-protect age-matched minimum
    peakEnergy: 'evening',
    fixedLessons: [
      {
        id: 'stress_lesson_1',
        subjectNameAr: 'الفيزياء (مجموعة مسائية)',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        timeStart: '18:30',
        timeEnd: '20:30',
        commuteRoundTripMinutes: 30
      },
      {
        id: 'stress_lesson_2',
        subjectNameAr: 'التفاضل والتكامل (مراجعة ليلية متأخرة)',
        daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        timeStart: '21:15',
        timeEnd: '22:45',
        commuteRoundTripMinutes: 30
      }
    ],
    subjects: base.subjects.map((sub) => ({
      ...sub,
      progressPercent: 20,
      backlogLevel: 'large',
      backlogTopicsNote: sub.backlogTopicsNote || `تراكمات الوحدات الأولى في ${sub.nameAr}`,
      difficulty: 'hard'
    })),
    reminders: {
      ...base.reminders,
      coachingTone: 'calm_supportive'
    },
    updatedAt: new Date().toISOString()
  };
}

export function parseHHMM(value: string, fallbackMinutes = 0): number {
  if (typeof value !== 'string') return fallbackMinutes;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallbackMinutes;
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return fallbackMinutes;
  }
  return h * 60 + m;
}

export function formatHHMM(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function calculateSleepDurationMinutes(wakeTime: string, sleepTime: string): number {
  const wake = parseHHMM(wakeTime, 7 * 60);
  const sleep = parseHHMM(sleepTime, 23 * 60 + 30);
  if (sleep === wake) return 0;
  if (sleep > wake) {
    return 1440 - sleep + wake;
  }
  return wake - sleep;
}

export interface AgeSleepRecommendation {
  minHours: number;
  maxHours: number;
  minMinutes: number;
  ageGroupLabelAr: string;
  rangeLabelAr: string;
}

/**
 * Age-appropriate healthy sleep ranges based on WHO / AASM / NSF guidelines:
 * - <= 13 yrs (Early Teens): 9–11 hours
 * - 14–17 yrs (High School / Thanaweya Amma): 8–10 hours
 * - >= 18 yrs (Young Adults): 7–9 hours
 */
export function getRecommendedSleepRangeForAge(age = 17): AgeSleepRecommendation {
  const safeAge = Number.isFinite(age) ? Math.max(10, Math.min(30, Math.round(age))) : 17;
  if (safeAge <= 13) {
    return {
      minHours: 9,
      maxHours: 11,
      minMinutes: 540,
      ageGroupLabelAr: 'المرحلة الإعدادية (13 سنة فأقل)',
      rangeLabelAr: '9 إلى 11 ساعة'
    };
  }
  if (safeAge <= 17) {
    return {
      minHours: 8,
      maxHours: 10,
      minMinutes: 480,
      ageGroupLabelAr: 'المرحلة الثانوية (14–17 سنة)',
      rangeLabelAr: '8 إلى 10 ساعات'
    };
  }
  return {
    minHours: 7,
    maxHours: 9,
    minMinutes: 420,
    ageGroupLabelAr: 'الشباب (18 سنة فأكثر)',
    rangeLabelAr: '7 إلى 9 ساعات'
  };
}

export interface ProtectedSleepWindowResult {
  rawMinutes: number;
  rawHours: number;
  effectiveMinutes: number;
  effectiveHours: number;
  effectiveSleepTime: string;
  effectiveWakeTime: string;
  studentAge: number;
  recommendation: AgeSleepRecommendation;
  wasAutoProtected: boolean;
  hasWarning: boolean;
  warningAr?: string;
}

export function computeProtectedSleepWindow(
  wakeTime: string,
  sleepTime: string,
  studentAge = 17
): ProtectedSleepWindowResult {
  const safeAge = Number.isFinite(studentAge) ? Math.max(10, Math.min(30, Math.round(studentAge))) : 17;
  const recommendation = getRecommendedSleepRangeForAge(safeAge);
  const rawMinutes = calculateSleepDurationMinutes(wakeTime, sleepTime);
  const rawHours = Math.round((rawMinutes / 60) * 10) / 10;

  if (rawMinutes < recommendation.minMinutes) {
    const wakeMin = parseHHMM(wakeTime, 7 * 60);
    const protectedSleepMin = (wakeMin - recommendation.minMinutes + 1440) % 1440;
    const effectiveSleepTime = formatHHMM(protectedSleepMin);
    const effectiveMinutes = recommendation.minMinutes;
    const effectiveHours = Math.round((effectiveMinutes / 60) * 10) / 10;
    return {
      rawMinutes,
      rawHours,
      effectiveMinutes,
      effectiveHours,
      effectiveSleepTime,
      effectiveWakeTime: wakeTime,
      studentAge: safeAge,
      recommendation,
      wasAutoProtected: true,
      hasWarning: true,
      warningAr: `مدة النوم المدخلة (${rawHours} ساعة) أقل من الحد الصحي لعمر ${safeAge} سنة (${recommendation.rangeLabelAr}). فعّل المحرك الحماية التلقائية وأغلق الجدولة من الساعة ${effectiveSleepTime} حتى ${wakeTime} لضمان ${effectiveHours} ساعات نوم كاملة.`
    };
  }

  return {
    rawMinutes,
    rawHours,
    effectiveMinutes: rawMinutes,
    effectiveHours: rawHours,
    effectiveSleepTime: sleepTime,
    effectiveWakeTime: wakeTime,
    studentAge: safeAge,
    recommendation,
    wasAutoProtected: false,
    hasWarning: false
  };
}

export function isMinimumSleepMet(
  wakeTime: string,
  sleepTime: string,
  studentAge = 17
): {
  minutes: number;
  hours: number;
  minRequiredHours: number;
  recommendedRangeAr: string;
  hasWarning: boolean;
  warningAr?: string;
} {
  const res = computeProtectedSleepWindow(wakeTime, sleepTime, studentAge);
  return {
    minutes: res.rawMinutes,
    hours: res.rawHours,
    minRequiredHours: res.recommendation.minHours,
    recommendedRangeAr: res.recommendation.rangeLabelAr,
    hasWarning: res.hasWarning,
    warningAr: res.warningAr
  };
}

function clampInterval(start: number, end: number): { start: number; end: number } | null {
  const s = Math.max(0, Math.min(1440, start));
  const e = Math.max(0, Math.min(1440, end));
  if (e <= s) return null;
  return { start: s, end: e };
}

export function computeBlockedIntervals(
  profile: OnboardingProfile,
  targetDayIndex: number
): TimeInterval[] {
  const blocked: TimeInterval[] = [];
  const protectedSleep = computeProtectedSleepWindow(
    profile.wakeTime,
    profile.sleepTime,
    profile.studentAge ?? 17
  );
  const wake = parseHHMM(protectedSleep.effectiveWakeTime, 7 * 60);
  const sleep = parseHHMM(protectedSleep.effectiveSleepTime, 23 * 60);

  // Protected healthy sleep window (overnight or same-day) matched to student age
  if (sleep > wake) {
    if (wake > 0) {
      blocked.push({ start: 0, end: wake, label: 'النوم الصحي المحمي', kind: 'sleep' });
    }
    if (sleep < 1440) {
      blocked.push({ start: sleep, end: 1440, label: 'النوم الصحي المحمي', kind: 'sleep' });
    }
  } else if (sleep < wake) {
    blocked.push({ start: sleep, end: wake, label: 'النوم الصحي المحمي', kind: 'sleep' });
  }

  // Fixed lessons + round-trip commute buffer
  for (const lesson of profile.fixedLessons) {
    const runsToday =
      lesson.daysOfWeek.length === 0 || lesson.daysOfWeek.includes(targetDayIndex);
    if (!runsToday) continue;

    const lessonStart = parseHHMM(lesson.timeStart, 14 * 60);
    const lessonEnd = parseHHMM(lesson.timeEnd, lessonStart + 90);
    if (lessonEnd <= lessonStart) continue;

    const roundTrip = Math.max(0, Math.min(240, Math.round(lesson.commuteRoundTripMinutes || 0)));
    const beforeCommute = Math.floor(roundTrip / 2);
    const afterCommute = roundTrip - beforeCommute;

    if (beforeCommute > 0) {
      const c1 = clampInterval(lessonStart - beforeCommute, lessonStart);
      if (c1) {
        blocked.push({
          ...c1,
          label: `مواصلات قبل ${lesson.subjectNameAr}`,
          kind: 'commute'
        });
      }
    }

    const lessonClamped = clampInterval(lessonStart, lessonEnd);
    if (lessonClamped) {
      blocked.push({
        ...lessonClamped,
        label: `درس: ${lesson.subjectNameAr}`,
        kind: 'lesson'
      });
    }

    if (afterCommute > 0) {
      const c2 = clampInterval(lessonEnd, lessonEnd + afterCommute);
      if (c2) {
        blocked.push({
          ...c2,
          label: `مواصلات بعد ${lesson.subjectNameAr}`,
          kind: 'commute'
        });
      }
    }
  }

  // Prayer breaks
  if (profile.prayersEnabled) {
    for (const p of profile.prayerBreaks) {
      if (!p.enabled) continue;
      const start = parseHHMM(p.timeStart, 12 * 60);
      const end = start + Math.max(10, Math.min(45, p.durationMinutes || 15));
      const clamped = clampInterval(start, end);
      if (clamped) {
        blocked.push({ ...clamped, label: p.nameAr, kind: 'prayer' });
      }
    }
  }

  // Meals
  for (const m of profile.meals) {
    if (!m.enabled) continue;
    const start = parseHHMM(m.timeStart, 14 * 60);
    const end = start + Math.max(10, Math.min(90, m.durationMinutes || 25));
    const clamped = clampInterval(start, end);
    if (clamped) {
      blocked.push({ ...clamped, label: m.nameAr, kind: 'meal' });
    }
  }

  // Physical break / light exercise
  if (profile.exerciseBreak.enabled) {
    const start = parseHHMM(profile.exerciseBreak.timeStart, 17 * 60);
    const end = start + Math.max(15, Math.min(120, profile.exerciseBreak.durationMinutes || 30));
    const clamped = clampInterval(start, end);
    if (clamped) {
      blocked.push({ ...clamped, label: 'راحة بدنية / رياضة خفيفة', kind: 'exercise' });
    }
  }

  return blocked.sort((a, b) => a.start - b.start || a.end - b.end);
}

export function mergeIntervals(intervals: Array<{ start: number; end: number }>): Array<{ start: number; end: number }> {
  if (intervals.length === 0) return [];
  const sorted = [...intervals].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Array<{ start: number; end: number }> = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i += 1) {
    const curr = sorted[i];
    const last = merged[merged.length - 1];
    if (curr.start <= last.end) {
      last.end = Math.max(last.end, curr.end);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

export function computeFreeIntervals(blocked: TimeInterval[]): Array<{ start: number; end: number }> {
  const merged = mergeIntervals(blocked);
  const free: Array<{ start: number; end: number }> = [];
  let cursor = 0;

  for (const b of merged) {
    if (b.start > cursor) {
      free.push({ start: cursor, end: b.start });
    }
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < 1440) {
    free.push({ start: cursor, end: 1440 });
  }

  return free.filter((w) => w.end - w.start >= 25);
}

export function calculateBacklogSharePercent(subjects: OnboardingSubjectState[]): number {
  const backlogSubjects = subjects.filter((s) => s.backlogLevel !== 'none');
  if (backlogSubjects.length === 0) return 0;

  let severityScore = 0;
  for (const s of backlogSubjects) {
    severityScore += s.backlogLevel === 'large' ? 2 : 1;
  }
  const maxScore = Math.max(1, subjects.length * 2);
  const ratio = severityScore / maxScore;
  // Strictly clamp inside 25%..40% when backlog exists
  const pct = Math.round(25 + ratio * 15);
  return Math.max(25, Math.min(40, pct));
}

function difficultyWeight(difficulty: SubjectDifficulty): number {
  if (difficulty === 'hard') return 3;
  if (difficulty === 'medium') return 2;
  return 1;
}

function mapDifficultyToPriority(difficulty: SubjectDifficulty, isBacklog: boolean): PriorityLevel {
  if (difficulty === 'hard' || isBacklog) return 'critical';
  if (difficulty === 'medium') return 'high';
  return 'medium';
}

function overlapMinutes(aStart: number, aEnd: number, bStart: number, bEnd: number): number {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

interface CandidateChunk {
  start: number;
  end: number;
  duration: number;
  isPeak: boolean;
}

function carveStudyChunks(
  freeWindows: Array<{ start: number; end: number }>,
  peakStart: number,
  peakEnd: number,
  maxTotalStudyMinutes: number
): { chunks: CandidateChunk[]; breaks: Array<{ start: number; end: number }> } {
  const chunks: CandidateChunk[] = [];
  const breaks: Array<{ start: number; end: number }> = [];
  let accumulatedStudy = 0;

  for (const win of freeWindows) {
    let cursor = win.start;
    while (win.end - cursor >= 25 && accumulatedStudy < maxTotalStudyMinutes) {
      const remaining = win.end - cursor;
      const budget = maxTotalStudyMinutes - accumulatedStudy;
      let dur = 50;

      if (remaining < 60) {
        dur = Math.min(remaining, budget);
      } else if (remaining < 90) {
        dur = Math.min(50, budget);
      } else {
        dur = Math.min(50, budget);
      }

      if (dur < 25) break;

      const chunkEnd = cursor + dur;
      const peakOverlap = overlapMinutes(cursor, chunkEnd, peakStart, peakEnd);
      chunks.push({
        start: cursor,
        end: chunkEnd,
        duration: dur,
        isPeak: peakOverlap >= dur / 2
      });
      accumulatedStudy += dur;
      cursor = chunkEnd;

      // Always protect a >= 10 minute break before the next study chunk in the same free window
      if (win.end - cursor >= 35 && accumulatedStudy < maxTotalStudyMinutes) {
        const breakDur = dur >= 50 ? 15 : 10;
        const clampedBreakEnd = Math.min(win.end, cursor + breakDur);
        if (clampedBreakEnd - cursor >= 10) {
          breaks.push({ start: cursor, end: clampedBreakEnd });
          cursor = clampedBreakEnd;
        } else {
          break;
        }
      } else {
        break;
      }
    }
  }

  return { chunks, breaks };
}

function buildCoachingHeadline(tone: CoachingTone, peak: PeakEnergyWindow, backlogPct: number): string {
  const peakTitle = PEAK_ENERGY_LABELS_AR[peak].title;
  if (tone === 'energetic_competitive') {
    return backlogPct > 0
      ? `خطتك القتالية جاهزة: تركيز الذروة في ${peakTitle} + تقليص التراكمات (${backlogPct}%)`
      : `خطتك القتالية جاهزة: أقصى إنجاز خلال ${peakTitle}`;
  }
  if (tone === 'practical_direct') {
    return backlogPct > 0
      ? `خطة اليوم: دروس جديدة في ${peakTitle} · تراكمات ${backlogPct}% · استراحات محمية`
      : `خطة اليوم: دروس جديدة وتدريب نشط في ${peakTitle}`;
  }
  return backlogPct > 0
    ? `جدولك المتوازن جاهز: يحمي راحتك ويدمج التراكمات (${backlogPct}%) بهدوء`
    : `جدولك المتوازن جاهز حول ذروة تركيزك في ${peakTitle}`;
}

export function buildReminderSchedule(
  slots: DailyScheduleSlot[],
  prefs: ReminderPreferences
): SmartReminderItem[] {
  const reminders: SmartReminderItem[] = [];
  const studySlots = slots.filter((s) => s.slotType !== 'break');

  if (prefs.sessionStartReminder && studySlots.length > 0) {
    const first = studySlots[0];
    const startCopy =
      prefs.coachingTone === 'energetic_competitive'
        ? `انطلاق الجلسة الأولى: ${first.subjectNameAr} — ${first.topic}. ابدأ بقوة!`
        : prefs.coachingTone === 'practical_direct'
        ? `موعد الجلسة: ${first.subjectNameAr} (${first.timeStart} – ${first.timeEnd}).`
        : `حان وقت البدء بهدوء في ${first.subjectNameAr}: ${first.topic}.`;
    reminders.push({
      id: `rem_start_${first.id}`,
      type: 'session_start',
      timeHHMM: first.timeStart,
      titleAr: 'تنبيه بداية حصة المذاكرة',
      bodyAr: startCopy,
      relatedSlotId: first.id
    });
  }

  if (prefs.pomodoroBreakReminder) {
    const firstBreak = slots.find((s) => s.slotType === 'break');
    if (firstBreak) {
      reminders.push({
        id: `rem_break_${firstBreak.id}`,
        type: 'pomodoro_break',
        timeHHMM: firstBreak.timeStart,
        titleAr: 'وقت الاستراحة وحماية التركيز',
        bodyAr:
          prefs.coachingTone === 'practical_direct'
            ? `استراحة ${firstBreak.timeStart} – ${firstBreak.timeEnd}. ابتعد عن الشاشة واشرب ماء.`
            : 'أحسنت التركيز! خذ استراحتك المجدولة الآن، تمشَّ قليلاً لتثبيت المعلومات في الذاكرة.',
        relatedSlotId: firstBreak.id
      });
    }
  }

  if (prefs.eveningReviewReminder && studySlots.length > 0) {
    const revSlot =
      [...studySlots].reverse().find((s) => s.slotType === 'revision') ||
      studySlots[studySlots.length - 1];
    reminders.push({
      id: `rem_evening_${revSlot.id}`,
      type: 'evening_review',
      timeHHMM: revSlot.timeStart,
      titleAr: 'مراجعة المساء السريعة (Active Recall)',
      bodyAr:
        prefs.coachingTone === 'energetic_competitive'
          ? `جولة التثبيت الأخيرة: اختبر نفسك في أهم قوانين اليوم وأغلق اليوم بانتصار.`
          : 'خصص 15–25 دقيقة لاسترجاع أهم القوانين والأفكار التي ذاكرتها اليوم قبل النوم.',
      relatedSlotId: revSlot.id
    });
  }

  return reminders;
}

export function verifyScheduleInvariants(
  slots: DailyScheduleSlot[],
  blocked: TimeInterval[]
): { overlapCount: number; minBreakGapMinutes: number; hasStackedSlots: boolean } {
  const sorted = [...slots].sort((a, b) => parseHHMM(a.timeStart) - parseHHMM(b.timeStart));
  let overlapCount = 0;

  for (let i = 0; i < sorted.length; i += 1) {
    const aStart = parseHHMM(sorted[i].timeStart);
    const aEnd = parseHHMM(sorted[i].timeEnd);
    if (aEnd <= aStart) {
      overlapCount += 1;
    }
    for (let j = i + 1; j < sorted.length; j += 1) {
      const bStart = parseHHMM(sorted[j].timeStart);
      const bEnd = parseHHMM(sorted[j].timeEnd);
      if (Math.max(aStart, bStart) < Math.min(aEnd, bEnd)) {
        overlapCount += 1;
      }
    }
    for (const blk of blocked) {
      if (Math.max(aStart, blk.start) < Math.min(aEnd, blk.end)) {
        overlapCount += 1;
      }
    }
  }

  // Verify minimum recovery gap between consecutive study/practice/revision blocks
  const studyOnly = sorted.filter((s) => s.slotType !== 'break');
  let minBreakGapMinutes = Number.POSITIVE_INFINITY;
  for (let i = 1; i < studyOnly.length; i += 1) {
    const prevEnd = parseHHMM(studyOnly[i - 1].timeEnd);
    const currStart = parseHHMM(studyOnly[i].timeStart);
    const gap = currStart - prevEnd;
    if (gap < minBreakGapMinutes) minBreakGapMinutes = gap;
  }

  return {
    overlapCount,
    minBreakGapMinutes: Number.isFinite(minBreakGapMinutes) ? minBreakGapMinutes : 0,
    hasStackedSlots: overlapCount > 0 || (studyOnly.length >= 2 && minBreakGapMinutes < 10)
  };
}

export function generateSmartScheduleFromOnboarding(
  profile: OnboardingProfile,
  targetDayIndex: number = new Date().getDay()
): GeneratedOnboardingScheduleResult {
  const protectedSleep = computeProtectedSleepWindow(
    profile.wakeTime,
    profile.sleepTime,
    profile.studentAge ?? 17
  );
  const blocked = computeBlockedIntervals(profile, targetDayIndex);
  const freeWindows = computeFreeIntervals(blocked);
  const totalFreeMinutes = freeWindows.reduce((sum, w) => sum + (w.end - w.start), 0);

  // Detect any fixed lesson / commute intruding into the age-matched protected sleep window
  const sleepIntervals = blocked.filter((b) => b.kind === 'sleep');
  const lessonOrCommute = blocked.filter((b) => b.kind === 'lesson' || b.kind === 'commute');
  const collidingLessonNames = new Set<string>();
  for (const lc of lessonOrCommute) {
    for (const sl of sleepIntervals) {
      if (Math.max(lc.start, sl.start) < Math.min(lc.end, sl.end)) {
        collidingLessonNames.add(lc.label);
      }
    }
  }
  const lateLessonSleepConflictAr =
    collidingLessonNames.size > 0
      ? `تنبيه تعارض ليلي: (${Array.from(collidingLessonNames).join('، ')}) يمتد داخل وقت النوم الصحي المحمي لعمر ${protectedSleep.studentAge} سنة. لم يتم جدولة أي مذاكرة بعد الساعة ${protectedSleep.effectiveSleepTime}، ويُنصح بنقل الحصة لموعد أبكر عند الإمكان.`
      : undefined;

  const peakMeta = PEAK_ENERGY_LABELS_AR[profile.peakEnergy];
  const subjects =
    profile.subjects.length > 0 ? profile.subjects : createDefaultOnboardingSubjects();

  // Target realistic daily study budget (up to 6h30m = 390 min, bounded by free windows)
  const targetBudget = Math.min(390, Math.max(60, Math.floor(totalFreeMinutes * 0.78)));
  const { chunks, breaks } = carveStudyChunks(
    freeWindows,
    peakMeta.startMin,
    peakMeta.endMin,
    targetBudget
  );

  // Determine backlog subjects & target share (25%..40% when backlog exists)
  const backlogSubjects = subjects
    .filter((s) => s.backlogLevel !== 'none')
    .sort((a, b) => {
      const aScore = (a.backlogLevel === 'large' ? 10 : 5) + difficultyWeight(a.difficulty);
      const bScore = (b.backlogLevel === 'large' ? 10 : 5) + difficultyWeight(b.difficulty);
      return bScore - aScore;
    });

  const targetBacklogShare = calculateBacklogSharePercent(subjects);
  const newSubjectsSorted = [...subjects].sort((a, b) => {
    const scoreA = difficultyWeight(a.difficulty) * 2 + (100 - a.progressPercent) / 25;
    const scoreB = difficultyWeight(b.difficulty) * 2 + (100 - b.progressPercent) / 25;
    return scoreB - scoreA;
  });

  const totalChunkMinutes = chunks.reduce((s, c) => s + c.duration, 0);
  const chunkRoles: Array<'new' | 'backlog' | 'revision'> = chunks.map(() => 'new');

  // Assign last chunk to Active Recall / Spaced Repetition revision when >= 2 chunks
  if (chunks.length >= 2) {
    chunkRoles[chunkRoles.length - 1] = 'revision';
  }

  // Assign backlog chunks carefully so backlog minutes land within 25%..40% of total study time
  if (backlogSubjects.length > 0 && chunks.length >= 3) {
    const minBacklogMin = totalChunkMinutes * 0.25;
    const maxBacklogMin = totalChunkMinutes * 0.4;
    const idealBacklogMin = totalChunkMinutes * (targetBacklogShare / 100);

    let assignedBacklogMin = 0;
    // Prefer non-peak slots for backlog first (keeping peak slots for hard new lessons)
    const candidateIndices = chunks
      .map((c, idx) => ({ idx, isPeak: c.isPeak, dur: c.duration }))
      .filter((item) => chunkRoles[item.idx] !== 'revision')
      .sort((a, b) => Number(a.isPeak) - Number(b.isPeak) || b.dur - a.dur);

    for (const cand of candidateIndices) {
      if (assignedBacklogMin >= minBacklogMin) {
        const nextTotal = assignedBacklogMin + cand.dur;
        if (nextTotal > maxBacklogMin) continue;
        if (Math.abs(nextTotal - idealBacklogMin) >= Math.abs(assignedBacklogMin - idealBacklogMin)) {
          continue;
        }
      }
      if (assignedBacklogMin + cand.dur <= maxBacklogMin + 0.01) {
        chunkRoles[cand.idx] = 'backlog';
        assignedBacklogMin += cand.dur;
      }
    }

    // Fallback: if still below 25% because uniform chunk durations jumped slightly over, allow closest non-revision slot
    if (assignedBacklogMin === 0 && candidateIndices.length > 0) {
      chunkRoles[candidateIndices[0].idx] = 'backlog';
    }
  } else if (backlogSubjects.length > 0 && chunks.length === 2) {
    // 2 chunks => 1 backlog (or revision), keep 1 new + 1 backlog/recall
    chunkRoles[0] = 'new';
    chunkRoles[1] = 'backlog';
  }

  // Assign subjects to each chunk (hardest new subjects placed in peak slots first)
  let newCursor = 0;
  let backlogCursor = 0;
  const slots: DailyScheduleSlot[] = [];
  let backlogMinutes = 0;
  let newStudyMinutes = 0;
  let revisionMinutes = 0;

  // Order indices of 'new' chunks so peak ones receive hardest subjects
  const newIndices = chunks
    .map((c, idx) => ({ idx, isPeak: c.isPeak }))
    .filter((item) => chunkRoles[item.idx] === 'new')
    .sort((a, b) => Number(b.isPeak) - Number(a.isPeak));

  const newSubjectByChunkIndex = new Map<number, OnboardingSubjectState>();
  for (const item of newIndices) {
    const subj = newSubjectsSorted[newCursor % newSubjectsSorted.length];
    newSubjectByChunkIndex.set(item.idx, subj);
    newCursor += 1;
  }

  chunks.forEach((chunk, idx) => {
    const role = chunkRoles[idx];
    const timeStart = formatHHMM(chunk.start);
    const timeEnd = formatHHMM(chunk.end);

    if (role === 'backlog' && backlogSubjects.length > 0) {
      const subj = backlogSubjects[backlogCursor % backlogSubjects.length];
      backlogCursor += 1;
      backlogMinutes += chunk.duration;

      const backlogHint = subj.backlogTopicsNote.trim()
        ? `تعويض تراكمات: ${subj.backlogTopicsNote.trim()}`
        : `تعويض تراكمات ${subj.nameAr} (استدعاء نشط + حل مسائل متدرجة)`;

      slots.push({
        id: `onb_slot_bl_${idx + 1}`,
        timeStart,
        timeEnd,
        subjectCode: subj.subjectCode,
        subjectNameAr: subj.nameAr,
        topic: backlogHint,
        slotType: 'practice',
        priority: mapDifficultyToPriority(subj.difficulty, true),
        isCompleted: false,
        notes: 'مخصصة ضمن حصة التراكمات اليومية (25%–40%) لتقليص الفجوات دون إهمال المنهج الجديد.',
        aiPriorityReason: `تم تخصيص ${chunk.duration} دقيقة لتقليص تراكمات ${subj.nameAr} بتوازن مع الدروس الجديدة.`
      });
      return;
    }

    if (role === 'revision') {
      const subj = newSubjectsSorted[0];
      revisionMinutes += chunk.duration;
      slots.push({
        id: `onb_slot_rev_${idx + 1}`,
        timeStart,
        timeEnd,
        subjectCode: subj.subjectCode,
        subjectNameAr: subj.nameAr,
        topic: `مراجعة سريعة وتكرار متباعد (Active Recall) لأهم نقاط اليوم`,
        slotType: 'revision',
        priority: 'high',
        isCompleted: false,
        notes: 'اختبر نفسك بدون النظر للكتاب لاسترجاع القوانين والأخطاء الشائعة قبل النوم.',
        aiPriorityReason: 'جلسة تكرار متباعد في نهاية اليوم لتثبيت المعلومات في الذاكرة طويلة المدى.'
      });
      return;
    }

    const subj = newSubjectByChunkIndex.get(idx) || newSubjectsSorted[0];
    newStudyMinutes += chunk.duration;
    const isPracticeSlot = chunk.duration <= 40 || (idx > 0 && idx % 3 === 1);
    const topicLabel = isPracticeSlot
      ? `تدريب تفاعلي وحل مسائل: ${subj.nameAr} (تطبيق نشط)`
      : `درس جديد ومفاهيم أساسية: ${subj.nameAr}`;

    slots.push({
      id: `onb_slot_new_${idx + 1}`,
      timeStart,
      timeEnd,
      subjectCode: subj.subjectCode,
      subjectNameAr: subj.nameAr,
      topic: topicLabel,
      slotType: isPracticeSlot ? 'practice' : 'study',
      priority: mapDifficultyToPriority(subj.difficulty, false),
      isCompleted: false,
      notes: chunk.isPeak
        ? `مجدولة في وقت ذروتك الذهنية (${peakMeta.title}) لتحقيق أعلى استيعاب.`
        : 'موزعة بمرونة بعيداً عن مواعيد الدروس والصلاة والوجبات.',
      aiPriorityReason: chunk.isPeak
        ? `تتوافق مع ذروة تركيزك (${peakMeta.title})؛ مناسبة لمستوى صعوبة ${subj.nameAr}.`
        : `تقدم متوازن في ${subj.nameAr} (نسبة الإنجاز الحالية ${subj.progressPercent}%).`
    });
  });

  // Insert explicit recovery breaks (>= 10 min)
  let breakMinutes = 0;
  breaks.forEach((brk, idx) => {
    const dur = brk.end - brk.start;
    breakMinutes += dur;
    slots.push({
      id: `onb_slot_brk_${idx + 1}`,
      timeStart: formatHHMM(brk.start),
      timeEnd: formatHHMM(brk.end),
      subjectCode: 'BREAK',
      subjectNameAr: 'استراحة ذكية',
      topic: `استراحة تعافٍ وتنفس (${dur} دقيقة بعيداً عن الشاشات)`,
      slotType: 'break',
      priority: 'medium',
      isCompleted: false,
      notes: 'اشرب كوب ماء وحرّك جسمك لدقيقتين لتجديد التركيز قبل الجلسة التالية.',
      aiPriorityReason: 'حماية التركيز ومنع الإرهاق الذهني بفاصل راحة لا يقل عن 10 دقائق.'
    });
  });

  // Chronological sort
  slots.sort((a, b) => parseHHMM(a.timeStart) - parseHHMM(b.timeStart));

  const totalStudyMinutes = backlogMinutes + newStudyMinutes + revisionMinutes;
  const actualBacklogSharePercent =
    totalStudyMinutes > 0 ? Math.round((backlogMinutes / totalStudyMinutes) * 100) : 0;

  // Estimate demanded backlog effort vs actually scheduled so overflow is deferred safely
  const demandedBacklogMinutes = backlogSubjects.reduce(
    (sum, s) => sum + (s.backlogLevel === 'large' ? 60 : 35),
    0
  );
  const deferredBacklogMinutes = Math.max(0, demandedBacklogMinutes - backlogMinutes);

  const invariants = verifyScheduleInvariants(slots, blocked);

  // Build rationale points
  const rationalePointsAr: string[] = [
    `وُضعت المواد الجديدة والأكثر صعوبة في ${peakMeta.title} (${peakMeta.rangeLabel}) لتتطابق مع ذروة نشاطك الذهني.`
  ];

  const lessonsTodayCount = profile.fixedLessons.filter(
    (l) => l.daysOfWeek.length === 0 || l.daysOfWeek.includes(targetDayIndex)
  ).length;
  const protectedPieces: string[] = [
    `ساعات النوم المطابقة صحياً لعمر ${protectedSleep.studentAge} سنة (${protectedSleep.effectiveHours} ساعة: ${protectedSleep.effectiveSleepTime} – ${protectedSleep.effectiveWakeTime})`
  ];
  if (lessonsTodayCount > 0) protectedPieces.push(`${lessonsTodayCount} درس/التزام ثابت مع وقت المواصلات`);
  if (profile.prayersEnabled) protectedPieces.push('أوقات الصلاة');
  if (profile.meals.some((m) => m.enabled)) protectedPieces.push('مواعيد الوجبات');
  if (profile.exerciseBreak.enabled) protectedPieces.push('الراحة البدنية');

  rationalePointsAr.push(`تم حجز ومنع التداخل مع: ${protectedPieces.join('، ')}.`);

  if (protectedSleep.wasAutoProtected) {
    rationalePointsAr.push(
      `فعّل المحرك حماية النوم الإلزامية تلقائياً (الحد الأدنى لعمر ${protectedSleep.studentAge} سنة هو ${protectedSleep.recommendation.minHours} ساعات)، ورفض مدَّ المذاكرة إلى ساعات السهر.`
    );
  }

  if (backlogSubjects.length > 0 && totalStudyMinutes > 0) {
    rationalePointsAr.push(
      `تم تخصيص ${actualBacklogSharePercent}% من وقت المذاكرة (${backlogMinutes} دقيقة) لمعالجة التراكمات جنباً إلى جنب مع ${newStudyMinutes} دقيقة للدروس الجديدة.`
    );
  } else {
    rationalePointsAr.push(
      'لا توجد تراكمات حرجة مسجلة حالياً؛ فتم توجيه كامل وقت الدراسة للتقدم الجديد والمراجعة النشطة.'
    );
  }

  if (deferredBacklogMinutes > 0) {
    rationalePointsAr.push(
      `حمايةً لتركيزك ونومك تم تأجيل حوالي ${deferredBacklogMinutes} دقيقة من التراكمات للأيام الأخف بدلاً من تكديس الحصص فوق بعضها.`
    );
  }

  rationalePointsAr.push(
    `فحص عدم التكديس: ${invariants.overlapCount} تعارض · أقل فاصل راحة بين الحصص ${invariants.minBreakGapMinutes} دقيقة مع جلسات الاستدعاء النشط (Active Recall).`
  );

  const summaryTextAr =
    slots.length === 0
      ? 'الوقت المتاح اليوم ضيق جداً بسبب الالتزامات الثابتة والنوم المحمي. جرّب نقل حصة متأخرة لموعد أبكر.'
      : `بناءً على روتينك اليومي وعمرك (${protectedSleep.studentAge} سنة)، تم توليد ${slots.filter((s) => s.slotType !== 'break').length} جلسات دراسة وتدريب (${totalStudyMinutes} دقيقة) و${breaks.length} استراحة ذكية دون أي تعارض أو تكديس.`;

  const coachingPlan: SmartCoachingPlan = {
    headlineAr: buildCoachingHeadline(profile.reminders.coachingTone, profile.peakEnergy, actualBacklogSharePercent),
    summaryTextAr,
    rationalePointsAr,
    totalStudyMinutes,
    backlogMinutes,
    backlogSharePercent: actualBacklogSharePercent,
    deferredBacklogMinutes,
    newStudyMinutes,
    revisionMinutes,
    breakMinutes,
    freeWindowCount: freeWindows.length,
    totalFreeMinutes,
    studentAge: protectedSleep.studentAge,
    recommendedSleepRangeLabelAr: protectedSleep.recommendation.rangeLabelAr,
    rawSleepHours: protectedSleep.rawHours,
    sleepHours: protectedSleep.effectiveHours,
    sleepAutoProtected: protectedSleep.wasAutoProtected,
    effectiveSleepTime: protectedSleep.effectiveSleepTime,
    lateLessonSleepConflictAr,
    overlapCount: invariants.overlapCount,
    minBreakGapMinutes: invariants.minBreakGapMinutes,
    hasSleepWarning: protectedSleep.hasWarning,
    sleepWarningAr: protectedSleep.warningAr,
    peakEnergy: profile.peakEnergy,
    coachingTone: profile.reminders.coachingTone,
    targetDayIndex,
    generatedAt: new Date().toISOString(),
    blockedIntervals: blocked
  };

  const reminders = buildReminderSchedule(slots, profile.reminders);

  return { schedule: slots, coachingPlan, reminders };
}

// ==========================================
// Notification Helpers (Graceful Fallback)
// ==========================================

export function getBrowserNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (
    Notification.permission === 'granted' ||
    Notification.permission === 'denied' ||
    Notification.permission === 'default'
  ) {
    return Notification.permission;
  }
  return 'default';
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    const result = await Notification.requestPermission();
    return result === 'granted' || result === 'denied' ? result : 'default';
  } catch {
    return 'denied';
  }
}

export function dispatchSmartReminder(
  reminder: Pick<SmartReminderItem, 'titleAr' | 'bodyAr'>,
  options?: { browserNotificationsEnabled?: boolean }
): ReminderDispatchResult {
  const permission = getBrowserNotificationPermission();
  const canUseBrowser =
    Boolean(options?.browserNotificationsEnabled) &&
    permission === 'granted' &&
    typeof Notification !== 'undefined';

  if (canUseBrowser) {
    try {
      // eslint-disable-next-line no-new
      new Notification(reminder.titleAr, {
        body: reminder.bodyAr,
        lang: 'ar',
        dir: 'rtl'
      });
      return {
        deliveredVia: 'browser_notification',
        permission,
        titleAr: reminder.titleAr,
        bodyAr: reminder.bodyAr,
        shouldPlayAudio: true
      };
    } catch {
      // Fall back gracefully to in-app toast & sound
    }
  }

  return {
    deliveredVia: 'in_app_fallback',
    permission,
    titleAr: reminder.titleAr,
    bodyAr: reminder.bodyAr,
    shouldPlayAudio: true
  };
}

// ==========================================
// Local-First Persistence Helpers
// ==========================================

const memoryStore = new Map<string, string>();

function getStorage(custom?: StorageBackend): StorageBackend {
  if (custom) return custom;
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => memoryStore.get(k) ?? null,
    setItem: (k, v) => {
      memoryStore.set(k, v);
    }
  };
}

function notifyOnboardingUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ONBOARDING_UPDATED_EVENT));
  }
}

export function loadOnboardingCompletion(storage?: StorageBackend): OnboardingCompletionRecord | null {
  try {
    const raw = getStorage(storage).getItem(ONBOARDING_COMPLETED_KEY);
    if (!raw) return null;
    if (raw === 'true') {
      return {
        completed: true,
        skipped: false,
        completedAt: new Date().toISOString(),
        mode: 'wizard'
      };
    }
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const rec = parsed as Partial<OnboardingCompletionRecord>;
      if (rec.completed === true) {
        return {
          completed: true,
          skipped: Boolean(rec.skipped),
          completedAt: typeof rec.completedAt === 'string' ? rec.completedAt : new Date().toISOString(),
          mode: rec.mode === 'default_skip' ? 'default_skip' : 'wizard'
        };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function isOnboardingCompleted(storage?: StorageBackend): boolean {
  return Boolean(loadOnboardingCompletion(storage)?.completed);
}

export function loadOnboardingProfile(storage?: StorageBackend): OnboardingProfile {
  try {
    const raw = getStorage(storage).getItem(ONBOARDING_PROFILE_KEY);
    if (!raw) return createDefaultOnboardingProfile();
    const parsed = JSON.parse(raw) as Partial<OnboardingProfile>;
    if (!parsed || typeof parsed !== 'object') return createDefaultOnboardingProfile();
    const defaults = createDefaultOnboardingProfile();
    return {
      ...defaults,
      ...parsed,
      prayerBreaks: Array.isArray(parsed.prayerBreaks) && parsed.prayerBreaks.length > 0
        ? parsed.prayerBreaks
        : defaults.prayerBreaks,
      meals: Array.isArray(parsed.meals) && parsed.meals.length > 0
        ? parsed.meals
        : defaults.meals,
      exerciseBreak: parsed.exerciseBreak && typeof parsed.exerciseBreak === 'object'
        ? { ...defaults.exerciseBreak, ...parsed.exerciseBreak }
        : defaults.exerciseBreak,
      fixedLessons: Array.isArray(parsed.fixedLessons) ? parsed.fixedLessons : [],
      subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0
        ? parsed.subjects
        : defaults.subjects,
      reminders: parsed.reminders && typeof parsed.reminders === 'object'
        ? { ...defaults.reminders, ...parsed.reminders }
        : defaults.reminders
    };
  } catch {
    return createDefaultOnboardingProfile();
  }
}

export function loadSmartCoachingPlan(storage?: StorageBackend): SmartCoachingPlan | null {
  try {
    const raw = getStorage(storage).getItem(ONBOARDING_COACHING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SmartCoachingPlan;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.rationalePointsAr)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveOnboardingResult(
  profile: OnboardingProfile,
  coachingPlan: SmartCoachingPlan,
  storage?: StorageBackend
): void {
  const store = getStorage(storage);
  const completion: OnboardingCompletionRecord = {
    completed: true,
    skipped: false,
    completedAt: new Date().toISOString(),
    mode: 'wizard'
  };
  const profileWithTimestamp: OnboardingProfile = {
    ...profile,
    updatedAt: new Date().toISOString()
  };
  try {
    store.setItem(ONBOARDING_COMPLETED_KEY, JSON.stringify(completion));
    store.setItem(ONBOARDING_PROFILE_KEY, JSON.stringify(profileWithTimestamp));
    store.setItem(ONBOARDING_COACHING_KEY, JSON.stringify(coachingPlan));
  } catch {
    // ignore storage quota
  }
  notifyOnboardingUpdated();
}

export function skipOnboardingWithDefaults(storage?: StorageBackend): void {
  const store = getStorage(storage);
  const completion: OnboardingCompletionRecord = {
    completed: true,
    skipped: true,
    completedAt: new Date().toISOString(),
    mode: 'default_skip'
  };
  try {
    store.setItem(ONBOARDING_COMPLETED_KEY, JSON.stringify(completion));
  } catch {
    // ignore storage quota
  }
  notifyOnboardingUpdated();
}

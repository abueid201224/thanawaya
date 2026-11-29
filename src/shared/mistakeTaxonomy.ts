/**
 * Root-cause mistake taxonomy (shared by the renderer, the Express API and SQLite).
 *
 * This module is intentionally dependency-free so it can be imported from
 * `src/`, `server/` and `electron/` without pulling in browser or Node APIs.
 *
 * The four categories come from error-analysis research in mathematics
 * education: the remediation that works differs by cause, so the notebook
 * must record *why* the student failed, not only *that* they failed.
 */

export const MISTAKE_ERROR_TYPES = [
  'conceptual',
  'rule_selection',
  'algebra_calc',
  'misread'
] as const;

export type MistakeErrorType = (typeof MISTAKE_ERROR_TYPES)[number];

/** Values stored by app versions before the root-cause taxonomy existed. */
export type LegacyMistakeErrorType = 'rule' | 'algebra' | 'sign_unit' | 'unjustified_step';

export const LEGACY_ERROR_TYPE_MAP: Readonly<Record<LegacyMistakeErrorType, MistakeErrorType>> = {
  rule: 'rule_selection',
  algebra: 'algebra_calc',
  sign_unit: 'algebra_calc',
  unjustified_step: 'misread'
};

export const DEFAULT_MISTAKE_ERROR_TYPE: MistakeErrorType = 'conceptual';

export const MISTAKE_ERROR_LABELS: Record<MistakeErrorType, string> = {
  conceptual: 'خطأ مفاهيمي',
  rule_selection: 'خطأ في اختيار القانون',
  algebra_calc: 'خطأ جبري أو حسابي',
  misread: 'تسرّع في قراءة المعطيات'
};

export function isMistakeErrorType(value: unknown): value is MistakeErrorType {
  return typeof value === 'string' && (MISTAKE_ERROR_TYPES as readonly string[]).includes(value);
}

/**
 * Accepts a current or legacy value and returns the current taxonomy value.
 * Returns `null` for anything else so callers can reject it explicitly.
 */
export function normalizeMistakeErrorType(value: unknown): MistakeErrorType | null {
  if (isMistakeErrorType(value)) return value;
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_ERROR_TYPE_MAP, value)) {
    return LEGACY_ERROR_TYPE_MAP[value as LegacyMistakeErrorType];
  }
  return null;
}

export type RemediationMode =
  | 'concept_then_retry'
  | 'rule_matching_drill'
  | 'step_audit'
  | 'careful_reading';

export interface RemediationPlan {
  errorType: MistakeErrorType;
  mode: RemediationMode;
  /**
   * Index into the student's spaced-repetition interval tuple used for the first
   * review. Conceptual and rule-selection errors come back sooner than slips.
   */
  firstIntervalIndex: 0 | 1;
  /** When true the UI must show the explanation before the question is retried. */
  requiresExplanationFirst: boolean;
  /** When true the mistake is also fed into mixed (interleaved) practice sessions. */
  feedsInterleavedPractice: boolean;
  /** Relative weight when the interleaving engine picks which due mistakes to include. */
  interleavingWeight: number;
  titleAr: string;
  stepsAr: string[];
}

const REMEDIATION: Record<MistakeErrorType, RemediationPlan> = {
  conceptual: {
    errorType: 'conceptual',
    mode: 'concept_then_retry',
    firstIntervalIndex: 0,
    requiresExplanationFirst: true,
    feedsInterleavedPractice: false,
    interleavingWeight: 1.3,
    titleAr: 'علاج الخطأ المفاهيمي',
    stepsAr: [
      'افتح الشرح التفاعلي للمفهوم قبل إعادة المسألة.',
      'أعد صياغة القاعدة بكلماتك ثم اذكر متى تنطبق.',
      'أعد حل المسألة دون تلميحات، ثم حل مسألة مشابهة.'
    ]
  },
  rule_selection: {
    errorType: 'rule_selection',
    mode: 'rule_matching_drill',
    firstIntervalIndex: 0,
    requiresExplanationFirst: false,
    feedsInterleavedPractice: true,
    interleavingWeight: 1.5,
    titleAr: 'علاج الخطأ في اختيار القانون',
    stepsAr: [
      'اكتب المعطيات والمطلوب قبل اختيار أي قانون.',
      'قارن بين القانونين المحتملين وحدد شرط تطبيق كل منهما.',
      'تدرّب على مسائل متداخلة من فروع مختلفة لتتعوّد اختيار القانون المناسب.'
    ]
  },
  algebra_calc: {
    errorType: 'algebra_calc',
    mode: 'step_audit',
    firstIntervalIndex: 1,
    requiresExplanationFirst: false,
    feedsInterleavedPractice: false,
    interleavingWeight: 1,
    titleAr: 'علاج الخطأ الجبري أو الحسابي',
    stepsAr: [
      'أعد الحل سطراً بسطر وراجع كل خطوة مع نموذج الإجابة.',
      'تحقق من الإشارات والوحدات بالتعويض العكسي.',
      'حدّد السطر الذي ظهر فيه الخطأ ودوّنه في ملاحظتك.'
    ]
  },
  misread: {
    errorType: 'misread',
    mode: 'careful_reading',
    firstIntervalIndex: 1,
    requiresExplanationFirst: false,
    feedsInterleavedPractice: false,
    interleavingWeight: 1,
    titleAr: 'علاج التسرّع في قراءة المعطيات',
    stepsAr: [
      'اقرأ السؤال مرتين وضع خطاً تحت المطلوب والمعطيات.',
      'اكتب الشروط والوحدات قبل بدء الحل.',
      'خصّص ثلاثين ثانية للقراءة قبل النظر إلى الاختيارات.'
    ]
  }
};

export function getRemediationPlan(errorType: MistakeErrorType): RemediationPlan {
  return REMEDIATION[errorType];
}

/**
 * First review interval for a newly captured (or tightened) mistake, taken from
 * the student's own interval tuple so custom schedules keep working.
 */
export function initialIntervalFor<T extends number>(errorType: MistakeErrorType, intervals: readonly T[]): T {
  const plan = REMEDIATION[errorType];
  const idx = Math.min(plan.firstIntervalIndex, Math.max(intervals.length - 1, 0));
  return (intervals[idx] ?? intervals[0]) as T;
}

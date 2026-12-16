import type {
  MistakeEntry,
  MistakeErrorType,
  PracticeQuestion,
  SpacedReviewIntervalDays
} from '../types';
import {
  findConceptCardById,
  matchConceptCardForMistake,
  type ConceptEntry
} from '../data/conceptBookletBank';

export interface ErrorTaxonomyDefinition {
  id: MistakeErrorType;
  labelAr: string;
  shortLabelAr: string;
  priorityRank: 1 | 2 | 3 | 4;
  priorityBadgeAr: string;
  spacedRuleAr: string;
  diagnosticSummaryAr: string;
  remediationActionAr: string;
  lightBadgeClass: string;
  lightPanelClass: string;
  darkBadgeClass: string;
  autoLinkBooklet: boolean;
}

export const ERROR_TAXONOMY_DEFINITIONS: Record<MistakeErrorType, ErrorTaxonomyDefinition> = {
  CONCEPTUAL: {
    id: 'CONCEPTUAL',
    labelAr: '1. خطأ مفاهيمي (عدم فهم القانون أو شرط التطبيق)',
    shortLabelAr: 'خطأ مفاهيمي',
    priorityRank: 1,
    priorityBadgeAr: 'أولوية قصوى · 24 ساعة',
    spacedRuleAr: 'يُجدول تلقائياً للمراجعة المتباعدة خلال 24 ساعة ويرتبط ببطاقة القانون في كتيب المفاهيم.',
    diagnosticSummaryAr:
      'عدم استيعاب النظرية أو إغفال شرط أساسي للتطبيق (مثل مجال الدالة أو شرط الاتزان).',
    remediationActionAr:
      'افتح بطاقة القانون في كتيب المفاهيم، راجع الشرط الذهبي، ثم أعد حل السؤال بعد 24 ساعة.',
    lightBadgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    lightPanelClass: 'bg-rose-50/70 border-rose-300 text-rose-950',
    darkBadgeClass: 'bg-rose-950 text-rose-100 border-rose-400/70',
    autoLinkBooklet: true
  },
  FORMULA_SELECTION: {
    id: 'FORMULA_SELECTION',
    labelAr: '2. خطأ اختيار القانون أو القاعدة المناسبة',
    shortLabelAr: 'اختيار القانون',
    priorityRank: 2,
    priorityBadgeAr: 'أولوية مرتفعة · ربط بالكتيب',
    spacedRuleAr: 'أولوية مرتفعة في المراجعة المتباعدة (24 ساعة) والاختبارات الذكية مع مقارنة الصيغ.',
    diagnosticSummaryAr:
      'الخلط بين قانونين متشابهين أو اختيار صيغة لا تناسب متغيرات المسألة المعطاة.',
    remediationActionAr:
      'قارن صيغة القانون الصحيحة في بطاقة المفاهيم وحدد المؤشر اللفظي الذي يفرض استخدامها.',
    lightBadgeClass: 'bg-amber-50 text-amber-950 border-amber-300',
    lightPanelClass: 'bg-amber-50/70 border-amber-300 text-amber-950',
    darkBadgeClass: 'bg-amber-950 text-amber-100 border-amber-400/70',
    autoLinkBooklet: true
  },
  ALGEBRAIC_CALC: {
    id: 'ALGEBRAIC_CALC',
    labelAr: '3. خطأ تبسيط جبري أو حسابي',
    shortLabelAr: 'تبسيط وحساب',
    priorityRank: 3,
    priorityBadgeAr: 'أولوية متوسطة · دورة 3 أيام',
    spacedRuleAr: 'يُجدول ضمن دورة تثبيت المهارة كل 3 أيام لضمان دقة التبسيط والإشارات.',
    diagnosticSummaryAr:
      'اختيار القانون سليم، لكن حدث خطأ في فك الأقواس أو توحيد المقامات أو الإشارات أو التعويض.',
    remediationActionAr:
      'أعد كتابة خطوة التبسيط بسطر منفصل وراجع إشارة كل حد قبل اختيار الناتج النهائي خلال دورة الـ 3 أيام.',
    lightBadgeClass: 'bg-blue-50 text-blue-900 border-blue-300',
    lightPanelClass: 'bg-blue-50/70 border-blue-300 text-blue-950',
    darkBadgeClass: 'bg-blue-950 text-blue-100 border-blue-400/70',
    autoLinkBooklet: false
  },
  MISREAD_GIVENS: {
    id: 'MISREAD_GIVENS',
    labelAr: '4. خطأ قراءة المعطيات أو الوحدات والإشارات',
    shortLabelAr: 'قراءة المعطيات',
    priorityRank: 4,
    priorityBadgeAr: 'أولوية تنبيهية · دورة 3 أيام',
    spacedRuleAr: 'يُجدول للمراجعة ضمن دورة كل 3 أيام مع تنبيه مرئي للتحقق من الوحدات والمطلوب.',
    diagnosticSummaryAr:
      'التسرع في قراءة المطلوب (مثل القطر بدل نصف القطر، أو الثقل كجم بدل النيوتن).',
    remediationActionAr:
      'ضع خطاً تحت الوحدات والمطلوب (أكبر/أصغر، عكس/مع، بوحدة...) قبل بدء أي حساب.',
    lightBadgeClass: 'bg-purple-50 text-purple-900 border-purple-300',
    lightPanelClass: 'bg-purple-50/70 border-purple-300 text-purple-950',
    darkBadgeClass: 'bg-purple-950 text-purple-100 border-purple-400/70',
    autoLinkBooklet: false
  }
};

export const ORDERED_ERROR_TAXONOMY: ErrorTaxonomyDefinition[] = [
  ERROR_TAXONOMY_DEFINITIONS.CONCEPTUAL,
  ERROR_TAXONOMY_DEFINITIONS.FORMULA_SELECTION,
  ERROR_TAXONOMY_DEFINITIONS.ALGEBRAIC_CALC,
  ERROR_TAXONOMY_DEFINITIONS.MISREAD_GIVENS
];

/**
 * Infers the most likely root cause category when an error is captured automatically
 * from tests/quizzes, while allowing the student to override manually.
 */
export function inferMistakeErrorType(input: {
  question?: Pick<PracticeQuestion, 'questionText' | 'explanation' | 'targetedLearningOutcome'>;
  selectedKey?: string;
}): MistakeErrorType {
  const combined = `${input.question?.questionText || ''} ${input.question?.targetedLearningOutcome || ''} ${input.question?.explanation || ''}`;

  if (/شرط|مجال|قابلية|حرجة|نظرية|تعريف|لا يمكن|اتزان عام|وشك/.test(combined)) {
    return 'CONCEPTUAL';
  }
  if (
    /وحدة|ث\.كجم|ث\.جم|نيوتن|م\/ث\^?2?|تحويل الوحدات/.test(combined) ||
    /(?:^|[\s(])(سم|متر|كم|ثانية|دقيقة|ساعة)(?=$|[\s.,،)])/.test(combined)
  ) {
    return 'MISREAD_GIVENS';
  }
  if (/قانون|صيغة|قاعدة|متطابقة|مشتقة|تكامل|عزم/.test(combined)) {
    return 'FORMULA_SELECTION';
  }
  if (!input.selectedKey || input.selectedKey === 'غير مجاب' || input.selectedKey === 'لم يُجب') {
    return 'CONCEPTUAL';
  }
  return 'ALGEBRAIC_CALC';
}

export function resolveLinkedConceptForMistake(entry: {
  linkedConceptId?: string;
  subjectCode: string;
  questionText?: string;
  targetedLearningOutcome?: string;
  explanation?: string;
}): ConceptEntry | undefined {
  if (entry.linkedConceptId) {
    const direct = findConceptCardById(entry.linkedConceptId);
    if (direct) return direct;
  }
  return matchConceptCardForMistake({
    subjectCode: entry.subjectCode,
    questionText: entry.questionText,
    targetedLearningOutcome: entry.targetedLearningOutcome,
    explanation: entry.explanation
  });
}

export function sortMistakesByDiagnosticPriority(
  mistakes: MistakeEntry[],
  now: Date = new Date()
): MistakeEntry[] {
  const nowMs = now.getTime();
  return [...mistakes].sort((a, b) => {
    if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;

    const aDue = new Date(a.nextReviewAt).getTime() <= nowMs;
    const bDue = new Date(b.nextReviewAt).getTime() <= nowMs;
    if (aDue !== bDue) return aDue ? -1 : 1;

    const rankA = ERROR_TAXONOMY_DEFINITIONS[a.errorType]?.priorityRank ?? 4;
    const rankB = ERROR_TAXONOMY_DEFINITIONS[b.errorType]?.priorityRank ?? 4;
    if (rankA !== rankB) return rankA - rankB;

    return new Date(a.nextReviewAt).getTime() - new Date(b.nextReviewAt).getTime();
  });
}

export interface ErrorTaxonomyBreakdownItem {
  definition: ErrorTaxonomyDefinition;
  totalCount: number;
  unresolvedCount: number;
  dueCount: number;
  sharePercent: number;
}

export interface MistakeDiagnosticOverview {
  totalUnresolved: number;
  totalDue: number;
  dominantCategory: ErrorTaxonomyDefinition | null;
  linkedConceptsCount: number;
  breakdown: ErrorTaxonomyBreakdownItem[];
}

export function analyzeMistakeTaxonomyOverview(
  mistakes: MistakeEntry[],
  now: Date = new Date()
): MistakeDiagnosticOverview {
  const nowMs = now.getTime();
  const unresolved = mistakes.filter((m) => !m.resolved);
  const due = unresolved.filter((m) => new Date(m.nextReviewAt).getTime() <= nowMs);

  const breakdown: ErrorTaxonomyBreakdownItem[] = ORDERED_ERROR_TAXONOMY.map((def) => {
    const matching = mistakes.filter((m) => m.errorType === def.id);
    const matchingUnresolved = matching.filter((m) => !m.resolved);
    const matchingDue = matchingUnresolved.filter(
      (m) => new Date(m.nextReviewAt).getTime() <= nowMs
    );

    return {
      definition: def,
      totalCount: matching.length,
      unresolvedCount: matchingUnresolved.length,
      dueCount: matchingDue.length,
      sharePercent:
        unresolved.length > 0
          ? Math.round((matchingUnresolved.length / unresolved.length) * 100)
          : 0
    };
  });

  const dominantItem = [...breakdown]
    .filter((b) => b.unresolvedCount > 0)
    .sort((a, b) => {
      if (b.unresolvedCount !== a.unresolvedCount) {
        return b.unresolvedCount - a.unresolvedCount;
      }
      return a.definition.priorityRank - b.definition.priorityRank;
    })[0];

  const linkedConceptIds = new Set<string>();
  for (const m of unresolved) {
    const resolvedConcept = resolveLinkedConceptForMistake(m);
    if (resolvedConcept) linkedConceptIds.add(resolvedConcept.id);
  }

  return {
    totalUnresolved: unresolved.length,
    totalDue: due.length,
    dominantCategory: dominantItem?.definition ?? null,
    linkedConceptsCount: linkedConceptIds.size,
    breakdown
  };
}

/**
 * Returns the recommended spaced repetition interval for an error category:
 * - Conceptual & Formula Selection: 1 day (24h immediate consolidation + Concept Booklet link)
 * - Algebraic Calculation & Misread Givens: 3 days (3-day spaced reinforcement cycle)
 */
export function getRecommendedSpacedDaysForErrorType(
  errorType: MistakeErrorType
): SpacedReviewIntervalDays {
  if (errorType === 'ALGEBRAIC_CALC' || errorType === 'MISREAD_GIVENS') {
    return 3;
  }
  return 1;
}

/**
 * Detects whether a recorded mistake indicates time pressure / time shortage
 * (e.g., timeout during speed drill or exam, unanswered due to speed, or explicit student note).
 */
export function isTimeShortageMistake(
  entry: Pick<MistakeEntry, 'selectedKey' | 'studentNote' | 'errorType'>
): boolean {
  const combined = `${entry.selectedKey || ''} ${entry.studentNote || ''}`;
  return /الوقت|انتهاء الوقت|ضيق الوقت|نقص الوقت|تأخر|تسرع|سرعة|لم يُجب|غير مجاب|timeout/i.test(
    combined
  );
}


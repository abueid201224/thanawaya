import type {
  CurriculumUnit,
  MistakeEntry,
  MistakeErrorType,
  MonthlyExam,
  PracticeQuestion,
  StudyAttempt
} from '../types';
import { isQuestionApprovedForStudents } from './contentGate';
import { MISTAKE_ERROR_LABELS } from './studyPersistenceService';

export interface SubjectDescriptor {
  code: string;
  nameAr: string;
}

export const ALL_MATH_COPILOT_SUBJECTS: SubjectDescriptor[] = [
  { code: 'CALCULUS', nameAr: 'التفاضل والتكامل' },
  { code: 'STATICS', nameAr: 'الاستاتيكا' },
  { code: 'DYNAMICS', nameAr: 'الديناميكا' },
  { code: 'ALGEBRA', nameAr: 'الجبر' },
  { code: 'SOLID_GEO', nameAr: 'الهندسة الفراغية' },
  { code: 'PHYSICS', nameAr: 'الفيزياء' },
  { code: 'CHEMISTRY', nameAr: 'الكيمياء' },
  { code: 'ARABIC', nameAr: 'اللغة العربية' },
  { code: 'ENGLISH', nameAr: 'اللغة الإنجليزية' }
];

export type SmartExamScope = 'mistakes_plus_reinforcement' | 'mistakes_only';

export type SmartQuestionSelectionReason =
  | 'due_conceptual_mistake'
  | 'unresolved_mistake'
  | 'due_review'
  | 'past_mistake_attempt'
  | 'weak_subject_reinforcement'
  | 'resolved_verification'
  | 'cross_subject_practice';

export interface ApprovedPoolItem {
  question: PracticeQuestion;
  sourceId: string;
  sourceTitle: string;
  sourceType: 'unit' | 'exam';
  subjectCode: string;
  subjectNameAr: string;
}

export interface SmartExamQuestionItem extends ApprovedPoolItem {
  selectionReason: SmartQuestionSelectionReason;
  selectionReasonAr: string;
  priorityScore: number;
  linkedMistakeId?: string;
  linkedErrorType?: MistakeErrorType;
  wrongAttemptCount: number;
}

export interface SubjectMistakeStat {
  subjectCode: string;
  subjectNameAr: string;
  totalMistakes: number;
  unresolvedMistakes: number;
  dueMistakes: number;
  wrongAttempts: number;
  availableReviewedQuestions: number;
}

export interface ErrorTypeStat {
  errorType: MistakeErrorType;
  label: string;
  count: number;
  unresolvedCount: number;
}

export interface SmartMistakeProfile {
  totalMistakes: number;
  unresolvedMistakes: number;
  dueMistakes: number;
  wrongAttemptsCount: number;
  totalReviewedQuestions: number;
  bySubject: SubjectMistakeStat[];
  byErrorType: ErrorTypeStat[];
}

export interface GenerateSmartExamInput {
  units: CurriculumUnit[];
  exams: MonthlyExam[];
  mistakes: MistakeEntry[];
  attempts: StudyAttempt[];
  selectedSubjects?: string[];
  selectedErrorTypes?: MistakeErrorType[];
  scope?: SmartExamScope;
  includeResolvedMistakes?: boolean;
  maxQuestions?: number;
  durationMinutes?: number;
  now?: Date;
}

export interface GeneratedSmartExam {
  id: string;
  title: string;
  scope: SmartExamScope;
  createdAt: string;
  durationMinutes: number;
  questions: SmartExamQuestionItem[];
  subjectCodesIncluded: string[];
  directMistakeQuestionsCount: number;
  reinforcementQuestionsCount: number;
  unmatchedMistakesCount: number;
}

export interface SmartExamResultBreakdown {
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  bySubject: Array<{
    subjectCode: string;
    subjectNameAr: string;
    correct: number;
    total: number;
    percentage: number;
  }>;
  byErrorType: Array<{
    errorType: MistakeErrorType;
    label: string;
    correct: number;
    total: number;
  }>;
}

const SELECTION_REASON_LABELS: Record<SmartQuestionSelectionReason, string> = {
  due_conceptual_mistake: 'خطأ مفاهيمي مستحق للمراجعة',
  unresolved_mistake: 'خطأ سابق غير متقن',
  due_review: 'مستحق للمراجعة المتباعدة',
  past_mistake_attempt: 'أخطأت فيه في محاولة سابقة',
  weak_subject_reinforcement: 'تعزيز لفرع تكثر فيه أخطاؤك',
  resolved_verification: 'تحقق من ثبات إتقان خطأ سابق',
  cross_subject_practice: 'تدريب مراجَع من البنك الشامل'
};

const ERROR_TYPE_PRIORITY_WEIGHT: Record<MistakeErrorType, number> = {
  CONCEPTUAL: 35,
  FORMULA_SELECTION: 25,
  ALGEBRAIC_CALC: 18,
  MISREAD_GIVENS: 12
};

export function getSubjectNameAr(subjectCode: string, fallback?: string): string {
  const found = ALL_MATH_COPILOT_SUBJECTS.find((s) => s.code === subjectCode);
  if (found) return found.nameAr;
  return fallback || subjectCode;
}

function inferExamQuestionSubject(
  exam: MonthlyExam,
  question: PracticeQuestion
): SubjectDescriptor {
  const reviewer = question.reviewedBy || '';
  const outcome = question.targetedLearningOutcome || '';
  const text = question.questionText || '';

  if (reviewer.includes('الاستاتيكا') || /احتكاك|اتزان|عزم|ثقل/.test(outcome)) {
    return { code: 'STATICS', nameAr: getSubjectNameAr('STATICS') };
  }
  if (reviewer.includes('الديناميكا') || /عجلة|نيوتن|قدرة|كمية الحركة/.test(outcome)) {
    return { code: 'DYNAMICS', nameAr: getSubjectNameAr('DYNAMICS') };
  }
  if (reviewer.includes('الهندسة الفراغية') || /مستوى|فراغ|متجه/.test(outcome)) {
    return { code: 'SOLID_GEO', nameAr: getSubjectNameAr('SOLID_GEO') };
  }
  if (reviewer.includes('الجبر') || /ذات الحدين|أوميجا|محددات|مصفوفات/.test(outcome)) {
    return { code: 'ALGEBRA', nameAr: getSubjectNameAr('ALGEBRA') };
  }
  if (reviewer.includes('الفيزياء') || /مقاومة|تيار|كيرشوف|مغناطيسي/.test(outcome + text)) {
    return { code: 'PHYSICS', nameAr: getSubjectNameAr('PHYSICS') };
  }
  if (reviewer.includes('الكيمياء') || /ألكين|ألكان|معايرة|فاراداي|pH|pOH|انتقالي/.test(outcome + text)) {
    return { code: 'CHEMISTRY', nameAr: getSubjectNameAr('CHEMISTRY') };
  }
  if (reviewer.includes('اللغة العربية') || /نحو|بلاغة|أدب|ممنوع من الصرف|جواب الشرط|مشتق/.test(outcome + text)) {
    return { code: 'ARABIC', nameAr: getSubjectNameAr('ARABIC') };
  }
  if (reviewer.includes('اللغة الإنجليزية') || /grammar|inversion|modal|deduction|passive|causative|essay/i.test(outcome + text)) {
    return { code: 'ENGLISH', nameAr: getSubjectNameAr('ENGLISH') };
  }
  return {
    code: exam.subjectCode,
    nameAr: getSubjectNameAr(exam.subjectCode, exam.subjectNameAr)
  };
}

/**
 * Collects all student-approved questions (`reviewStatus === 'reviewed'`) across
 * both curriculum units and monthly exams, deduplicated by question id.
 */
export function collectApprovedQuestionPool(
  units: CurriculumUnit[],
  exams: MonthlyExam[]
): ApprovedPoolItem[] {
  const byId = new Map<string, ApprovedPoolItem>();

  for (const unit of units) {
    for (const q of unit.practiceQuestions) {
      if (!isQuestionApprovedForStudents(q)) continue;
      if (!byId.has(q.id)) {
        byId.set(q.id, {
          question: q,
          sourceId: unit.id,
          sourceTitle: unit.title,
          sourceType: 'unit',
          subjectCode: unit.subjectCode,
          subjectNameAr: getSubjectNameAr(unit.subjectCode, unit.subjectNameAr)
        });
      }
    }
  }

  for (const exam of exams) {
    for (const q of exam.questions) {
      if (!isQuestionApprovedForStudents(q)) continue;
      if (!byId.has(q.id)) {
        const subject = inferExamQuestionSubject(exam, q);
        byId.set(q.id, {
          question: q,
          sourceId: exam.id,
          sourceTitle: exam.title,
          sourceType: 'exam',
          subjectCode: subject.code,
          subjectNameAr: subject.nameAr
        });
      }
    }
  }

  return Array.from(byId.values());
}

/**
 * Builds an honest, data-driven diagnostic profile across ALL subjects
 * using actual MistakeEntry and StudyAttempt records plus reviewed pool counts.
 */
export function analyzeMistakeProfile(input: {
  mistakes: MistakeEntry[];
  attempts: StudyAttempt[];
  pool: ApprovedPoolItem[];
  now?: Date;
}): SmartMistakeProfile {
  const nowMs = (input.now || new Date()).getTime();
  const knownSubjects = new Map<string, SubjectDescriptor>();
  for (const subj of ALL_MATH_COPILOT_SUBJECTS) {
    knownSubjects.set(subj.code, subj);
  }
  for (const item of input.pool) {
    if (!knownSubjects.has(item.subjectCode)) {
      knownSubjects.set(item.subjectCode, { code: item.subjectCode, nameAr: item.subjectNameAr });
    }
  }
  for (const m of input.mistakes) {
    if (!knownSubjects.has(m.subjectCode)) {
      knownSubjects.set(m.subjectCode, {
        code: m.subjectCode,
        nameAr: getSubjectNameAr(m.subjectCode, m.subjectNameAr)
      });
    }
  }
  for (const a of input.attempts) {
    if (!knownSubjects.has(a.subjectCode)) {
      knownSubjects.set(a.subjectCode, {
        code: a.subjectCode,
        nameAr: getSubjectNameAr(a.subjectCode)
      });
    }
  }

  const bySubject: SubjectMistakeStat[] = Array.from(knownSubjects.values()).map((subj) => {
    const subjMistakes = input.mistakes.filter((m) => m.subjectCode === subj.code);
    const unresolved = subjMistakes.filter((m) => !m.resolved);
    const due = unresolved.filter((m) => new Date(m.nextReviewAt).getTime() <= nowMs);
    const wrongAttempts = input.attempts.filter(
      (a) => a.subjectCode === subj.code && !a.isCorrect
    ).length;
    const availableReviewedQuestions = input.pool.filter(
      (p) => p.subjectCode === subj.code
    ).length;

    return {
      subjectCode: subj.code,
      subjectNameAr: subj.nameAr,
      totalMistakes: subjMistakes.length,
      unresolvedMistakes: unresolved.length,
      dueMistakes: due.length,
      wrongAttempts,
      availableReviewedQuestions
    };
  });

  const errorTypes: MistakeErrorType[] = [
    'CONCEPTUAL',
    'FORMULA_SELECTION',
    'ALGEBRAIC_CALC',
    'MISREAD_GIVENS'
  ];

  const byErrorType: ErrorTypeStat[] = errorTypes.map((errorType) => {
    const matching = input.mistakes.filter((m) => m.errorType === errorType);
    return {
      errorType,
      label: MISTAKE_ERROR_LABELS[errorType],
      count: matching.length,
      unresolvedCount: matching.filter((m) => !m.resolved).length
    };
  });

  const unresolvedTotal = input.mistakes.filter((m) => !m.resolved);
  const dueTotal = unresolvedTotal.filter((m) => new Date(m.nextReviewAt).getTime() <= nowMs);

  return {
    totalMistakes: input.mistakes.length,
    unresolvedMistakes: unresolvedTotal.length,
    dueMistakes: dueTotal.length,
    wrongAttemptsCount: input.attempts.filter((a) => !a.isCorrect).length,
    totalReviewedQuestions: input.pool.length,
    bySubject,
    byErrorType
  };
}

/**
 * Generates a prioritized smart mock exam across selected subjects (default: ALL subjects)
 * strictly enforcing the Student Content Gate (`reviewStatus === 'reviewed'`).
 */
export function generateSmartMistakeExam(input: GenerateSmartExamInput): GeneratedSmartExam {
  const now = input.now || new Date();
  const nowMs = now.getTime();
  const scope: SmartExamScope = input.scope || 'mistakes_plus_reinforcement';
  const includeResolved = input.includeResolvedMistakes ?? true;
  const maxQuestions = Math.max(1, Math.min(30, Math.floor(input.maxQuestions ?? 8)));

  const pool = collectApprovedQuestionPool(input.units, input.exams);
  const poolQuestionIds = new Set(pool.map((p) => p.question.id));

  const useAllSubjects =
    !input.selectedSubjects ||
    input.selectedSubjects.length === 0 ||
    input.selectedSubjects.includes('ALL');
  const subjectSet = new Set(input.selectedSubjects || []);

  const useAllErrorTypes =
    !input.selectedErrorTypes || input.selectedErrorTypes.length === 0;
  const errorTypeSet = new Set(input.selectedErrorTypes || []);

  // Index mistakes & wrong attempts
  const mistakeByQuestionId = new Map<string, MistakeEntry>();
  const subjectErrorCounts = new Map<string, number>();
  const weakOutcomes: string[] = [];

  for (const m of input.mistakes) {
    const existing = mistakeByQuestionId.get(m.questionId);
    if (
      !existing ||
      (!m.resolved && existing.resolved) ||
      new Date(m.updatedAt).getTime() > new Date(existing.updatedAt).getTime()
    ) {
      mistakeByQuestionId.set(m.questionId, m);
    }

    if (useAllSubjects || subjectSet.has(m.subjectCode)) {
      const weight = m.resolved ? 1 : 2;
      subjectErrorCounts.set(m.subjectCode, (subjectErrorCounts.get(m.subjectCode) || 0) + weight);
      const poolMatch = pool.find((p) => p.question.id === m.questionId);
      if (poolMatch?.question.targetedLearningOutcome) {
        weakOutcomes.push(poolMatch.question.targetedLearningOutcome);
      }
    }
  }

  const wrongAttemptsByQuestionId = new Map<string, number>();
  for (const att of input.attempts) {
    if (!att.isCorrect) {
      wrongAttemptsByQuestionId.set(
        att.questionId,
        (wrongAttemptsByQuestionId.get(att.questionId) || 0) + 1
      );
      if (useAllSubjects || subjectSet.has(att.subjectCode)) {
        subjectErrorCounts.set(
          att.subjectCode,
          (subjectErrorCounts.get(att.subjectCode) || 0) + 1
        );
      }
    }
  }

  const unmatchedMistakesCount = input.mistakes.filter(
    (m) =>
      (useAllSubjects || subjectSet.has(m.subjectCode)) &&
      (useAllErrorTypes || errorTypeSet.has(m.errorType)) &&
      !poolQuestionIds.has(m.questionId)
  ).length;

  const difficultyWeight: Record<'A' | 'B' | 'C', number> = { C: 6, B: 4, A: 2 };
  const candidates: SmartExamQuestionItem[] = [];

  for (const item of pool) {
    if (!useAllSubjects && !subjectSet.has(item.subjectCode)) {
      continue;
    }

    const mistake = mistakeByQuestionId.get(item.question.id);
    const wrongCount = wrongAttemptsByQuestionId.get(item.question.id) || 0;
    const isMistakeErrorMatch =
      mistake !== undefined && (useAllErrorTypes || errorTypeSet.has(mistake.errorType));

    if (mistake && mistake.resolved && !includeResolved && scope === 'mistakes_only') {
      continue;
    }

    const hasDirectMistakeSignal =
      (mistake !== undefined && isMistakeErrorMatch && (!mistake.resolved || includeResolved)) ||
      (useAllErrorTypes && wrongCount > 0);

    if (scope === 'mistakes_only' && !hasDirectMistakeSignal) {
      continue;
    }

    let priorityScore = difficultyWeight[item.question.difficulty] || 0;
    let selectionReason: SmartQuestionSelectionReason = 'cross_subject_practice';

    if (mistake && isMistakeErrorMatch) {
      const isDue = !mistake.resolved && new Date(mistake.nextReviewAt).getTime() <= nowMs;
      if (!mistake.resolved) {
        priorityScore += 100;
        priorityScore += ERROR_TYPE_PRIORITY_WEIGHT[mistake.errorType] || 15;
        if (isDue) priorityScore += 45;
        if (isDue && mistake.errorType === 'CONCEPTUAL') {
          selectionReason = 'due_conceptual_mistake';
        } else if (isDue) {
          selectionReason = 'due_review';
        } else {
          selectionReason = 'unresolved_mistake';
        }
      } else if (includeResolved) {
        priorityScore += 30;
        selectionReason = 'resolved_verification';
      }
    }

    if (wrongCount > 0) {
      priorityScore += Math.min(wrongCount, 3) * 20;
      if (selectionReason === 'cross_subject_practice') {
        selectionReason = 'past_mistake_attempt';
      }
    }

    const subjErr = subjectErrorCounts.get(item.subjectCode) || 0;
    if (subjErr > 0 && !hasDirectMistakeSignal) {
      priorityScore += Math.min(subjErr, 5) * 15;
      selectionReason = 'weak_subject_reinforcement';
    }

    if (
      weakOutcomes.includes(item.question.targetedLearningOutcome) &&
      !hasDirectMistakeSignal
    ) {
      priorityScore += 12;
      selectionReason = 'weak_subject_reinforcement';
    }

    candidates.push({
      ...item,
      selectionReason,
      selectionReasonAr: SELECTION_REASON_LABELS[selectionReason],
      priorityScore,
      linkedMistakeId: mistake?.id,
      linkedErrorType: mistake?.errorType,
      wrongAttemptCount: wrongCount
    });
  }

  candidates.sort((a, b) => b.priorityScore - a.priorityScore);
  const selectedQuestions = candidates.slice(0, maxQuestions);

  const directMistakeQuestionsCount = selectedQuestions.filter(
    (q) =>
      q.selectionReason === 'due_conceptual_mistake' ||
      q.selectionReason === 'unresolved_mistake' ||
      q.selectionReason === 'due_review' ||
      q.selectionReason === 'past_mistake_attempt' ||
      q.selectionReason === 'resolved_verification'
  ).length;

  const reinforcementQuestionsCount = selectedQuestions.length - directMistakeQuestionsCount;
  const subjectCodesIncluded = Array.from(new Set(selectedQuestions.map((q) => q.subjectCode)));

  const durationMinutes =
    input.durationMinutes !== undefined
      ? Math.max(0, input.durationMinutes)
      : Math.max(5, selectedQuestions.length * 3);

  return {
    id: `smart_exam_${now.getTime()}`,
    title:
      scope === 'mistakes_only'
        ? 'اختبار استهداف الأخطاء السابقة'
        : 'اختبار تجريبي ذكي شامل للأخطاء والنقاط الضعيفة',
    scope,
    createdAt: now.toISOString(),
    durationMinutes,
    questions: selectedQuestions,
    subjectCodesIncluded,
    directMistakeQuestionsCount,
    reinforcementQuestionsCount,
    unmatchedMistakesCount
  };
}

export function summarizeSmartExamResult(
  questions: SmartExamQuestionItem[],
  answers: Record<string, string>
): SmartExamResultBreakdown {
  const totalQuestions = questions.length;
  let correctCount = 0;

  const subjMap = new Map<
    string,
    { subjectCode: string; subjectNameAr: string; correct: number; total: number }
  >();
  const errMap = new Map<
    MistakeErrorType,
    { errorType: MistakeErrorType; label: string; correct: number; total: number }
  >();

  for (const item of questions) {
    const isCorrect = (answers[item.question.id] || '') === item.question.correctKey;
    if (isCorrect) correctCount += 1;

    const sEntry = subjMap.get(item.subjectCode) || {
      subjectCode: item.subjectCode,
      subjectNameAr: item.subjectNameAr,
      correct: 0,
      total: 0
    };
    sEntry.total += 1;
    if (isCorrect) sEntry.correct += 1;
    subjMap.set(item.subjectCode, sEntry);

    if (item.linkedErrorType) {
      const eEntry = errMap.get(item.linkedErrorType) || {
        errorType: item.linkedErrorType,
        label: MISTAKE_ERROR_LABELS[item.linkedErrorType],
        correct: 0,
        total: 0
      };
      eEntry.total += 1;
      if (isCorrect) eEntry.correct += 1;
      errMap.set(item.linkedErrorType, eEntry);
    }
  }

  return {
    correctCount,
    totalQuestions,
    percentage: totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0,
    bySubject: Array.from(subjMap.values()).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0
    })),
    byErrorType: Array.from(errMap.values())
  };
}

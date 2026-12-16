import type {
  CurriculumUnit,
  MonthlyExam,
  PracticeQuestion
} from '../types';
import { isQuestionApprovedForStudents } from './contentGate';
import type { PersistenceResult, StorageBackend } from './studyPersistenceService';

export const SPEED_DRILL_DURATION_SECONDS = 300; // 5 minutes

export type CalculusDrillFocus = 'all' | 'differentiation' | 'integration';

export interface SpeedDrillQuestionItem {
  question: PracticeQuestion;
  sourceId: string;
  sourceTitle: string;
  focusCategory: 'differentiation' | 'integration';
}

export interface SpeedDrillSession {
  id: string;
  focus: CalculusDrillFocus;
  durationSeconds: number;
  targetPerQuestionSec: number;
  questions: SpeedDrillQuestionItem[];
  createdAt: string;
}

export interface SpeedDrillQuestionResult {
  questionId: string;
  isCorrect: boolean;
  selectedKey: string;
  correctKey: string;
  timeSpentSec: number;
}

export interface SpeedDrillEvaluation {
  correctCount: number;
  answeredCount: number;
  totalQuestions: number;
  accuracyPercent: number;
  totalElapsedSec: number;
  avgSecondsPerQuestion: number;
  speedRatingAr: string;
  perQuestionResults: SpeedDrillQuestionResult[];
}

export interface SpeedDrillHistoryRecord {
  id: string;
  dateIso: string;
  focus: CalculusDrillFocus;
  totalQuestions: number;
  correctCount: number;
  accuracyPercent: number;
  totalElapsedSec: number;
  avgSecondsPerQuestion: number;
}

export const CALCULUS_DRILL_FOCUS_LABELS: Record<CalculusDrillFocus, string> = {
  all: 'كل التفاضل والتكامل السريع',
  differentiation: 'الاشتقاق والمماس والمعدلات',
  integration: 'التكامل واللوغاريتمات'
};

const SPEED_DRILLS_HISTORY_KEY = 'thanaweya_calculus_speed_drills_v1';
const memoryFallback = new Map<string, string>();

function getDefaultStorage(): StorageBackend {
  if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => memoryFallback.get(k) ?? null,
    setItem: (k, v) => {
      memoryFallback.set(k, v);
    }
  };
}

function classifyCalculusFocus(
  question: PracticeQuestion,
  sourceId: string
): 'differentiation' | 'integration' {
  const combined = `${sourceId} ${question.targetedLearningOutcome} ${question.questionText}`;
  if (/تكامل|تجزيء|لوغاريتم|\\int|calc_02/i.test(combined)) {
    return 'integration';
  }
  return 'differentiation';
}

function isCalculusPoolQuestion(
  subjectCode: string,
  question: PracticeQuestion
): boolean {
  if (subjectCode !== 'CALCULUS') return false;
  // Exclude non-calculus questions tucked into mixed monthly exams
  const reviewer = question.reviewedBy || '';
  const outcome = question.targetedLearningOutcome || '';
  if (reviewer.includes('الاستاتيكا') || /احتكاك|اتزان/.test(outcome)) {
    return false;
  }
  return true;
}

/**
 * Collects reviewed (`reviewStatus === 'reviewed'`) Calculus questions
 * across curriculum units and monthly exams, deduplicated by id.
 */
export function collectCalculusSpeedQuestions(
  units: CurriculumUnit[],
  exams: MonthlyExam[],
  focus: CalculusDrillFocus = 'all'
): SpeedDrillQuestionItem[] {
  const byId = new Map<string, SpeedDrillQuestionItem>();

  for (const unit of units) {
    if (unit.subjectCode !== 'CALCULUS') continue;
    for (const q of unit.practiceQuestions) {
      if (!isQuestionApprovedForStudents(q)) continue;
      if (!byId.has(q.id)) {
        const focusCategory = classifyCalculusFocus(q, unit.id);
        byId.set(q.id, {
          question: q,
          sourceId: unit.id,
          sourceTitle: unit.title,
          focusCategory
        });
      }
    }
  }

  for (const exam of exams) {
    for (const q of exam.questions) {
      if (!isQuestionApprovedForStudents(q)) continue;
      if (!isCalculusPoolQuestion(exam.subjectCode, q)) continue;
      if (!byId.has(q.id)) {
        const focusCategory = classifyCalculusFocus(q, exam.id);
        byId.set(q.id, {
          question: q,
          sourceId: exam.id,
          sourceTitle: exam.title,
          focusCategory
        });
      }
    }
  }

  const all = Array.from(byId.values());
  if (focus === 'all') return all;
  return all.filter((item) => item.focusCategory === focus);
}

export function createSpeedDrillSession(input: {
  units: CurriculumUnit[];
  exams: MonthlyExam[];
  focus?: CalculusDrillFocus;
  maxQuestions?: number;
  shuffle?: boolean;
  now?: Date;
}): SpeedDrillSession {
  const focus: CalculusDrillFocus = input.focus || 'all';
  const now = input.now || new Date();
  let pool = collectCalculusSpeedQuestions(input.units, input.exams, focus);

  if (input.shuffle) {
    pool = [...pool].sort(() => Math.random() - 0.5);
  }

  const limit = input.maxQuestions
    ? Math.max(1, Math.min(pool.length || 1, Math.floor(input.maxQuestions)))
    : pool.length;
  const selected = pool.slice(0, limit);
  const count = selected.length || 1;

  return {
    id: `spd_${now.getTime()}`,
    focus,
    durationSeconds: SPEED_DRILL_DURATION_SECONDS,
    targetPerQuestionSec: Math.round(SPEED_DRILL_DURATION_SECONDS / count),
    questions: selected,
    createdAt: now.toISOString()
  };
}

export function evaluateSpeedDrill(input: {
  questions: SpeedDrillQuestionItem[];
  answers: Record<string, string>;
  questionTimingsSec: Record<string, number>;
  totalElapsedSec: number;
}): SpeedDrillEvaluation {
  const totalQuestions = input.questions.length;
  let correctCount = 0;
  let answeredCount = 0;

  const perQuestionResults: SpeedDrillQuestionResult[] = input.questions.map((item) => {
    const selectedKey = input.answers[item.question.id] || '';
    if (selectedKey) answeredCount += 1;
    const isCorrect = selectedKey === item.question.correctKey;
    if (isCorrect) correctCount += 1;
    return {
      questionId: item.question.id,
      isCorrect,
      selectedKey,
      correctKey: item.question.correctKey,
      timeSpentSec: Math.max(0, Math.round(input.questionTimingsSec[item.question.id] || 0))
    };
  });

  const accuracyPercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const clampedElapsed = Math.max(
    0,
    Math.min(SPEED_DRILL_DURATION_SECONDS, Math.round(input.totalElapsedSec))
  );
  const avgSecondsPerQuestion =
    totalQuestions > 0 ? Math.round(clampedElapsed / totalQuestions) : 0;

  let speedRatingAr = 'مستوى متوازن — واصل التدريب على السرعة';
  if (accuracyPercent >= 80 && avgSecondsPerQuestion <= 60) {
    speedRatingAr = 'إتقان وسرعة عالية ضمن الزمن القياسي';
  } else if (accuracyPercent < 80 && avgSecondsPerQuestion <= 60) {
    speedRatingAr = 'سرعة جيدة — تحتاج إلى تمهل أكبر لتقليل الأخطاء';
  } else if (accuracyPercent >= 80 && avgSecondsPerQuestion > 60) {
    speedRatingAr = 'دقة عالية — درّب نفسك على تسريع خطوات الحساب';
  } else {
    speedRatingAr = 'تحتاج إلى مراجعة القوانين ثم إعادة جولة السرعة';
  }

  return {
    correctCount,
    answeredCount,
    totalQuestions,
    accuracyPercent,
    totalElapsedSec: clampedElapsed,
    avgSecondsPerQuestion,
    speedRatingAr,
    perQuestionResults
  };
}

export class CalculusSpeedDrillHistoryService {
  private storage: StorageBackend;

  constructor(storage?: StorageBackend) {
    this.storage = storage || getDefaultStorage();
  }

  public getRecords(): SpeedDrillHistoryRecord[] {
    try {
      const raw = this.storage.getItem(SPEED_DRILLS_HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  public saveRecord(record: SpeedDrillHistoryRecord): PersistenceResult<SpeedDrillHistoryRecord[]> {
    try {
      const current = this.getRecords();
      const next = [record, ...current].slice(0, 20);
      const serialized = JSON.stringify(next);
      this.storage.setItem(SPEED_DRILLS_HISTORY_KEY, serialized);
      if (this.storage.getItem(SPEED_DRILLS_HISTORY_KEY) !== serialized) {
        return { ok: false, error: 'تعذر التحقق من حفظ نتيجة اختبار السرعة.' };
      }
      return { ok: true, data: next, savedAt: record.dateIso };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'فشل حفظ سجل اختبارات السرعة.' };
    }
  }

  public getPersonalBest(): SpeedDrillHistoryRecord | null {
    const records = this.getRecords();
    if (records.length === 0) return null;
    return [...records].sort((a, b) => {
      if (b.accuracyPercent !== a.accuracyPercent) {
        return b.accuracyPercent - a.accuracyPercent;
      }
      return a.totalElapsedSec - b.totalElapsedSec;
    })[0];
  }
}

export const calculusSpeedDrillHistoryService = new CalculusSpeedDrillHistoryService();

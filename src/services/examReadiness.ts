import type { StudyAttempt, TopicHeatmapData } from '../types';

/**
 * Exam readiness index (0-100) with a transparent breakdown. Three signals:
 *  - speed:     accuracy on attempts answered inside the target time per question
 *  - retention: accuracy when the same question returns after a long gap
 *  - coverage:  share of exam weight sitting in topics the student has actually mastered
 *
 * Signals without enough data are reported as `null` and excluded from the score instead of
 * being guessed, so a new student sees "not enough data" rather than a made-up number.
 */

export const TARGET_SECONDS_PER_QUESTION = 90;
export const RETENTION_GAP_DAYS = 7;
export const MIN_SAMPLES = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

export const READINESS_WEIGHTS = { speed: 0.3, retention: 0.3, coverage: 0.4 } as const;

export interface ReadinessSignal {
  value: number | null; // 0..100
  samples: number;
}

export interface ExamReadiness {
  score: number | null;
  level: 'insufficient_data' | 'at_risk' | 'building' | 'ready';
  speed: ReadinessSignal;
  retention: ReadinessSignal;
  coverage: ReadinessSignal;
  /** High-weight topics that are not mastered yet, heaviest first. */
  priorityGaps: Array<{ topicId: string; topicName: string; weight: number; masteryScore: number }>;
}

export interface ReadinessOptions {
  now?: Date;
  targetSeconds?: number;
  gapDays?: number;
}

function pct(n: number, d: number): number {
  return Math.round((n / d) * 100);
}

export function computeSpeedSignal(attempts: StudyAttempt[], targetSeconds = TARGET_SECONDS_PER_QUESTION): ReadinessSignal {
  const timed = attempts.filter((a) => typeof a.durationMs === 'number' && a.durationMs! > 0);
  if (timed.length < MIN_SAMPLES) return { value: null, samples: timed.length };
  // Right and on time: full credit. Right but slow, or wrong: none. Slow-but-correct is not "ready".
  const good = timed.filter((a) => a.isCorrect && a.durationMs! <= targetSeconds * 1000).length;
  return { value: pct(good, timed.length), samples: timed.length };
}

export function computeRetentionSignal(attempts: StudyAttempt[], gapDays = RETENTION_GAP_DAYS): ReadinessSignal {
  const byQuestion = new Map<string, StudyAttempt[]>();
  for (const a of attempts) {
    const key = `${a.questionId}@${a.questionVersion}`;
    (byQuestion.get(key) ?? byQuestion.set(key, []).get(key)!).push(a);
  }
  let samples = 0;
  let correct = 0;
  for (const list of byQuestion.values()) {
    const sorted = [...list].sort((x, y) => Date.parse(x.timestamp) - Date.parse(y.timestamp));
    for (let i = 1; i < sorted.length; i++) {
      const gap = Date.parse(sorted[i].timestamp) - Date.parse(sorted[i - 1].timestamp);
      if (Number.isFinite(gap) && gap >= gapDays * DAY_MS) {
        samples += 1;
        if (sorted[i].isCorrect) correct += 1;
      }
    }
  }
  return samples < MIN_SAMPLES ? { value: null, samples } : { value: pct(correct, samples), samples };
}

export function computeCoverageSignal(topics: TopicHeatmapData[]): { signal: ReadinessSignal; gaps: ExamReadiness['priorityGaps'] } {
  const weighted = topics.filter((t) => t.predictedExamWeight > 0);
  const totalWeight = weighted.reduce((n, t) => n + t.predictedExamWeight, 0);
  if (weighted.length === 0 || totalWeight <= 0) return { signal: { value: null, samples: 0 }, gaps: [] };
  const covered = weighted.reduce(
    (n, t) => n + t.predictedExamWeight * Math.min(100, Math.max(0, t.masteryScore)) / 100,
    0
  );
  const gaps = weighted
    .filter((t) => t.weaknessStatus !== 'mastered')
    .sort((a, b) => b.predictedExamWeight - a.predictedExamWeight)
    .slice(0, 5)
    .map((t) => ({
      topicId: t.topicId,
      topicName: t.topicName,
      weight: t.predictedExamWeight,
      masteryScore: t.masteryScore
    }));
  return { signal: { value: Math.round((covered / totalWeight) * 100), samples: weighted.length }, gaps };
}

export function computeExamReadiness(
  attempts: StudyAttempt[],
  topics: TopicHeatmapData[],
  options: ReadinessOptions = {}
): ExamReadiness {
  const speed = computeSpeedSignal(attempts, options.targetSeconds);
  const retention = computeRetentionSignal(attempts, options.gapDays);
  const { signal: coverage, gaps } = computeCoverageSignal(topics);

  const parts: Array<[number, number]> = [];
  if (speed.value !== null) parts.push([speed.value, READINESS_WEIGHTS.speed]);
  if (retention.value !== null) parts.push([retention.value, READINESS_WEIGHTS.retention]);
  if (coverage.value !== null) parts.push([coverage.value, READINESS_WEIGHTS.coverage]);

  // Require at least two real signals; one alone would be misleading.
  if (parts.length < 2) {
    return { score: null, level: 'insufficient_data', speed, retention, coverage, priorityGaps: gaps };
  }
  const weightSum = parts.reduce((n, [, w]) => n + w, 0);
  const score = Math.round(parts.reduce((n, [v, w]) => n + v * w, 0) / weightSum);
  const level = score >= 80 ? 'ready' : score >= 55 ? 'building' : 'at_risk';
  return { score, level, speed, retention, coverage, priorityGaps: gaps };
}

export const READINESS_LEVEL_LABELS: Record<ExamReadiness['level'], string> = {
  insufficient_data: 'لا توجد بيانات كافية بعد',
  at_risk: 'تحتاج إلى تكثيف',
  building: 'في الطريق الصحيح',
  ready: 'جاهز بدرجة جيدة'
};

/**
 * Builds the coverage topics from data the app really has: a unit's weight is the number of its
 * questions that come from past exams (`examSource`); its mastery is the student's accuracy on it.
 * Units with fewer than `minAttempts` attempts count as 0% mastered (unproven, not "unknown").
 */
export function buildCoverageTopics(
  units: Array<{
    id: string;
    title: string;
    subjectCode: string;
    subjectNameAr: string;
    practiceQuestions: Array<{ examSource?: string }>;
  }>,
  attempts: StudyAttempt[],
  minAttempts = 3
): TopicHeatmapData[] {
  return units
    .map((u): TopicHeatmapData => {
      const weight = u.practiceQuestions.filter((q) => q.examSource && q.examSource.trim()).length;
      const list = attempts.filter((a) => a.unitId === u.id);
      const mastery = list.length >= minAttempts ? pct(list.filter((a) => a.isCorrect).length, list.length) : 0;
      return {
        topicId: u.id,
        topicName: u.title,
        subjectCode: u.subjectCode,
        subjectNameAr: u.subjectNameAr,
        masteryScore: mastery,
        difficultyLevel: 'B',
        errorFrequency: list.filter((a) => !a.isCorrect).length,
        predictedExamWeight: weight,
        weaknessStatus: mastery >= 80 ? 'mastered' : mastery >= 50 ? 'warning' : 'danger',
        historicalExamAppearances: [],
        remedialConcept: ''
      };
    })
    .filter((t) => t.predictedExamWeight > 0);
}

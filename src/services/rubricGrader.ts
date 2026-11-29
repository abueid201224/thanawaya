import type { MistakeErrorType } from '../shared/mistakeTaxonomy';

/**
 * Step-by-step rubric grading for essay problems (ministry-style marking).
 * Each step is rated none / partial / full instead of a single yes-no checkbox.
 * Pure functions only, so the scoring is unit-testable.
 */

export type StepRating = 'none' | 'partial' | 'full';

export const PARTIAL_CREDIT_RATIO = 0.5;

export interface RubricStepInput {
  stepName: string;
  maxMark: number;
}

export interface StepGrade {
  index: number;
  stepName: string;
  maxMark: number;
  rating: StepRating;
  earned: number;
}

export interface EssayGrade {
  steps: StepGrade[];
  earned: number;
  total: number;
  percent: number;
  /** First step that did not get full marks, or null when the answer is complete. */
  firstStumbleIndex: number | null;
  /** True when a later step was marked correct although an earlier one was not (likely a lucky or copied step). */
  hasInconsistentSteps: boolean;
}

export function earnedForRating(maxMark: number, rating: StepRating): number {
  if (!Number.isFinite(maxMark) || maxMark <= 0) return 0;
  if (rating === 'full') return maxMark;
  if (rating === 'partial') return Math.round(maxMark * PARTIAL_CREDIT_RATIO * 100) / 100;
  return 0;
}

export function gradeEssay(steps: RubricStepInput[], ratings: Record<number, StepRating>): EssayGrade {
  const graded: StepGrade[] = steps.map((s, index) => {
    const rating = ratings[index] === 'full' || ratings[index] === 'partial' ? ratings[index] : 'none';
    return { index, stepName: s.stepName, maxMark: s.maxMark, rating, earned: earnedForRating(s.maxMark, rating) };
  });
  const earned = Math.round(graded.reduce((n, g) => n + g.earned, 0) * 100) / 100;
  const total = Math.round(graded.reduce((n, g) => n + Math.max(0, g.maxMark), 0) * 100) / 100;
  const firstStumble = graded.find((g) => g.rating !== 'full');
  const firstStumbleIndex = firstStumble ? firstStumble.index : null;
  const hasInconsistentSteps =
    firstStumbleIndex !== null && graded.some((g) => g.index > firstStumbleIndex && g.rating === 'full');
  return {
    steps: graded,
    earned,
    total,
    percent: total > 0 ? Math.round((earned / total) * 100) : 0,
    firstStumbleIndex,
    hasInconsistentSteps
  };
}

/** Migrates the old boolean checklist (indices that were ticked) to ratings. */
export function ratingsFromLegacyChecks(checked: number[]): Record<number, StepRating> {
  return Object.fromEntries(checked.map((i) => [i, 'full' as StepRating]));
}

/**
 * Suggests a root-cause category for the stumble. A step rated "partial" usually means the idea
 * was right but execution slipped, "none" on the very first step usually means the setup was misread.
 */
export function suggestErrorType(grade: EssayGrade): MistakeErrorType | null {
  const i = grade.firstStumbleIndex;
  if (i === null) return null;
  const rating = grade.steps[i].rating;
  if (rating === 'partial') return 'algebra_calc';
  if (i === 0) return 'misread';
  return 'conceptual';
}

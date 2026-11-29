import type { MistakeEntry, PracticeQuestion, StudyAttempt } from '../types';
import { getRemediationPlan } from '../shared/mistakeTaxonomy';

/**
 * Interleaved practice generator.
 *
 * Instead of drilling one lesson (blocked practice), a session mixes questions from
 * different branches (calculus, statics, dynamics, ...). Research on interleaving shows
 * learners get lower scores during practice but retain more and choose the right method
 * more reliably, which mirrors how the real exam mixes topics.
 *
 * The function is pure and deterministic for a given `seed`, so it is fully unit-testable.
 */

export interface InterleavingCandidate {
  question: PracticeQuestion;
  unitId: string;
  subjectCode: string;
  subjectNameAr: string;
}

export type InterleavedReason = 'due_mistake' | 'rule_selection_mistake' | 'weak_unit' | 'fresh' | 'review';

export interface InterleavedSessionItem extends InterleavingCandidate {
  reason: InterleavedReason;
  priority: number;
}

export interface InterleavedSession {
  items: InterleavedSessionItem[];
  meta: {
    requestedSize: number;
    actualSize: number;
    subjectCounts: Record<string, number>;
    /** Number of neighbouring questions that still share a subject (0 = perfectly mixed). */
    adjacentSameSubject: number;
    /** False when the pool only has one subject, so real interleaving is impossible. */
    interleavingPossible: boolean;
  };
}

export interface BuildInterleavedSessionOptions {
  candidates: InterleavingCandidate[];
  mistakes?: MistakeEntry[];
  attempts?: StudyAttempt[];
  size?: number;
  now?: Date;
  /** Seed for the tie-breaking RNG. The same seed always yields the same session. */
  seed?: number;
  /** Restrict the pool to these subject codes (e.g. the branches the student chose). */
  subjects?: string[];
}

export const DEFAULT_INTERLEAVED_SESSION_SIZE = 12;
export const MAX_INTERLEAVED_SESSION_SIZE = 40;
const EXCLUDED_SUBJECTS = new Set(['BREAK']);
const WEAK_ACCURACY = 0.6;
const RECENT_ATTEMPT_MS = 24 * 60 * 60 * 1000;

/** Small, fast seeded PRNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const keyOf = (id: string, version: number) => `${id}::${version}`;

export function buildInterleavedSession(options: BuildInterleavedSessionOptions): InterleavedSession {
  const now = options.now ?? new Date();
  const requested = clampSize(options.size);
  const rng = createRng(options.seed ?? now.getTime());
  const allowedSubjects = options.subjects?.length ? new Set(options.subjects) : null;

  // 1. Pool: reviewed questions only, one entry per (id, version), no break slots.
  const pool = new Map<string, InterleavingCandidate>();
  for (const c of options.candidates) {
    if (!c?.question || c.question.reviewStatus !== 'reviewed') continue;
    if (EXCLUDED_SUBJECTS.has(c.subjectCode)) continue;
    if (allowedSubjects && !allowedSubjects.has(c.subjectCode)) continue;
    const k = keyOf(c.question.id, c.question.questionVersion);
    if (!pool.has(k)) pool.set(k, c);
  }

  // 2. Evidence: unit accuracy, last attempt time and unresolved mistakes per question.
  const unitStats = new Map<string, { total: number; correct: number }>();
  const lastAttemptAt = new Map<string, number>();
  for (const a of options.attempts ?? []) {
    const s = unitStats.get(a.unitId) ?? { total: 0, correct: 0 };
    s.total += 1;
    if (a.isCorrect) s.correct += 1;
    unitStats.set(a.unitId, s);
    const k = keyOf(a.questionId, a.questionVersion);
    const t = Date.parse(a.timestamp);
    if (Number.isFinite(t) && t > (lastAttemptAt.get(k) ?? 0)) lastAttemptAt.set(k, t);
  }
  const openMistakes = new Map<string, MistakeEntry>();
  for (const m of options.mistakes ?? []) {
    if (!m.resolved) openMistakes.set(keyOf(m.questionId, m.questionVersion), m);
  }

  // 3. Score each candidate.
  const scored: InterleavedSessionItem[] = [];
  for (const [k, c] of pool) {
    let priority = 1;
    let reason: InterleavedReason = 'review';

    const mistake = openMistakes.get(k);
    if (mistake) {
      const plan = getRemediationPlan(mistake.errorType);
      const due = Date.parse(mistake.nextReviewAt) <= now.getTime();
      if (due) {
        priority += 3 * plan.interleavingWeight;
        reason = 'due_mistake';
      }
      if (plan.feedsInterleavedPractice) {
        priority += 1.5;
        if (reason !== 'due_mistake') reason = 'rule_selection_mistake';
      }
    }

    const stats = unitStats.get(c.unitId);
    if (stats && stats.total >= 3) {
      const accuracy = stats.correct / stats.total;
      if (accuracy < WEAK_ACCURACY) {
        priority += 2 * ((WEAK_ACCURACY - accuracy) / WEAK_ACCURACY) + 0.5;
        if (reason === 'review') reason = 'weak_unit';
      }
    }

    const last = lastAttemptAt.get(k);
    if (last === undefined) {
      priority += 0.5;
      if (reason === 'review') reason = 'fresh';
    } else if (now.getTime() - last < RECENT_ATTEMPT_MS) {
      priority *= 0.5; // just practised: let it rest
    }

    scored.push({ ...c, reason, priority });
  }

  // 4. Group by subject, rank inside each subject with a little seeded jitter so equal scores rotate.
  const bySubject = new Map<string, InterleavedSessionItem[]>();
  for (const item of scored) {
    const list = bySubject.get(item.subjectCode) ?? [];
    list.push(item);
    bySubject.set(item.subjectCode, list);
  }
  const jitter = new Map<InterleavedSessionItem, number>();
  for (const item of scored) jitter.set(item, item.priority * (0.9 + 0.2 * rng()));
  for (const list of bySubject.values()) {
    list.sort((a, b) => (jitter.get(b) ?? 0) - (jitter.get(a) ?? 0));
  }

  // 5. Select: balanced round-robin across subjects, highest-priority subject head first.
  const target = Math.min(requested, scored.length);
  const queues = new Map<string, InterleavedSessionItem[]>();
  for (const [subject, list] of bySubject) queues.set(subject, [...list]);
  const selected: InterleavedSessionItem[] = [];
  while (selected.length < target) {
    const heads = [...queues.entries()]
      .filter(([, q]) => q.length > 0)
      .sort((a, b) => (jitter.get(b[1][0]) ?? 0) - (jitter.get(a[1][0]) ?? 0));
    if (heads.length === 0) break;
    for (const [subject, q] of heads) {
      if (selected.length >= target) break;
      selected.push(q.shift() as InterleavedSessionItem);
      if (q.length === 0) queues.delete(subject);
    }
  }

  // 6. Order so that neighbouring questions come from different subjects whenever possible.
  const ordered = orderWithoutAdjacentSubjects(selected, rng);

  const subjectCounts: Record<string, number> = {};
  for (const item of ordered) subjectCounts[item.subjectCode] = (subjectCounts[item.subjectCode] ?? 0) + 1;
  let adjacentSameSubject = 0;
  for (let i = 1; i < ordered.length; i += 1) {
    if (ordered[i].subjectCode === ordered[i - 1].subjectCode) adjacentSameSubject += 1;
  }

  return {
    items: ordered,
    meta: {
      requestedSize: requested,
      actualSize: ordered.length,
      subjectCounts,
      adjacentSameSubject,
      interleavingPossible: bySubject.size > 1
    }
  };
}

function clampSize(size: number | undefined): number {
  if (typeof size !== 'number' || !Number.isFinite(size)) return DEFAULT_INTERLEAVED_SESSION_SIZE;
  return Math.max(1, Math.min(MAX_INTERLEAVED_SESSION_SIZE, Math.floor(size)));
}

/**
 * Greedy reorder: always take from the subject with the most remaining items that
 * differs from the previous pick. This yields zero adjacent repeats whenever the
 * largest subject holds at most ceil(n / 2) of the items.
 */
function orderWithoutAdjacentSubjects(
  items: InterleavedSessionItem[],
  rng: () => number
): InterleavedSessionItem[] {
  const buckets = new Map<string, InterleavedSessionItem[]>();
  for (const item of items) {
    const list = buckets.get(item.subjectCode) ?? [];
    list.push(item);
    buckets.set(item.subjectCode, list);
  }
  const result: InterleavedSessionItem[] = [];
  let previous: string | null = null;
  while (result.length < items.length) {
    const options = [...buckets.entries()].filter(([, list]) => list.length > 0);
    const different = options.filter(([subject]) => subject !== previous);
    const usable = different.length > 0 ? different : options;
    const maxLen = Math.max(...usable.map(([, list]) => list.length));
    const top = usable.filter(([, list]) => list.length === maxLen);
    const [subject, list] = top[Math.floor(rng() * top.length)];
    result.push(list.shift() as InterleavedSessionItem);
    previous = subject;
  }
  return result;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import { initialCurriculumUnits, initialMonthlyExams } from '../../src/data/fullCurriculumData';
import {
  CalculusSpeedDrillHistoryService,
  SPEED_DRILL_DURATION_SECONDS,
  collectCalculusSpeedQuestions,
  createSpeedDrillSession,
  evaluateSpeedDrill
} from '../../src/services/calculusSpeedDrillService';
import { ConceptBookletNotesService } from '../../src/services/conceptBookletNotesService';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    }
  };
}

test('collectCalculusSpeedQuestions enforces Content Gate, excludes Statics, and deduplicates IDs', () => {
  const allCalculus = collectCalculusSpeedQuestions(initialCurriculumUnits, initialMonthlyExams, 'all');
  assert.ok(allCalculus.length >= 5);

  const ids = new Set<string>();
  for (const item of allCalculus) {
    assert.equal(item.question.reviewStatus, 'reviewed');
    assert.equal(ids.has(item.question.id), false, `Duplicate Calculus drill id: ${item.question.id}`);
    ids.add(item.question.id);
  }

  // Must include reviewed Calculus questions and exclude mixed Statics question mq_oct_2
  assert.equal(ids.has('mq_oct_1'), true);
  assert.equal(ids.has('mq_oct_2'), false);
  // Must exclude unreviewed questions
  assert.equal(ids.has('pq_calc_3_1'), false);
  assert.equal(ids.has('mq_mid_1'), false);

  const diffOnly = collectCalculusSpeedQuestions(
    initialCurriculumUnits,
    initialMonthlyExams,
    'differentiation'
  );
  const intOnly = collectCalculusSpeedQuestions(
    initialCurriculumUnits,
    initialMonthlyExams,
    'integration'
  );
  assert.ok(diffOnly.length >= 1);
  assert.ok(intOnly.length >= 1);
  assert.equal(diffOnly.every((q) => q.focusCategory === 'differentiation'), true);
  assert.equal(intOnly.every((q) => q.focusCategory === 'integration'), true);
});

test('createSpeedDrillSession configures a 5-minute (300s) Calculus speed drill session', () => {
  const session = createSpeedDrillSession({
    units: initialCurriculumUnits,
    exams: initialMonthlyExams,
    focus: 'all',
    maxQuestions: 5,
    shuffle: false,
    now: new Date('2026-12-09T12:00:00.000Z')
  });

  assert.equal(session.durationSeconds, SPEED_DRILL_DURATION_SECONDS);
  assert.equal(session.durationSeconds, 300);
  assert.equal(session.questions.length, 5);
  assert.equal(session.targetPerQuestionSec, 60);
});

test('evaluateSpeedDrill computes accuracy, clamped duration, and per-question timing breakdown', () => {
  const session = createSpeedDrillSession({
    units: initialCurriculumUnits,
    exams: initialMonthlyExams,
    focus: 'all',
    maxQuestions: 4,
    shuffle: false
  });

  const q0 = session.questions[0].question;
  const q1 = session.questions[1].question;
  const wrongKeyForQ1 = q1.options.find((opt) => opt.key !== q1.correctKey)?.key || 'Z';

  const evaluation = evaluateSpeedDrill({
    questions: session.questions,
    answers: {
      [q0.id]: q0.correctKey,
      [q1.id]: wrongKeyForQ1
    },
    questionTimingsSec: {
      [q0.id]: 22,
      [q1.id]: 48
    },
    totalElapsedSec: 380 // Intentionally over 300s to test clamp
  });

  assert.equal(evaluation.totalQuestions, 4);
  assert.equal(evaluation.answeredCount, 2);
  assert.equal(evaluation.correctCount, 1);
  assert.equal(evaluation.accuracyPercent, 25);
  assert.equal(evaluation.totalElapsedSec, 300);
  assert.equal(evaluation.avgSecondsPerQuestion, 75);
  assert.equal(evaluation.perQuestionResults[0].isCorrect, true);
  assert.equal(evaluation.perQuestionResults[0].timeSpentSec, 22);
  assert.equal(evaluation.perQuestionResults[1].isCorrect, false);
  assert.equal(evaluation.perQuestionResults[1].timeSpentSec, 48);
});

test('CalculusSpeedDrillHistoryService persists attempts and identifies fastest highest-accuracy best', () => {
  const history = new CalculusSpeedDrillHistoryService(createMemoryStorage());

  const first = history.saveRecord({
    id: 'rec_1',
    dateIso: '2026-12-09T10:00:00.000Z',
    focus: 'all',
    totalQuestions: 5,
    correctCount: 4,
    accuracyPercent: 80,
    totalElapsedSec: 210,
    avgSecondsPerQuestion: 42
  });
  assert.equal(first.ok, true);

  const second = history.saveRecord({
    id: 'rec_2',
    dateIso: '2026-12-09T11:00:00.000Z',
    focus: 'differentiation',
    totalQuestions: 5,
    correctCount: 4,
    accuracyPercent: 80,
    totalElapsedSec: 155,
    avgSecondsPerQuestion: 31
  });
  assert.equal(second.ok, true);

  const third = history.saveRecord({
    id: 'rec_3',
    dateIso: '2026-12-09T11:30:00.000Z',
    focus: 'integration',
    totalQuestions: 5,
    correctCount: 5,
    accuracyPercent: 100,
    totalElapsedSec: 240,
    avgSecondsPerQuestion: 48
  });
  assert.equal(third.ok, true);

  assert.equal(history.getRecords().length, 3);
  const best = history.getPersonalBest();
  assert.equal(best?.id, 'rec_3');
  assert.equal(best?.accuracyPercent, 100);
});

test('ConceptBookletNotesService.bookmarkMany saves complex equations without duplicates', () => {
  const service = new ConceptBookletNotesService(createMemoryStorage());
  service.toggleBookmark('conc_calc_1');

  const merged = service.bookmarkMany(['conc_calc_1', 'conc_calc_3', 'conc_stat_2', 'conc_dyn_1']);
  assert.equal(merged.ok, true);
  assert.deepEqual(merged.data?.bookmarkedIds, [
    'conc_calc_1',
    'conc_calc_3',
    'conc_stat_2',
    'conc_dyn_1'
  ]);
});

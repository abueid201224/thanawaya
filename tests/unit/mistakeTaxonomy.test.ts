import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MISTAKE_ERROR_LABELS,
  MISTAKE_ERROR_TYPES,
  getRemediationPlan,
  initialIntervalFor,
  normalizeMistakeErrorType
} from '../../src/shared/mistakeTaxonomy';
import { StudyPersistenceService, type StorageBackend } from '../../src/services/studyPersistenceService';
import type { PracticeQuestion } from '../../src/types';

function memoryStorage(seed: Record<string, string> = {}): StorageBackend {
  const map = new Map<string, string>(Object.entries(seed));
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
}

const question: PracticeQuestion = {
  id: 'pq_tax_1',
  questionVersion: 1,
  reviewStatus: 'reviewed',
  questionNumber: 1,
  questionText: 'مشتقة $x^2$',
  options: [
    { key: 'A', text: '$2x$' },
    { key: 'B', text: '$x$' }
  ],
  correctKey: 'A',
  explanation: 'قاعدة القوة',
  difficulty: 'A',
  targetedLearningOutcome: 'اشتقاق كثيرات الحدود'
};

const capture = (svc: StudyPersistenceService, errorType: string, now = new Date('2026-10-20T10:00:00.000Z')) =>
  svc.captureMistake({
    question,
    unitId: 'u1',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل',
    selectedKey: 'B',
    errorType,
    now
  });

test('taxonomy has exactly the four root-cause categories, each with an Arabic label and a plan', () => {
  assert.deepEqual([...MISTAKE_ERROR_TYPES], ['conceptual', 'rule_selection', 'algebra_calc', 'misread']);
  for (const t of MISTAKE_ERROR_TYPES) {
    assert.ok(MISTAKE_ERROR_LABELS[t].length > 0);
    const plan = getRemediationPlan(t);
    assert.equal(plan.errorType, t);
    assert.ok(plan.stepsAr.length >= 3);
  }
});

test('legacy error types are normalised and unknown values rejected', () => {
  assert.equal(normalizeMistakeErrorType('rule'), 'rule_selection');
  assert.equal(normalizeMistakeErrorType('algebra'), 'algebra_calc');
  assert.equal(normalizeMistakeErrorType('sign_unit'), 'algebra_calc');
  assert.equal(normalizeMistakeErrorType('unjustified_step'), 'misread');
  assert.equal(normalizeMistakeErrorType('conceptual'), 'conceptual');
  assert.equal(normalizeMistakeErrorType('nope'), null);
  assert.equal(normalizeMistakeErrorType(undefined), null);
  assert.equal(normalizeMistakeErrorType('toString'), null);
  assert.equal(normalizeMistakeErrorType('__proto__'), null);
});

test('only conceptual errors gate the retry behind the explanation; rule-selection feeds interleaving', () => {
  assert.equal(getRemediationPlan('conceptual').requiresExplanationFirst, true);
  assert.equal(getRemediationPlan('rule_selection').requiresExplanationFirst, false);
  assert.equal(getRemediationPlan('rule_selection').feedsInterleavedPractice, true);
  assert.equal(getRemediationPlan('misread').feedsInterleavedPractice, false);
});

test('first review interval follows the error type and respects custom interval tuples', () => {
  assert.equal(initialIntervalFor('conceptual', [1, 3, 7, 14]), 1);
  assert.equal(initialIntervalFor('rule_selection', [1, 3, 7, 14]), 1);
  assert.equal(initialIntervalFor('algebra_calc', [1, 3, 7, 14]), 3);
  assert.equal(initialIntervalFor('misread', [1, 3, 7, 14]), 3);
  assert.equal(initialIntervalFor('misread', [14, 7, 3, 1]), 7);
  assert.equal(initialIntervalFor('misread', [7]), 7);
});

test('service schedules the first review by error type', () => {
  const svc = new StudyPersistenceService(memoryStorage());
  const t0 = new Date('2026-10-20T10:00:00.000Z');
  const conceptual = capture(svc, 'conceptual', t0);
  assert.equal(conceptual.data?.reviewIntervalDays, 1);
  assert.equal(conceptual.data?.nextReviewAt, '2026-10-21T10:00:00.000Z');

  const svc2 = new StudyPersistenceService(memoryStorage());
  const slip = capture(svc2, 'algebra_calc', t0);
  assert.equal(slip.data?.reviewIntervalDays, 3);
  assert.equal(slip.data?.nextReviewAt, '2026-10-23T10:00:00.000Z');
});

test('service rejects an invalid error type instead of saving it', () => {
  const svc = new StudyPersistenceService(memoryStorage());
  const res = capture(svc, 'made_up');
  assert.equal(res.ok, false);
  assert.equal(svc.getMistakes().length, 0);
  assert.equal(svc.updateMistakeClassification('x', 'made_up').ok, false);
});

test('reclassifying a slip as conceptual tightens the schedule but never postpones it', () => {
  const svc = new StudyPersistenceService(memoryStorage());
  const t0 = new Date('2026-10-20T10:00:00.000Z');
  const id = capture(svc, 'misread', t0).data!.id; // 3 days
  const tighten = svc.updateMistakeClassification(id, 'conceptual', undefined, new Date('2026-10-20T12:00:00.000Z'));
  assert.equal(tighten.data?.reviewIntervalDays, 1);
  assert.equal(tighten.data?.nextReviewAt, '2026-10-21T12:00:00.000Z');

  // Relabelling a conceptual (1 day) mistake as a slip must not push the review out to 3 days.
  const relax = svc.updateMistakeClassification(id, 'algebra_calc', undefined, new Date('2026-10-20T13:00:00.000Z'));
  assert.equal(relax.data?.reviewIntervalDays, 1);
  assert.equal(relax.data?.nextReviewAt, '2026-10-21T12:00:00.000Z');
});

test('mistakes stored by older releases are read back with the new taxonomy', () => {
  const legacy = [
    { ...baseEntry('m1'), errorType: 'sign_unit' },
    { ...baseEntry('m2'), errorType: 'unjustified_step' },
    { ...baseEntry('m3'), errorType: 'garbage' }
  ];
  const svc = new StudyPersistenceService(memoryStorage({ thanaweya_mistake_notebook_v1: JSON.stringify(legacy) }));
  const types = svc.getMistakes().map((m) => m.errorType);
  assert.deepEqual(types, ['algebra_calc', 'misread', 'conceptual']);
  assert.equal(svc.getRemediation('m1')?.mode, 'step_audit');
  assert.equal(svc.getRemediation('missing'), null);
});

test('durationMs is stored only when valid', () => {
  const svc = new StudyPersistenceService(memoryStorage());
  const base = { question, unitId: 'u1', subjectCode: 'CALCULUS', mode: 'practice' as const, selectedKey: 'A' };
  assert.equal(svc.recordAttempt({ ...base, durationMs: 42_500.4 }).data?.durationMs, 42_500);
  assert.equal('durationMs' in svc.recordAttempt({ ...base, durationMs: -5 }).data!, false);
  assert.equal('durationMs' in svc.recordAttempt({ ...base }).data!, false);
});

function baseEntry(id: string) {
  return {
    id,
    questionId: `q_${id}`,
    questionVersion: 1,
    unitId: 'u1',
    subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل',
    questionText: 'س',
    selectedKey: 'B',
    correctKey: 'A',
    explanation: 'ش',
    studentNote: '',
    reviewIntervalDays: 1,
    reviewCount: 0,
    nextReviewAt: '2026-10-21T10:00:00.000Z',
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
    resolved: false
  };
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInterleavedSession,
  createRng,
  type InterleavingCandidate
} from '../../src/services/interleavedPractice';
import { StudyPersistenceService, type StorageBackend } from '../../src/services/studyPersistenceService';
import type { MistakeEntry, PracticeQuestion, StudyAttempt } from '../../src/types';

const NOW = new Date('2026-11-20T10:00:00.000Z');
const SUBJECTS: Record<string, string> = {
  CALCULUS: 'التفاضل والتكامل',
  STATICS: 'الاستاتيكا',
  DYNAMICS: 'الديناميكا',
  GEOMETRY: 'الهندسة الفراغية'
};

function q(id: string, status: PracticeQuestion['reviewStatus'] = 'reviewed', version = 1): PracticeQuestion {
  return {
    id,
    questionVersion: version,
    reviewStatus: status,
    questionNumber: 1,
    questionText: `سؤال ${id}`,
    options: [
      { key: 'A', text: 'أ' },
      { key: 'B', text: 'ب' }
    ],
    correctKey: 'A',
    explanation: 'ش',
    difficulty: 'B',
    targetedLearningOutcome: 'ن'
  };
}

function pool(perSubject: Record<string, number>): InterleavingCandidate[] {
  const out: InterleavingCandidate[] = [];
  for (const [code, n] of Object.entries(perSubject)) {
    for (let i = 0; i < n; i += 1) {
      out.push({ question: q(`${code}_${i}`), unitId: `unit_${code}`, subjectCode: code, subjectNameAr: SUBJECTS[code] ?? code });
    }
  }
  return out;
}

function mistake(questionId: string, errorType: MistakeEntry['errorType'], due: boolean, resolved = false): MistakeEntry {
  return {
    id: `m_${questionId}`,
    questionId,
    questionVersion: 1,
    unitId: 'u',
    subjectCode: questionId.split('_')[0],
    subjectNameAr: 's',
    questionText: 't',
    selectedKey: 'B',
    correctKey: 'A',
    explanation: 'e',
    errorType,
    reviewIntervalDays: 1,
    reviewCount: 0,
    nextReviewAt: due ? '2026-11-19T00:00:00.000Z' : '2026-12-30T00:00:00.000Z',
    createdAt: '2026-11-18T00:00:00.000Z',
    updatedAt: '2026-11-18T00:00:00.000Z',
    resolved
  };
}

function attempt(questionId: string, unitId: string, isCorrect: boolean, ts = '2026-11-01T00:00:00.000Z'): StudyAttempt {
  return {
    id: `a_${Math.random()}`,
    questionId,
    questionVersion: 1,
    unitId,
    subjectCode: unitId.replace('unit_', ''),
    mode: 'practice',
    selectedKey: 'A',
    isCorrect,
    hintTierUsed: 0,
    timestamp: ts
  };
}

test('a session mixes all branches evenly and never puts two same-branch questions next to each other', () => {
  const session = buildInterleavedSession({
    candidates: pool({ CALCULUS: 6, STATICS: 6, DYNAMICS: 6, GEOMETRY: 6 }),
    size: 12,
    now: NOW,
    seed: 7
  });
  assert.equal(session.items.length, 12);
  assert.deepEqual(session.meta.subjectCounts, { CALCULUS: 3, STATICS: 3, DYNAMICS: 3, GEOMETRY: 3 });
  assert.equal(session.meta.adjacentSameSubject, 0);
  assert.equal(session.meta.interleavingPossible, true);
});

test('property: whenever no branch exceeds half of the session there are zero adjacent repeats', () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const rng = createRng(seed * 101);
    const counts = {
      CALCULUS: 2 + Math.floor(rng() * 6),
      STATICS: 2 + Math.floor(rng() * 6),
      DYNAMICS: 1 + Math.floor(rng() * 6)
    };
    const size = 4 + Math.floor(rng() * 9);
    const session = buildInterleavedSession({ candidates: pool(counts), size, now: NOW, seed });
    const max = Math.max(...Object.values(session.meta.subjectCounts));
    if (max <= Math.ceil(session.items.length / 2)) {
      assert.equal(session.meta.adjacentSameSubject, 0, `seed ${seed} counts ${JSON.stringify(session.meta.subjectCounts)}`);
    }
    assert.equal(new Set(session.items.map((i) => i.question.id)).size, session.items.length, 'no duplicates');
  }
});

test('same seed gives the same session; the engine never mutates its inputs', () => {
  const candidates = pool({ CALCULUS: 5, STATICS: 5, DYNAMICS: 5 });
  const snapshot = JSON.stringify(candidates);
  const a = buildInterleavedSession({ candidates, size: 9, now: NOW, seed: 42 });
  const b = buildInterleavedSession({ candidates, size: 9, now: NOW, seed: 42 });
  assert.deepEqual(a.items.map((i) => i.question.id), b.items.map((i) => i.question.id));
  assert.equal(JSON.stringify(candidates), snapshot);
});

test('unreviewed questions, break slots and duplicates never enter a session', () => {
  const candidates = pool({ CALCULUS: 2, STATICS: 2 });
  candidates.push({ question: q('draft_1', 'unreviewed'), unitId: 'unit_CALCULUS', subjectCode: 'CALCULUS', subjectNameAr: 'x' });
  candidates.push({ question: q('brk_1'), unitId: 'unit_BREAK', subjectCode: 'BREAK', subjectNameAr: 'استراحة' });
  candidates.push({ ...candidates[0] });
  const session = buildInterleavedSession({ candidates, size: 20, now: NOW, seed: 1 });
  const ids = session.items.map((i) => i.question.id).sort();
  assert.deepEqual(ids, ['CALCULUS_0', 'CALCULUS_1', 'STATICS_0', 'STATICS_1']);
});

test('a due rule-selection mistake outranks fresh questions in the same branch', () => {
  const session = buildInterleavedSession({
    candidates: pool({ CALCULUS: 6, STATICS: 6 }),
    mistakes: [mistake('CALCULUS_4', 'rule_selection', true)],
    size: 2,
    now: NOW,
    seed: 3
  });
  const calc = session.items.find((i) => i.subjectCode === 'CALCULUS');
  assert.equal(calc?.question.id, 'CALCULUS_4');
  assert.equal(calc?.reason, 'due_mistake');
});

test('resolved mistakes and mistakes that are not due yet get no priority boost', () => {
  const session = buildInterleavedSession({
    candidates: pool({ CALCULUS: 1, STATICS: 1 }),
    mistakes: [mistake('CALCULUS_0', 'algebra_calc', false), mistake('STATICS_0', 'conceptual', true, true)],
    size: 2,
    now: NOW,
    seed: 3
  });
  for (const item of session.items) assert.ok(item.priority < 3, `${item.question.id} ${item.priority}`);
});

test('weak units are favoured, and questions practised in the last 24h are rested', () => {
  const candidates = pool({ CALCULUS: 4, STATICS: 4 });
  const attempts = [
    attempt('x1', 'unit_STATICS', false),
    attempt('x2', 'unit_STATICS', false),
    attempt('x3', 'unit_STATICS', false),
    attempt('CALCULUS_0', 'unit_CALCULUS', true, '2026-11-20T08:00:00.000Z')
  ];
  const session = buildInterleavedSession({ candidates, attempts, size: 2, now: NOW, seed: 5 });
  const calc = session.items.find((i) => i.subjectCode === 'CALCULUS');
  assert.notEqual(calc?.question.id, 'CALCULUS_0');
  const statics = session.items.find((i) => i.subjectCode === 'STATICS');
  assert.equal(statics?.reason, 'weak_unit');
});

test('edge cases: empty pool, single branch, size larger than the pool, size clamping, branch filter', () => {
  assert.deepEqual(buildInterleavedSession({ candidates: [], now: NOW }).items, []);

  const single = buildInterleavedSession({ candidates: pool({ CALCULUS: 4 }), size: 3, now: NOW, seed: 1 });
  assert.equal(single.items.length, 3);
  assert.equal(single.meta.interleavingPossible, false);

  const small = buildInterleavedSession({ candidates: pool({ CALCULUS: 1, STATICS: 1 }), size: 12, now: NOW, seed: 1 });
  assert.equal(small.meta.actualSize, 2);
  assert.equal(small.meta.requestedSize, 12);

  assert.equal(buildInterleavedSession({ candidates: pool({ CALCULUS: 80, STATICS: 80 }), size: 9999, now: NOW }).items.length, 40);
  assert.equal(buildInterleavedSession({ candidates: pool({ CALCULUS: 3, STATICS: 3 }), size: Number.NaN, now: NOW }).meta.requestedSize, 12);
  assert.equal(buildInterleavedSession({ candidates: pool({ CALCULUS: 3, STATICS: 3 }), size: -4, now: NOW }).meta.requestedSize, 1);

  const filtered = buildInterleavedSession({ candidates: pool({ CALCULUS: 3, STATICS: 3, DYNAMICS: 3 }), subjects: ['STATICS', 'DYNAMICS'], size: 6, now: NOW, seed: 9 });
  assert.ok(filtered.items.every((i) => i.subjectCode !== 'CALCULUS'));
});

test('a heavily skewed pool is reported honestly instead of faking a mix', () => {
  const session = buildInterleavedSession({ candidates: pool({ CALCULUS: 10, STATICS: 1 }), size: 6, now: NOW, seed: 2 });
  assert.equal(session.items.length, 6);
  let adjacent = 0;
  for (let i = 1; i < session.items.length; i += 1) if (session.items[i].subjectCode === session.items[i - 1].subjectCode) adjacent += 1;
  assert.equal(session.meta.adjacentSameSubject, adjacent);
  assert.ok(adjacent >= 3);
});

test('StudyPersistenceService builds a session from the stored notebook and attempts', () => {
  const map = new Map<string, string>();
  const storage: StorageBackend = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) };
  const svc = new StudyPersistenceService(storage);
  const candidates = pool({ CALCULUS: 5, STATICS: 5 });
  const target = candidates.find((c) => c.question.id === 'STATICS_3')!;
  const saved = svc.captureMistake({
    question: target.question,
    unitId: target.unitId,
    subjectCode: target.subjectCode,
    subjectNameAr: target.subjectNameAr,
    selectedKey: 'B',
    errorType: 'rule_selection',
    now: new Date('2026-11-10T00:00:00.000Z')
  });
  assert.equal(saved.ok, true);
  const session = svc.buildInterleavedSession({ candidates, size: 2, now: NOW, seed: 11 });
  assert.equal(session.items.find((i) => i.subjectCode === 'STATICS')?.question.id, 'STATICS_3');
});

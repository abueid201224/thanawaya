import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HybridSyncEngine,
  createAesGcmCodec,
  emptySyncMeta,
  mergeMistakes,
  nextBackoffMs,
  type SyncLocalStore,
  type SyncMeta,
  type SyncRemote
} from '../../src/services/hybridSync';
import { gradeEssay, ratingsFromLegacyChecks, suggestErrorType } from '../../src/services/rubricGrader';
import { computeExamReadiness } from '../../src/services/examReadiness';
import type { MistakeEntry, StudyAttempt, TopicHeatmapData } from '../../src/types';

const iso = (d: string) => new Date(d).toISOString();

function attempt(id: string, over: Partial<StudyAttempt> = {}): StudyAttempt {
  return {
    id, questionId: 'q1', questionVersion: 1, unitId: 'u1', subjectCode: 'CALCULUS',
    mode: 'practice', selectedKey: 'a', isCorrect: true, hintTierUsed: 0,
    timestamp: iso('2026-11-01T10:00:00Z'), ...over
  };
}
function mistake(qid: string, updatedAt: string, over: Partial<MistakeEntry> = {}): MistakeEntry {
  return {
    id: `m_${qid}`, questionId: qid, questionVersion: 1, unitId: 'u1', subjectCode: 'CALCULUS',
    subjectNameAr: 'تفاضل', questionText: 'س', selectedKey: 'a', correctKey: 'b', explanation: '',
    errorType: 'conceptual', reviewIntervalDays: 1, reviewCount: 0,
    nextReviewAt: iso('2026-12-01T00:00:00Z'), createdAt: iso('2026-11-01T00:00:00Z'), updatedAt, resolved: false,
    ...over
  };
}

function fakeLocal(attempts: StudyAttempt[], mistakes: MistakeEntry[]): SyncLocalStore & { a: StudyAttempt[]; m: MistakeEntry[] } {
  const s = {
    a: attempts, m: mistakes,
    getAttempts: () => s.a,
    getMistakes: () => s.m,
    mergeRemoteAttempts(x: StudyAttempt[]) { s.a = [...s.a, ...x]; return x.length; },
    applyMergedMistakes(x: MistakeEntry[]) {
      for (const n of x) {
        const i = s.m.findIndex((o) => o.questionId === n.questionId && o.questionVersion === n.questionVersion);
        if (i >= 0) s.m[i] = n; else s.m.push(n);
      }
      return x.length;
    }
  };
  return s;
}
function fakeMeta() {
  let meta: SyncMeta = emptySyncMeta();
  return { get: () => meta, set: (m: SyncMeta) => { meta = m; } };
}
const identityCodec = { encrypt: async (s: string) => `enc:v1:${s}`, decrypt: async (s: string) => s.replace('enc:v1:', '') };

function fakeRemote(over: Partial<SyncRemote> = {}): SyncRemote & { pushedM: MistakeEntry[]; pushedA: StudyAttempt[] } {
  const r = {
    pushedM: [] as MistakeEntry[], pushedA: [] as StudyAttempt[],
    pushAttempts: async (x: StudyAttempt[]) => { r.pushedA.push(...x); },
    pushMistakes: async (x: MistakeEntry[]) => { r.pushedM.push(...x); },
    pullAttempts: async () => [] as StudyAttempt[],
    pullMistakes: async () => [] as MistakeEntry[],
    ...over
  };
  return r;
}

// ---------- hybrid sync ----------

test('mergeMistakes: last-write-wins, ties keep local, local row id preserved', () => {
  const local = [mistake('q1', iso('2026-11-10T00:00:00Z'), { studentNote: 'local' }), mistake('q2', iso('2026-11-10T00:00:00Z'))];
  const remote = [
    mistake('q1', iso('2026-11-09T00:00:00Z'), { studentNote: 'older remote' }),
    mistake('q2', iso('2026-11-11T00:00:00Z'), { id: 'remote_id', resolved: true }),
    mistake('q3', iso('2026-11-01T00:00:00Z'))
  ];
  const { merged, changedLocally } = mergeMistakes(local, remote);
  assert.equal(merged.find((m) => m.questionId === 'q1')!.studentNote, 'local');
  const q2 = merged.find((m) => m.questionId === 'q2')!;
  assert.equal(q2.resolved, true);
  assert.equal(q2.id, 'm_q2');
  const hydrated = mergeMistakes(
    [mistake('q9', iso('2026-11-01T00:00:00Z'), { questionText: 'نص السؤال', explanation: 'شرح' })],
    [mistake('q9', iso('2026-11-02T00:00:00Z'), { questionText: '', explanation: '', resolved: true })]
  ).merged[0];
  assert.equal(hydrated.questionText, 'نص السؤال');
  assert.equal(hydrated.explanation, 'شرح');
  assert.equal(hydrated.resolved, true);
  assert.deepEqual(changedLocally.map((m) => m.questionId).sort(), ['q2', 'q3']);
  const tie = mergeMistakes(local, [mistake('q1', local[0].updatedAt, { studentNote: 'tie' })]);
  assert.equal(tie.changedLocally.length, 0);
});

test('sync pushes only unsynced rows, encrypts notes, then is idempotent', async () => {
  const local = fakeLocal([attempt('a1'), attempt('a2')], [mistake('q1', iso('2026-11-10T00:00:00Z'), { studentNote: 'سري' })]);
  const remote = fakeRemote();
  const engine = new HybridSyncEngine({ local, remote, meta: fakeMeta(), codec: identityCodec });

  const r1 = await engine.syncNow();
  assert.equal(r1.ok, true);
  assert.equal(r1.pushedAttempts, 2);
  assert.equal(remote.pushedM[0].studentNote, 'enc:v1:سري');
  assert.equal(local.m[0].studentNote, 'سري', 'local plaintext is never rewritten');

  const r2 = await engine.syncNow();
  assert.equal(r2.pushedAttempts + r2.pushedMistakes, 0);
  assert.equal(r2.pendingAttempts + r2.pendingMistakes, 0);
});

test('network outage keeps data pending, reports offline, and recovers', async () => {
  const local = fakeLocal([attempt('a1')], []);
  let down = true;
  const remote = fakeRemote({
    pushAttempts: async () => { if (down) throw new TypeError('fetch failed'); }
  });
  const engine = new HybridSyncEngine({ local, remote, meta: fakeMeta(), codec: identityCodec });

  const bad = await engine.syncNow();
  assert.equal(bad.ok, false);
  assert.equal(bad.status, 'offline');
  assert.equal(bad.pendingAttempts, 1);
  assert.equal(local.a.length, 1, 'no local data lost');

  let delay = -1;
  delay = engine.scheduleRetry(((fn: () => void, ms: number) => { void fn; return ms as unknown as ReturnType<typeof setTimeout>; }) as unknown as typeof setTimeout);
  assert.equal(delay, 5_000);
  engine.stop();

  down = false;
  const ok = await engine.syncNow();
  assert.equal(ok.ok, true);
  assert.equal(ok.pendingAttempts, 0);
});

test('a failure after push does not re-send pushed rows', async () => {
  const local = fakeLocal([attempt('a1')], []);
  const remote = fakeRemote({ pullAttempts: async () => { throw new Error('ETIMEDOUT'); } });
  const meta = fakeMeta();
  const engine = new HybridSyncEngine({ local, remote, meta, codec: identityCodec });
  await engine.syncNow();
  await engine.syncNow();
  assert.equal(remote.pushedA.length, 1);
});

test('pull dedupes attempts, merges newer remote mistake, decrypts note; unreadable note keeps local text', async () => {
  const local = fakeLocal([attempt('a1')], [mistake('q1', iso('2026-11-01T00:00:00Z'), { studentNote: 'محلي' })]);
  const remote = fakeRemote({
    pullAttempts: async () => [attempt('a1'), attempt('a9')],
    pullMistakes: async () => [mistake('q1', iso('2026-11-05T00:00:00Z'), { studentNote: 'enc:v1:بعيد', resolved: true })]
  });
  const engine = new HybridSyncEngine({ local, remote, meta: fakeMeta(), codec: identityCodec });
  const r = await engine.syncNow();
  assert.equal(r.pulledAttempts, 1);
  assert.equal(local.m[0].studentNote, 'بعيد');
  assert.equal(local.m[0].resolved, true);

  const local2 = fakeLocal([], [mistake('q1', iso('2026-11-01T00:00:00Z'), { studentNote: 'محلي' })]);
  const badCodec = { encrypt: identityCodec.encrypt, decrypt: async () => { throw new Error('bad key'); } };
  const remote2 = fakeRemote({ pullMistakes: async () => [mistake('q1', iso('2026-11-05T00:00:00Z'), { studentNote: 'enc:v1:xx' })] });
  await new HybridSyncEngine({ local: local2, remote: remote2, meta: fakeMeta(), codec: badCodec }).syncNow();
  assert.equal(local2.m[0].studentNote, 'محلي');
});

test('AES-GCM codec round-trips, is randomised, and rejects tampering and wrong keys', async () => {
  const key = new Uint8Array(32).fill(7);
  const codec = await createAesGcmCodec(key);
  const c1 = await codec.encrypt('ملاحظة سرية');
  const c2 = await codec.encrypt('ملاحظة سرية');
  assert.notEqual(c1, c2);
  assert.equal(await codec.decrypt(c1), 'ملاحظة سرية');
  assert.equal(await codec.decrypt('plain text'), 'plain text');
  await assert.rejects(codec.decrypt(c1.slice(0, -4) + 'AAAA'));
  const other = await createAesGcmCodec(new Uint8Array(32).fill(9));
  await assert.rejects(other.decrypt(c1));
  await assert.rejects(createAesGcmCodec(new Uint8Array(16)));
});

test('backoff doubles and is capped', () => {
  assert.equal(nextBackoffMs(0), 5_000);
  assert.equal(nextBackoffMs(2), 20_000);
  assert.equal(nextBackoffMs(50), 15 * 60_000);
  assert.equal(nextBackoffMs(-3), 5_000);
});

// ---------- rubric grader ----------

test('rubric grader: partial credit, first stumble, inconsistency, legacy migration', () => {
  const steps = [
    { stepName: 's1', maxMark: 1 },
    { stepName: 's2', maxMark: 1 },
    { stepName: 's3', maxMark: 1 }
  ];
  const g = gradeEssay(steps, { 0: 'full', 1: 'partial', 2: 'full' });
  assert.equal(g.earned, 2.5);
  assert.equal(g.total, 3);
  assert.equal(g.percent, 83);
  assert.equal(g.firstStumbleIndex, 1);
  assert.equal(g.hasInconsistentSteps, true);
  assert.equal(suggestErrorType(g), 'algebra_calc');

  const perfect = gradeEssay(steps, ratingsFromLegacyChecks([0, 1, 2]));
  assert.equal(perfect.percent, 100);
  assert.equal(perfect.firstStumbleIndex, null);
  assert.equal(suggestErrorType(perfect), null);

  const none = gradeEssay(steps, {});
  assert.equal(none.earned, 0);
  assert.equal(suggestErrorType(none), 'misread');
  assert.equal(suggestErrorType(gradeEssay(steps, { 0: 'full' })), 'conceptual');
  assert.equal(gradeEssay([], {}).percent, 0);
});

// ---------- readiness ----------

function topic(id: string, weight: number, mastery: number, status: TopicHeatmapData['weaknessStatus']): TopicHeatmapData {
  return {
    topicId: id, topicName: id, subjectCode: 'CALCULUS', subjectNameAr: 'تفاضل', masteryScore: mastery,
    difficultyLevel: 'B', errorFrequency: 0, predictedExamWeight: weight, weaknessStatus: status,
    historicalExamAppearances: [], remedialConcept: ''
  };
}

test('readiness: no data is reported honestly, not invented', () => {
  const r = computeExamReadiness([], []);
  assert.equal(r.score, null);
  assert.equal(r.level, 'insufficient_data');
  const one = computeExamReadiness([], [topic('t', 10, 90, 'mastered')]);
  assert.equal(one.score, null, 'a single signal is not enough');
});

test('readiness: speed, retention and weighted coverage combine; gaps sorted by weight', () => {
  const attempts: StudyAttempt[] = [];
  for (let i = 0; i < 10; i++) {
    // answered quickly and correctly for 8 of 10 questions
    attempts.push(attempt(`s${i}`, { questionId: `s${i}`, isCorrect: i < 8, durationMs: 60_000 }));
  }
  for (let i = 0; i < 6; i++) {
    attempts.push(attempt(`r${i}a`, { questionId: `r${i}`, timestamp: iso('2026-10-01T10:00:00Z') }));
    attempts.push(attempt(`r${i}b`, { questionId: `r${i}`, timestamp: iso('2026-10-20T10:00:00Z'), isCorrect: i < 3 }));
  }
  const topics = [topic('big', 30, 40, 'danger'), topic('small', 10, 100, 'mastered'), topic('mid', 20, 60, 'warning')];
  const r = computeExamReadiness(attempts, topics);
  assert.equal(r.speed.value, 80);
  assert.equal(r.retention.value, 50);
  assert.equal(r.coverage.value, Math.round(((30 * 0.4 + 10 + 20 * 0.6) / 60) * 100));
  assert.equal(r.score, Math.round(80 * 0.3 + 50 * 0.3 + r.coverage.value! * 0.4));
  assert.deepEqual(r.priorityGaps.map((g) => g.topicId), ['big', 'mid']);
});

test('readiness: slow correct answers do not count as speed mastery', () => {
  const slow = Array.from({ length: 6 }, (_, i) => attempt(`x${i}`, { questionId: `x${i}`, durationMs: 300_000 }));
  const r = computeExamReadiness(slow, [topic('t', 10, 80, 'mastered')]);
  assert.equal(r.speed.value, 0);
  assert.ok(r.score !== null && r.score < 80);
});

test('buildCoverageTopics weights by past-exam questions and needs enough attempts for mastery', async () => {
  const { buildCoverageTopics } = await import('../../src/services/examReadiness');
  const units = [
    { id: 'u1', title: 'نهايات', subjectCode: 'CALCULUS', subjectNameAr: 'تفاضل', practiceQuestions: [{ examSource: 'ثانوية عامة 2023' }, { examSource: 'ثانوية عامة 2024' }, {}] },
    { id: 'u2', title: 'استاتيكا', subjectCode: 'STATICS', subjectNameAr: 'استاتيكا', practiceQuestions: [{ examSource: '  ' }, {}] }
  ];
  const attempts = [
    attempt('a', { unitId: 'u1' }), attempt('b', { unitId: 'u1' }), attempt('c', { unitId: 'u1', isCorrect: false }), attempt('d', { unitId: 'u1' })
  ];
  const topics = buildCoverageTopics(units, attempts);
  assert.equal(topics.length, 1, 'units without past-exam questions carry no weight');
  assert.equal(topics[0].predictedExamWeight, 2);
  assert.equal(topics[0].masteryScore, 75);
  assert.equal(topics[0].weaknessStatus, 'warning');
  assert.equal(buildCoverageTopics(units, attempts.slice(0, 2))[0].masteryScore, 0);
});

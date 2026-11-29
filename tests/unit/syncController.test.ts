import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveSyncKey, createAesGcmCodec, type SyncRemote } from '../../src/services/hybridSync';
import {
  SyncController,
  createDisplayResolver,
  createLocalStoreAdapter,
  createMetaStore,
  isCloudUserId
} from '../../src/services/syncController';
import { StudyPersistenceService, type StorageBackend } from '../../src/services/studyPersistenceService';
import type { CurriculumUnit, MistakeEntry, StudyAttempt } from '../../src/types';

const UID = '123e4567-e89b-12d3-a456-426614174000';
const PASS = 'كلمة-مرور-قوية-1';

function memStorage(): StorageBackend {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}
const unit = {
  id: 'u1', subjectNameAr: 'تفاضل', subjectCode: 'CALCULUS',
  practiceQuestions: [{ id: 'q1', questionVersion: 1, questionText: 'ما قيمة النهاية؟', correctKey: 'b', explanation: 'شرح', solutionSteps: ['خ1'] }]
} as unknown as CurriculumUnit;

function mistake(over: Partial<MistakeEntry> = {}): MistakeEntry {
  return {
    id: 'm1', questionId: 'q1', questionVersion: 1, unitId: 'u1', subjectCode: 'CALCULUS', subjectNameAr: '', questionText: '',
    selectedKey: '', correctKey: '', explanation: '', errorType: 'misread', reviewIntervalDays: 3, reviewCount: 1,
    nextReviewAt: '2026-12-01T00:00:00.000Z', createdAt: '2026-11-01T00:00:00.000Z', updatedAt: '2026-11-20T00:00:00.000Z',
    resolved: false, ...over
  };
}

test('isCloudUserId only accepts real UUIDs (default offline profile never syncs)', () => {
  assert.equal(isCloudUserId(UID), true);
  assert.equal(isCloudUserId('student-001'), false);
  assert.equal(isCloudUserId(undefined), false);
});

test('deriveSyncKey is deterministic per user+passphrase and differs across users', async () => {
  const a = await deriveSyncKey(PASS, UID);
  const b = await deriveSyncKey(PASS, UID);
  const c = await deriveSyncKey(PASS, '223e4567-e89b-12d3-a456-426614174000');
  assert.equal(a.byteLength, 32);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  await assert.rejects(deriveSyncKey('قصيرة', UID));
  // a note encrypted on device 1 opens on device 2 with the same passphrase
  const c1 = await createAesGcmCodec(a);
  const c2 = await createAesGcmCodec(await deriveSyncKey(PASS, UID));
  assert.equal(await c2.decrypt(await c1.encrypt('ملاحظة')), 'ملاحظة');
});

test('display resolver hydrates cloud-only mistakes from the curriculum; unknown questions stay unresolved', () => {
  const hydrate = createDisplayResolver([unit]);
  const ok = hydrate(mistake());
  assert.equal(ok.questionText, 'ما قيمة النهاية؟');
  assert.equal(ok.correctKey, 'b');
  assert.equal(hydrate(mistake({ questionId: 'zzz' })).questionText, '');
});

test('adapter applies hydrated cloud mistakes, skips unresolved ones, and merges attempts once', () => {
  const svc = new StudyPersistenceService(memStorage());
  const local = createLocalStoreAdapter(svc, createDisplayResolver([unit]));
  const n = local.applyMergedMistakes([mistake(), mistake({ questionId: 'unknown', id: 'm2' })]);
  assert.equal(n, 1);
  assert.equal(svc.getMistakes().length, 1);
  assert.equal(svc.getMistakes()[0].questionText, 'ما قيمة النهاية؟');

  const att: StudyAttempt = { id: 'a1', questionId: 'q1', questionVersion: 1, unitId: 'u1', subjectCode: 'CALCULUS', mode: 'practice', selectedKey: 'a', isCorrect: true, hintTierUsed: 0, timestamp: '2026-11-01T00:00:00.000Z' };
  assert.equal(local.mergeRemoteAttempts([att]), 1);
  assert.equal(local.mergeRemoteAttempts([att]), 0);
});

test('meta store is per-user and survives corrupt data', () => {
  const st = memStorage();
  const a = createMetaStore(st, UID);
  a.set({ pushedAttemptIds: ['x'], pushedMistakeStamps: {}, lastSyncAt: 't' });
  assert.deepEqual(createMetaStore(st, UID).get().pushedAttemptIds, ['x']);
  assert.deepEqual(createMetaStore(st, 'other').get().pushedAttemptIds, []);
  st.setItem('thanaweya_sync_meta_v1:' + UID, '{bad json');
  assert.deepEqual(createMetaStore(st, UID).get().pushedAttemptIds, []);
});

test('controller: offline skips network, online syncs, failure reports offline status and schedules retry', async () => {
  const svc = new StudyPersistenceService(memStorage());
  const calls: string[] = [];
  let fail = false;
  const remote: SyncRemote = {
    pushAttempts: async () => { calls.push('push'); if (fail) throw new TypeError('fetch failed'); },
    pushMistakes: async () => {},
    pullAttempts: async () => [],
    pullMistakes: async () => []
  };
  let online = false;
  const st = memStorage();
  const ctl = new SyncController({
    userId: UID, passphrase: PASS, remote, meta: createMetaStore(st, UID),
    local: createLocalStoreAdapter(svc, (m) => m), isOnline: () => online
  });
  const states: string[] = [];
  ctl.subscribe((s) => states.push(s.status));
  const rec = svc.recordAttempt({ question: unit.practiceQuestions[0], unitId: 'u1', subjectCode: 'CALCULUS', mode: 'practice', selectedKey: 'a' });
  assert.equal(rec.ok, true);

  try {
  await ctl.start();
  assert.equal(ctl.getState().status, 'offline');
  assert.deepEqual(calls, []);

  online = true;
  fail = true;
  await ctl.syncNow();
  assert.equal(ctl.getState().status, 'offline');
  assert.equal(ctl.getState().pendingAttempts, 1);

  fail = false;
  await ctl.syncNow();
  assert.equal(ctl.getState().status, 'idle');
  assert.equal(ctl.getState().pendingAttempts, 0);
  assert.ok(ctl.getState().lastSyncAt);
  } finally {
    ctl.stop();
  }
});

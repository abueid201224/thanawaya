import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { SqliteStudyStore, SQLITE_SCHEMA_VERSION } from '../server/sqliteStore.ts';

const { DatabaseSync } = process.getBuiltinModule('node:sqlite');

/** Creates a database exactly as the previous release did (legacy CHECK + no duration_ms). */
function createLegacyDb(dbPath) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE study_attempts (
      id TEXT PRIMARY KEY,
      question_id TEXT NOT NULL,
      question_version INTEGER NOT NULL CHECK (question_version >= 1),
      unit_id TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('practice', 'test', 'spaced_review')),
      selected_key TEXT NOT NULL,
      is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
      hint_tier_used INTEGER NOT NULL DEFAULT 0 CHECK (hint_tier_used BETWEEN 0 AND 3),
      created_at TEXT NOT NULL
    );
    CREATE TABLE mistake_notebook (
      id TEXT PRIMARY KEY,
      question_id TEXT NOT NULL,
      question_version INTEGER NOT NULL CHECK (question_version >= 1),
      unit_id TEXT NOT NULL,
      subject_code TEXT NOT NULL,
      subject_name_ar TEXT NOT NULL,
      question_text TEXT NOT NULL,
      selected_key TEXT NOT NULL,
      correct_key TEXT NOT NULL,
      explanation TEXT NOT NULL,
      solution_steps_json TEXT,
      error_type TEXT NOT NULL CHECK (error_type IN ('rule', 'algebra', 'sign_unit', 'unjustified_step')),
      student_note TEXT NOT NULL DEFAULT '',
      review_interval_days INTEGER NOT NULL DEFAULT 1 CHECK (review_interval_days IN (1, 3, 7, 14)),
      review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
      next_review_at TEXT NOT NULL,
      resolved INTEGER NOT NULL DEFAULT 0 CHECK (resolved IN (0, 1)),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (question_id, question_version)
    );
  `);
  const ins = db.prepare(`INSERT INTO mistake_notebook VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const legacy = ['rule', 'algebra', 'sign_unit', 'unjustified_step'];
  legacy.forEach((type, i) => {
    ins.run(`mst_${i}`, `q_${i}`, 1, 'u1', 'CALCULUS', 'التفاضل', `س${i}`, 'B', 'A', 'شرح', '["خ1","خ2"]',
      type, `ملاحظة ${i}`, 3, 2, '2026-11-01T00:00:00.000Z', i === 3 ? 1 : 0, '2026-10-01T00:00:00.000Z', '2026-10-02T00:00:00.000Z');
  });
  db.prepare(`INSERT INTO study_attempts VALUES (?,?,?,?,?,?,?,?,?,?)`)
    .run('att_old', 'q_0', 1, 'u1', 'CALCULUS', 'practice', 'B', 0, 1, '2026-10-01T00:00:00.000Z');
  db.close();
}

test('legacy database is migrated in place without losing student data', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'thanaweya-migrate-'));
  t.after(() => { try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* Windows keeps SQLite files locked until process exit; temp dir is disposable */ } });
  const dbPath = path.join(dir, 'legacy.sqlite');
  createLegacyDb(dbPath);

  const store = new SqliteStudyStore(dbPath);
  const byId = Object.fromEntries(store.getMistakes().map((m) => [m.id, m]));
  assert.equal(byId.mst_0.errorType, 'rule_selection');
  assert.equal(byId.mst_1.errorType, 'algebra_calc');
  assert.equal(byId.mst_2.errorType, 'algebra_calc');
  assert.equal(byId.mst_3.errorType, 'misread');

  // Every other column survives the table rebuild
  assert.equal(byId.mst_3.resolved, true);
  assert.equal(byId.mst_1.studentNote, 'ملاحظة 1');
  assert.equal(byId.mst_1.reviewIntervalDays, 3);
  assert.equal(byId.mst_1.reviewCount, 2);
  assert.deepEqual(byId.mst_1.solutionSteps, ['خ1', 'خ2']);
  assert.equal(byId.mst_1.updatedAt, '2026-10-02T00:00:00.000Z');

  // The attempts table gained duration_ms and kept its rows
  const attempts = store.getAttempts();
  assert.equal(attempts.length, 1);
  assert.equal(attempts[0].id, 'att_old');
  assert.equal('durationMs' in attempts[0], false);
  assert.equal(store.getSchemaVersion(), SQLITE_SCHEMA_VERSION);

  // New taxonomy values are now accepted by the rebuilt CHECK constraint
  const created = store.captureMistake({
    questionId: 'q_new', questionVersion: 1, unitId: 'u1', subjectCode: 'CALCULUS',
    subjectNameAr: 'التفاضل', questionText: 'س', selectedKey: 'B', correctKey: 'A', explanation: 'ش',
    errorType: 'conceptual'
  });
  assert.equal(created.errorType, 'conceptual');
  store.close();

  // Idempotent: reopening does not rebuild or lose anything
  const again = new SqliteStudyStore(dbPath);
  t.after(() => again.close());
  assert.equal(again.getMistakes().length, 5);
  assert.equal(again.getSchemaVersion(), SQLITE_SCHEMA_VERSION);
});

test('a fresh database starts at the current schema version and enforces the new CHECK constraint', (t) => {
  const store = new SqliteStudyStore(':memory:');
  t.after(() => store.close());
  assert.equal(store.getSchemaVersion(), SQLITE_SCHEMA_VERSION);
  assert.throws(() =>
    store.captureMistake({
      questionId: 'q', questionVersion: 1, unitId: 'u', subjectCode: 'S', subjectNameAr: 'س',
      questionText: 't', selectedKey: 'A', correctKey: 'B', explanation: 'e', errorType: 'not_a_type'
    })
  );
});

test('first review interval and reclassification follow the root-cause category in SQLite', (t) => {
  const store = new SqliteStudyStore(':memory:');
  t.after(() => store.close());
  const base = {
    questionVersion: 1, unitId: 'u', subjectCode: 'S', subjectNameAr: 'س',
    questionText: 't', selectedKey: 'A', correctKey: 'B', explanation: 'e'
  };
  const t0 = new Date('2026-10-20T10:00:00.000Z');
  const slip = store.captureMistake({ ...base, questionId: 'q_slip', errorType: 'misread', now: t0 });
  assert.equal(slip.reviewIntervalDays, 3);
  assert.equal(slip.nextReviewAt, '2026-10-23T10:00:00.000Z');

  const tightened = store.updateMistakeClassification(slip.id, 'conceptual', undefined, new Date('2026-10-20T12:00:00.000Z'));
  assert.equal(tightened.reviewIntervalDays, 1);
  assert.equal(tightened.nextReviewAt, '2026-10-21T12:00:00.000Z');

  const relaxed = store.updateMistakeClassification(slip.id, 'algebra_calc', undefined, new Date('2026-10-20T13:00:00.000Z'));
  assert.equal(relaxed.reviewIntervalDays, 1);
  assert.equal(relaxed.nextReviewAt, '2026-10-21T12:00:00.000Z');
});

test('attempt duration is validated, stored, and incremental reads honour `since`', (t) => {
  const store = new SqliteStudyStore(':memory:');
  t.after(() => store.close());
  const base = { questionId: 'q', questionVersion: 1, unitId: 'u', subjectCode: 'S', mode: 'test', selectedKey: 'A', isCorrect: true };
  const a1 = store.recordAttempt({ ...base, id: 'a1', durationMs: 31_250.6, timestamp: '2026-10-20T10:00:00.000Z' });
  assert.equal(a1.durationMs, 31_251);
  store.recordAttempt({ ...base, id: 'a2', timestamp: '2026-10-21T10:00:00.000Z' });
  assert.throws(() => store.recordAttempt({ ...base, durationMs: -1 }));
  assert.throws(() => store.recordAttempt({ ...base, durationMs: 7 * 60 * 60 * 1000 }));
  assert.throws(() => store.recordAttempt({ ...base, durationMs: Number.NaN }));

  const since = store.getAttempts(100, '2026-10-20T10:00:00.000Z');
  assert.deepEqual(since.map((a) => a.id), ['a2']);
  assert.equal(store.getAttempts(100).length, 2);
});

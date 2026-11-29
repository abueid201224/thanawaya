import test from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseSyncRemote, PULL_PAGE_SIZE, PUSH_BATCH_SIZE } from '../../src/services/supabaseSyncRemote';
import type { MistakeEntry, StudyAttempt } from '../../src/types';

const UID = '123e4567-e89b-12d3-a456-426614174000';

/** Minimal chainable fake that enforces Supabase's 1000-row response cap like the real API. */
function fakeClient(tables: Record<string, any[]>) {
  const upserts: Array<{ table: string; rows: any[]; opts: any }> = [];
  const client: any = {
    upserts,
    from(table: string) {
      let range: [number, number] | null = null;
      const q: any = {
        select: () => q,
        eq: () => q,
        order: () => q,
        range: (a: number, b: number) => { range = [a, b]; return q; },
        upsert: async (rows: any[], opts: any) => {
          upserts.push({ table, rows, opts });
          return { error: null };
        },
        then: (res: any) => {
          const all = tables[table] ?? [];
          const [a, b] = range ?? [0, 999];
          res({ data: all.slice(a, Math.min(b, a + 999) + 1), error: null });
        }
      };
      return q;
    }
  };
  return client;
}

function attemptRow(i: number) {
  return {
    id: `uuid-${i}`, client_id: `att_${i}`, question_id: 'q1', question_version: 1, unit_id: 'u1', subject_code: 'CALCULUS',
    mode: 'practice', selected_key: 'a', is_correct: true, hint_tier_used: 0, duration_ms: i % 2 ? 1000 : null,
    created_at: '2026-11-01T00:00:00.000Z'
  };
}

test('pullAttempts pages past the 1000-row API cap and maps client_id/duration', async () => {
  const rows = Array.from({ length: 2300 }, (_, i) => attemptRow(i));
  const remote = createSupabaseSyncRemote(fakeClient({ study_attempts: rows }), UID);
  const out = await remote.pullAttempts();
  assert.equal(out.length, 2300);
  assert.equal(PULL_PAGE_SIZE, 1000);
  assert.equal(out[0].id, 'att_0');
  assert.equal(out[1].durationMs, 1000);
  assert.equal('durationMs' in out[0], false);
  assert.equal(new Set(out.map((a) => a.id)).size, 2300);
});

test('pullAttempts handles an exact multiple of the page size and an empty table', async () => {
  const exact = Array.from({ length: 2000 }, (_, i) => attemptRow(i));
  assert.equal((await createSupabaseSyncRemote(fakeClient({ study_attempts: exact }), UID).pullAttempts()).length, 2000);
  assert.equal((await createSupabaseSyncRemote(fakeClient({}), UID).pullAttempts()).length, 0);
});

test('pullMistakes skips unknown error types from newer app versions and maps legacy values', async () => {
  const base = {
    id: 'm', question_id: 'q1', question_version: 1, unit_id: 'u1', subject_code: 'C', student_note: null,
    review_interval_days: 3, review_count: 1, next_review_at: '2026-12-01T00:00:00Z', resolved: false,
    created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-02T00:00:00Z'
  };
  const rows = [
    { ...base, id: '1', question_id: 'a', error_type: 'rule' },
    { ...base, id: '2', question_id: 'b', error_type: 'rule_selection' },
    { ...base, id: '3', question_id: 'c', error_type: 'from_the_future' }
  ];
  const out = await createSupabaseSyncRemote(fakeClient({ mistake_notebook: rows }), UID).pullMistakes();
  assert.deepEqual(out.map((m) => m.questionId), ['a', 'b']);
  assert.equal(out[0].errorType, 'rule_selection', 'legacy "rule" is normalised to the new taxonomy');
  assert.equal(out[0].studentNote, '');
});

test('pushes are batched, scoped to the user, and attempts ignore duplicates', async () => {
  const client = fakeClient({});
  const remote = createSupabaseSyncRemote(client, UID);
  const attempts: StudyAttempt[] = Array.from({ length: 1200 }, (_, i) => ({
    id: `att_${i}`, questionId: 'q', questionVersion: 1, unitId: 'u', subjectCode: 'C', mode: 'practice',
    selectedKey: 'a', isCorrect: true, hintTierUsed: 0, timestamp: '2026-11-01T00:00:00.000Z'
  }));
  await remote.pushAttempts(attempts);
  assert.equal(client.upserts.length, Math.ceil(1200 / PUSH_BATCH_SIZE));
  assert.ok(client.upserts.every((u: any) => u.opts.ignoreDuplicates === true && u.opts.onConflict === 'user_id,client_id'));
  assert.ok(client.upserts.every((u: any) => u.rows.every((r: any) => r.user_id === UID)));

  const m = { questionId: 'q', questionVersion: 1, unitId: 'u', subjectCode: 'C', errorType: 'misread', studentNote: 'enc:v1:x',
    reviewIntervalDays: 3, reviewCount: 0, nextReviewAt: 'n', createdAt: 'c', updatedAt: 'u', resolved: false } as unknown as MistakeEntry;
  await remote.pushMistakes([m]);
  const last = client.upserts.at(-1);
  assert.equal(last.table, 'mistake_notebook');
  assert.equal(last.opts.onConflict, 'user_id,question_id,question_version');
  assert.equal(last.rows[0].student_note, 'enc:v1:x');
  assert.equal(last.rows[0].error_type, 'misread');
});

test('a Supabase error surfaces as an exception the engine can classify', async () => {
  const bad: any = { from: () => ({ upsert: async () => ({ error: { message: 'fetch failed' } }) }) };
  await assert.rejects(createSupabaseSyncRemote(bad, UID).pushMistakes([{ questionId: 'q', updatedAt: 'u' } as unknown as MistakeEntry]), /fetch failed/);
});

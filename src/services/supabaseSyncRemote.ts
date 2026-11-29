import type { SupabaseClient } from '@supabase/supabase-js';
import type { MistakeEntry, SpacedReviewIntervalDays, StudyAttempt } from '../types';
import { normalizeMistakeErrorType } from '../shared/mistakeTaxonomy';
import type { SyncRemote } from './hybridSync';

/**
 * Supabase transport for the hybrid sync engine. Row Level Security scopes every call to the
 * signed-in student, but `user_id` is still sent explicitly because the INSERT policy checks it.
 */
/** Supabase caps a response at 1000 rows by default, so every pull must page explicitly. */
export const PULL_PAGE_SIZE = 1000;
export const PUSH_BATCH_SIZE = 500;
const MAX_PULL_PAGES = 200; // hard stop: 200k rows per table per pull

export function createSupabaseSyncRemote(client: SupabaseClient, userId: string): SyncRemote {
  const fail = (e: { message: string } | null) => {
    if (e) throw new Error(e.message);
  };

  async function pullAll(table: 'study_attempts' | 'mistake_notebook', orderBy: string): Promise<any[]> {
    const rows: any[] = [];
    for (let page = 0; page < MAX_PULL_PAGES; page++) {
      const from = page * PULL_PAGE_SIZE;
      const { data, error } = await client
        .from(table)
        .select('*')
        .eq('user_id', userId)
        .order(orderBy, { ascending: true })
        .order('id', { ascending: true }) // tie-breaker keeps pages stable
        .range(from, from + PULL_PAGE_SIZE - 1);
      fail(error);
      const batch = data ?? [];
      rows.push(...batch);
      if (batch.length < PULL_PAGE_SIZE) return rows;
    }
    throw new Error('عدد السجلات السحابية أكبر من الحد المسموح في مزامنة واحدة.');
  }

  return {
    async pushAttempts(attempts) {
      const rows = attempts.map((a) => ({
        user_id: userId,
        client_id: a.id,
        question_id: a.questionId,
        question_version: a.questionVersion,
        unit_id: a.unitId,
        subject_code: a.subjectCode,
        mode: a.mode,
        selected_key: a.selectedKey,
        is_correct: a.isCorrect,
        hint_tier_used: a.hintTierUsed,
        duration_ms: a.durationMs ?? null,
        created_at: a.timestamp
      }));
      // ignoreDuplicates: attempts are append-only, a retry must never overwrite or fail.
      for (let i = 0; i < rows.length; i += PUSH_BATCH_SIZE) {
        const { error } = await client
          .from('study_attempts')
          .upsert(rows.slice(i, i + PUSH_BATCH_SIZE), { onConflict: 'user_id,client_id', ignoreDuplicates: true });
        fail(error);
      }
    },

    async pushMistakes(mistakes) {
      const rows = mistakes.map((m) => ({
        user_id: userId,
        question_id: m.questionId,
        question_version: m.questionVersion,
        unit_id: m.unitId,
        subject_code: m.subjectCode,
        error_type: m.errorType,
        student_note: m.studentNote ?? '',
        review_interval_days: m.reviewIntervalDays,
        review_count: m.reviewCount,
        next_review_at: m.nextReviewAt,
        resolved: m.resolved,
        created_at: m.createdAt,
        updated_at: m.updatedAt
      }));
      for (let i = 0; i < rows.length; i += PUSH_BATCH_SIZE) {
        const { error } = await client
          .from('mistake_notebook')
          .upsert(rows.slice(i, i + PUSH_BATCH_SIZE), { onConflict: 'user_id,question_id,question_version' });
        fail(error);
      }
    },

    async pullAttempts() {
      const data = await pullAll('study_attempts', 'created_at');
      return data.map(
        (r): StudyAttempt => ({
          id: String(r.client_id),
          questionId: r.question_id,
          questionVersion: r.question_version,
          unitId: r.unit_id,
          subjectCode: r.subject_code,
          mode: r.mode,
          selectedKey: r.selected_key,
          isCorrect: r.is_correct,
          hintTierUsed: r.hint_tier_used,
          ...(typeof r.duration_ms === 'number' ? { durationMs: r.duration_ms } : {}),
          timestamp: r.created_at
        })
      );
    },

    async pullMistakes() {
      const data = await pullAll('mistake_notebook', 'created_at');
      const out: MistakeEntry[] = [];
      for (const r of data) {
        const errorType = normalizeMistakeErrorType(r.error_type);
        if (!errorType) continue; // unknown value from a newer app version: skip, never corrupt local data
        out.push({
          id: `cloud_${r.id}`,
          questionId: r.question_id,
          questionVersion: r.question_version,
          unitId: r.unit_id,
          subjectCode: r.subject_code,
          // Display fields are not stored in the cloud; the local row keeps them (see merge note below).
          subjectNameAr: '',
          questionText: '',
          selectedKey: '',
          correctKey: '',
          explanation: '',
          errorType,
          studentNote: r.student_note ?? '',
          reviewIntervalDays: r.review_interval_days as SpacedReviewIntervalDays,
          reviewCount: r.review_count,
          nextReviewAt: r.next_review_at,
          createdAt: r.created_at,
          updatedAt: r.updated_at,
          resolved: r.resolved
        });
      }
      return out;
    }
  };
}

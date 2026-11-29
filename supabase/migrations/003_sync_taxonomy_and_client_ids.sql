-- ==============================================================================
-- Migration 003: align cloud schema with the local app (hybrid sync)
--  * mistake_notebook.error_type: accept the 4 root-cause categories (legacy values stay valid)
--  * study_attempts: client_id (idempotent upsert from the offline app) + duration_ms
--  * mistake_notebook.student_note holds client-side AES-GCM ciphertext ("enc:v1:...")
-- ==============================================================================

ALTER TABLE public.mistake_notebook DROP CONSTRAINT IF EXISTS mistake_notebook_error_type_check;
ALTER TABLE public.mistake_notebook
    ADD CONSTRAINT mistake_notebook_error_type_check
    CHECK (error_type IN (
        'conceptual', 'rule_selection', 'algebra_calc', 'misread',
        'rule', 'algebra', 'sign_unit', 'unjustified_step'
    ));

ALTER TABLE public.study_attempts ADD COLUMN IF NOT EXISTS client_id TEXT;
ALTER TABLE public.study_attempts ADD COLUMN IF NOT EXISTS duration_ms INT CHECK (duration_ms IS NULL OR duration_ms >= 0);

UPDATE public.study_attempts SET client_id = id::text WHERE client_id IS NULL;
ALTER TABLE public.study_attempts ALTER COLUMN client_id SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_study_attempts_user_client
    ON public.study_attempts (user_id, client_id);

-- Upserts from the sync engine need UPDATE on mistakes only (already granted by the owner policy);
-- attempts are append-only, so no UPDATE policy is added for study_attempts.

-- Assertions run as role "authenticated". Any failed expectation raises an exception.
\set ON_ERROR_STOP on
INSERT INTO auth.users(id, email) VALUES
  ('11111111-1111-1111-1111-111111111111', 'a@x'), ('22222222-2222-2222-2222-222222222222', 'b@x');

CREATE FUNCTION pg_temp.expect_error(sql text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE sql; EXCEPTION WHEN OTHERS THEN RETURN; END;
  RAISE EXCEPTION 'expected an error but statement succeeded: %', sql;
END $$;
CREATE FUNCTION pg_temp.expect_eq(label text, got bigint, want bigint) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF got IS DISTINCT FROM want THEN RAISE EXCEPTION '% : got %, want %', label, got, want; END IF; END $$;
GRANT EXECUTE ON FUNCTION pg_temp.expect_error(text), pg_temp.expect_eq(text, bigint, bigint) TO authenticated;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

-- attempts: idempotent upsert (what the sync engine sends), append-only, owner-only
INSERT INTO study_attempts(user_id, client_id, question_id, unit_id, subject_code, mode, selected_key, is_correct, duration_ms)
  VALUES ('11111111-1111-1111-1111-111111111111', 'att_1', 'q1', 'u1', 'C', 'practice', 'a', true, 4500)
  ON CONFLICT (user_id, client_id) DO NOTHING;
INSERT INTO study_attempts(user_id, client_id, question_id, unit_id, subject_code, mode, selected_key, is_correct, duration_ms)
  VALUES ('11111111-1111-1111-1111-111111111111', 'att_1', 'q1', 'u1', 'C', 'practice', 'a', true, 4500)
  ON CONFLICT (user_id, client_id) DO NOTHING;
SELECT pg_temp.expect_eq('attempt upsert idempotent', (SELECT count(*) FROM study_attempts), 1);
SELECT pg_temp.expect_error($q$INSERT INTO study_attempts(user_id, client_id, question_id, unit_id, subject_code, mode, selected_key, is_correct)
  VALUES ('22222222-2222-2222-2222-222222222222', 'x', 'q1', 'u1', 'C', 'practice', 'a', true)$q$);
UPDATE study_attempts SET is_correct = false;
DELETE FROM study_attempts;
SELECT pg_temp.expect_eq('attempts append-only', (SELECT count(*) FROM study_attempts WHERE is_correct), 1);

-- mistakes: upsert, every taxonomy value (new + legacy), invalid value rejected
INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, student_note, review_interval_days, next_review_at, updated_at)
  VALUES ('11111111-1111-1111-1111-111111111111', 'q1', 'u1', 'C', 'conceptual', 'enc:v1:AAAA', 3, now(), '2026-11-20T00:00:00Z')
  ON CONFLICT (user_id, question_id, question_version) DO UPDATE SET error_type = excluded.error_type, updated_at = excluded.updated_at;
INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, review_interval_days, next_review_at, updated_at)
  VALUES ('11111111-1111-1111-1111-111111111111', 'q1', 'u1', 'C', 'rule_selection', 3, now(), '2026-11-21T00:00:00Z')
  ON CONFLICT (user_id, question_id, question_version) DO UPDATE SET error_type = excluded.error_type, updated_at = excluded.updated_at;
SELECT pg_temp.expect_eq('mistake upsert keeps one row', (SELECT count(*) FROM mistake_notebook), 1);
SELECT pg_temp.expect_eq('updated_at is stored as sent (LWW stamp)', (SELECT count(*) FROM mistake_notebook WHERE updated_at = '2026-11-21T00:00:00Z'), 1);
SELECT pg_temp.expect_eq('ciphertext note round-trips', (SELECT count(*) FROM mistake_notebook WHERE student_note = 'enc:v1:AAAA'), 1);
INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, review_interval_days, next_review_at)
  SELECT '11111111-1111-1111-1111-111111111111', 'q_' || t, 'u1', 'C', t, 1, now()
  FROM unnest(ARRAY['conceptual','rule_selection','algebra_calc','misread','rule','algebra','sign_unit','unjustified_step']) t
  WHERE t <> 'conceptual' OR true;
SELECT pg_temp.expect_error($q$INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, review_interval_days, next_review_at)
  VALUES ('11111111-1111-1111-1111-111111111111', 'bad', 'u1', 'C', 'bogus', 1, now())$q$);

-- isolation: the other student sees and changes nothing
SELECT set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
SELECT pg_temp.expect_eq('B sees no attempts', (SELECT count(*) FROM study_attempts), 0);
SELECT pg_temp.expect_eq('B sees no mistakes', (SELECT count(*) FROM mistake_notebook), 0);
UPDATE mistake_notebook SET resolved = true;
DELETE FROM mistake_notebook;
RESET ROLE;
SELECT pg_temp.expect_eq('A data untouched by B', (SELECT count(*) FROM mistake_notebook WHERE NOT resolved), 9);
-- last-write-wins: an older upsert must not overwrite a newer row, a newer one must
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, review_interval_days, next_review_at, resolved, updated_at)
  VALUES ('11111111-1111-1111-1111-111111111111', 'lww', 'u', 'C', 'misread', 7, now(), true, '2026-11-20T10:00:05Z');
INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, review_interval_days, next_review_at, resolved, updated_at)
  VALUES ('11111111-1111-1111-1111-111111111111', 'lww', 'u', 'C', 'misread', 3, now(), false, '2026-11-20T10:00:01Z')
  ON CONFLICT (user_id, question_id, question_version) DO UPDATE SET resolved = excluded.resolved, review_interval_days = excluded.review_interval_days, updated_at = excluded.updated_at;
SELECT pg_temp.expect_eq('older write ignored', (SELECT count(*) FROM mistake_notebook WHERE question_id = 'lww' AND resolved AND review_interval_days = 7), 1);
INSERT INTO mistake_notebook(user_id, question_id, unit_id, subject_code, error_type, review_interval_days, next_review_at, resolved, updated_at)
  VALUES ('11111111-1111-1111-1111-111111111111', 'lww', 'u', 'C', 'misread', 14, now(), true, '2026-11-20T10:00:09Z')
  ON CONFLICT (user_id, question_id, question_version) DO UPDATE SET resolved = excluded.resolved, review_interval_days = excluded.review_interval_days, updated_at = excluded.updated_at;
SELECT pg_temp.expect_eq('newer write applied', (SELECT count(*) FROM mistake_notebook WHERE question_id = 'lww' AND review_interval_days = 14), 1);
RESET ROLE;

-- SECURITY DEFINER helpers are not callable through the API roles
SET ROLE anon;
SELECT pg_temp.expect_error('SELECT public.is_app_admin()');
SELECT pg_temp.expect_error('SELECT public.handle_new_student_signup()');
SET ROLE authenticated;
SELECT pg_temp.expect_error('SELECT public.enforce_student_security()');
SELECT pg_temp.expect_error('SELECT public.enforce_student_insert_security()');
SELECT pg_temp.expect_error('SELECT public.handle_new_student_signup()');
SELECT public.is_app_admin(); -- still allowed: RLS policies depend on it
RESET ROLE;

-- onboarding trigger still fires after the lock-down
INSERT INTO auth.users(id, email) VALUES ('33333333-3333-3333-3333-333333333333', 'c@x');
SELECT pg_temp.expect_eq('signup creates profile', (SELECT count(*) FROM student_profiles WHERE id = '33333333-3333-3333-3333-333333333333'), 1);
SELECT pg_temp.expect_eq('signup seeds 5 subjects', (SELECT count(*) FROM student_subjects WHERE user_id = '33333333-3333-3333-3333-333333333333'), 5);
\echo 'ALL DB CHECKS PASSED'

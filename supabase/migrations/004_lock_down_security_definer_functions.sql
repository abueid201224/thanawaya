-- ==============================================================================
-- Migration 004: stop exposing SECURITY DEFINER helpers through the REST API
-- (Supabase advisor lints 0028 / 0029).
--  * Trigger functions never need EXECUTE for callers: triggers fire regardless.
--  * is_app_admin() is evaluated inside RLS policies for signed-in users, so
--    "authenticated" keeps EXECUTE; anonymous visitors do not need it.
-- ==============================================================================

REVOKE ALL ON FUNCTION public.enforce_student_security()        FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_student_insert_security() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_student_signup()       FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.is_app_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_app_admin() TO authenticated;

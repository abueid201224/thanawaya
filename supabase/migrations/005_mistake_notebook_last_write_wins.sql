-- ==============================================================================
-- Migration 005: server-side last-write-wins for mistake_notebook
-- A device that syncs late with an OLDER edit must not overwrite a newer one that
-- another device already uploaded (PostgREST upserts cannot carry that condition).
-- The update is skipped silently; the late device then pulls the newer row and adopts it.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.mistake_notebook_keep_newer()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF NEW.updated_at < OLD.updated_at THEN
        RETURN NULL; -- stale write: keep the existing, newer row
    END IF;
    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.mistake_notebook_keep_newer() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_mistake_notebook_keep_newer ON public.mistake_notebook;
CREATE TRIGGER trg_mistake_notebook_keep_newer
    BEFORE UPDATE ON public.mistake_notebook
    FOR EACH ROW
    EXECUTE FUNCTION public.mistake_notebook_keep_newer();

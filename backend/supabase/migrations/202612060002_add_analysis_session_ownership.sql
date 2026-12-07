ALTER TABLE public.analysis_sessions
ADD COLUMN IF NOT EXISTS user_id UUID
REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS analysis_sessions_user_id_idx
ON public.analysis_sessions (user_id);

ALTER TABLE public.analysis_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own analysis sessions"
ON public.analysis_sessions;

DROP POLICY IF EXISTS "Users can create own analysis sessions"
ON public.analysis_sessions;

DROP POLICY IF EXISTS "Users can delete own analysis sessions"
ON public.analysis_sessions;

CREATE POLICY "Users can read own analysis sessions"
ON public.analysis_sessions
FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can create own analysis sessions"
ON public.analysis_sessions
FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete own analysis sessions"
ON public.analysis_sessions
FOR DELETE TO authenticated
USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.analysis_sessions FROM anon, authenticated;

GRANT SELECT, INSERT, DELETE
ON public.analysis_sessions TO authenticated;

GRANT ALL ON public.analysis_sessions TO service_role;

NOTIFY pgrst, 'reload schema';

CREATE TABLE IF NOT EXISTS public.analysis_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_version TEXT,
    processing_mode TEXT NOT NULL DEFAULT 'local'
        CHECK (processing_mode IN ('local', 'server')),
    duration_ms INTEGER
        CHECK (duration_ms IS NULL OR duration_ms >= 0),
    frames_processed INTEGER
        CHECK (frames_processed IS NULL OR frames_processed >= 0),
    upload_consent BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 days')
);

CREATE INDEX IF NOT EXISTS analysis_sessions_created_at_idx
ON public.analysis_sessions (created_at DESC);

ALTER TABLE public.analysis_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.analysis_sessions FROM anon, authenticated;

GRANT ALL ON TABLE public.analysis_sessions TO service_role;

COMMENT ON TABLE public.analysis_sessions IS
'Private technical session metadata for DNYF Facer. No facial images or raw biometric data.';

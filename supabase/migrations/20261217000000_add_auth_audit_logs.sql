CREATE TABLE IF NOT EXISTS public.auth_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event TEXT NOT NULL CHECK (event IN ('LOGIN', 'LOGOUT')),
    staff_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    staff_email TEXT,
    staff_name TEXT,
    ip_address TEXT,
    browser TEXT,
    device TEXT,
    location TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_audit_logs_created_at
    ON public.auth_audit_logs(created_at DESC);

ALTER TABLE public.auth_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth audit logs read by admin"
    ON public.auth_audit_logs FOR SELECT
    TO authenticated
    USING (public.get_auth_role() = 'admin');

GRANT SELECT ON TABLE public.auth_audit_logs TO authenticated;
GRANT ALL ON TABLE public.auth_audit_logs TO service_role;

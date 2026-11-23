-- Navy Reserve Recruitment System: Initial Schema
-- Supports Philippine Navy Reserve Recruitment Workflow

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Profiles (Staff Accounts linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'recruiter', 'panel_member', 'viewer')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 2. Lookup Tables
CREATE TABLE IF NOT EXISTS public.lookup_statuses (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL UNIQUE,
    stage_order INT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('initial', 'in_progress', 'positive', 'hold', 'negative', 'completed')),
    badge_color TEXT NOT NULL,
    is_terminal BOOLEAN DEFAULT FALSE NOT NULL,
    requires_reason BOOLEAN DEFAULT FALSE NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lookup_provinces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    region TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lookup_skills (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lookup_personnel (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    rank_or_title TEXT,
    role TEXT NOT NULL,
    email TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lookup_screening_criteria (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('eligibility', 'skills', 'general')),
    description TEXT,
    is_mandatory BOOLEAN DEFAULT TRUE NOT NULL,
    sort_order INT DEFAULT 0 NOT NULL
);

-- 3. Recruitment Settings (Admin-managed)
CREATE TABLE IF NOT EXISTS public.recruitment_settings (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    is_open BOOLEAN DEFAULT TRUE NOT NULL,
    closes_at TIMESTAMPTZ,
    announcement TEXT DEFAULT 'Navy Reserve Recruitment is now open for patriotic and qualified Filipino citizens.' NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 4. Sequences & Function for Concurrency-Safe Applicant ID (NRR-YYYY-XXXX)
CREATE TABLE IF NOT EXISTS public.applicant_counter (
    year INT PRIMARY KEY,
    last_val INT NOT NULL DEFAULT 0
);

CREATE OR REPLACE FUNCTION public.generate_applicant_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    current_yr INT;
    next_num INT;
BEGIN
    current_yr := EXTRACT(YEAR FROM CURRENT_DATE)::INT;
    
    INSERT INTO public.applicant_counter (year, last_val)
    VALUES (current_yr, 1)
    ON CONFLICT (year)
    DO UPDATE SET last_val = public.applicant_counter.last_val + 1
    RETURNING last_val INTO next_num;
    
    RETURN 'NRR-' || current_yr::TEXT || '-' || LPAD(next_num::TEXT, 4, '0');
END;
$$;

-- 5. Applicants Master Table
CREATE TABLE IF NOT EXISTS public.applicants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_number TEXT UNIQUE NOT NULL,
    date_applied TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    full_name TEXT NOT NULL,
    contact_number TEXT NOT NULL,
    email TEXT NOT NULL,
    province_city TEXT NOT NULL,
    current_profession TEXT NOT NULL,
    skills_specialization TEXT[] DEFAULT '{}'::TEXT[] NOT NULL,
    relevant_experience TEXT NOT NULL,
    availability TEXT NOT NULL CHECK (availability IN ('Weekdays', 'Weekends', 'Both', 'Flexible')),
    eligibility_status TEXT DEFAULT 'Pending Verification' NOT NULL 
        CHECK (eligibility_status IN ('Eligible', 'Ineligible', 'Pending Verification', 'Conditional')),
    current_recruitment_status TEXT NOT NULL DEFAULT 'New Application' 
        REFERENCES public.lookup_statuses(label) ON UPDATE CASCADE,
    next_action TEXT,
    next_action_due_date DATE,
    assigned_reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    last_updated TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    remarks TEXT,
    is_active BOOLEAN DEFAULT TRUE NOT NULL
);

-- Indexes for fast search and filtering
CREATE INDEX IF NOT EXISTS idx_applicants_status ON public.applicants(current_recruitment_status);
CREATE INDEX IF NOT EXISTS idx_applicants_email ON public.applicants(email);
CREATE INDEX IF NOT EXISTS idx_applicants_contact ON public.applicants(contact_number);
CREATE INDEX IF NOT EXISTS idx_applicants_province ON public.applicants(province_city);
CREATE INDEX IF NOT EXISTS idx_applicants_date ON public.applicants(date_applied DESC);
CREATE INDEX IF NOT EXISTS idx_applicants_reviewer ON public.applicants(assigned_reviewer_id);

-- 6. Applications (Raw Submissions - Immutable Snapshot)
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    submitted_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    raw_data JSONB NOT NULL,
    consent_given BOOLEAN DEFAULT TRUE NOT NULL,
    consent_text_version TEXT DEFAULT 'RA-10173-v1' NOT NULL,
    ip_hash TEXT NOT NULL,
    applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_applications_applicant_id ON public.applications(applicant_id);

-- 7. Application Files (Private Storage references)
CREATE TABLE IF NOT EXISTS public.application_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    file_size BIGINT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_application_files_app_id ON public.application_files(application_id);

-- 8. Screenings Module
CREATE TABLE IF NOT EXISTS public.screenings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE,
    reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    eligibility_checklist JSONB DEFAULT '{}'::JSONB NOT NULL,
    skills_assessment JSONB DEFAULT '{}'::JSONB NOT NULL,
    priority TEXT DEFAULT 'Medium' NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
    recommendation TEXT CHECK (recommendation IN ('Proceed', 'Clarify', 'Hold', 'Reject')),
    remarks TEXT,
    screened_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_screenings_applicant ON public.screenings(applicant_id);

-- 9. Interviews & Final Screening Components
CREATE TABLE IF NOT EXISTS public.interviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE,
    stage TEXT NOT NULL CHECK (stage IN (
        'Initial', 'Second', 'Final',
        'Psych Test', 'Physical Fitness Test', 'Basic Health Screening', 'Background Investigation'
    )),
    is_final_screening_component BOOLEAN DEFAULT FALSE NOT NULL,
    date_time TIMESTAMPTZ,
    venue_or_link TEXT,
    attendance TEXT DEFAULT 'Pending' NOT NULL CHECK (attendance IN ('Pending', 'Attended', 'No-show', 'Rescheduled')),
    result TEXT DEFAULT 'Pending' NOT NULL CHECK (result IN ('Passed', 'Failed', 'Pending')),
    notes TEXT,
    next_step TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_interviews_applicant ON public.interviews(applicant_id);
CREATE INDEX IF NOT EXISTS idx_interviews_date ON public.interviews(date_time);

CREATE TABLE IF NOT EXISTS public.interview_panel_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    interview_id UUID NOT NULL REFERENCES public.interviews(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- 10. Communication Logs
CREATE TABLE IF NOT EXISTS public.communication_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE,
    date_time TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    channel TEXT NOT NULL CHECK (channel IN ('Call', 'SMS', 'Email', 'Messenger')),
    outcome TEXT NOT NULL,
    follow_up_date DATE,
    notes TEXT,
    logged_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_comm_logs_applicant ON public.communication_logs(applicant_id);

-- 11. Status History & Audit Log
CREATE TABLE IF NOT EXISTS public.status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    applicant_id UUID NOT NULL REFERENCES public.applicants(id) ON DELETE CASCADE,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    reason TEXT,
    changed_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_status_history_applicant ON public.status_history(applicant_id);

CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
    changed_by_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    old_data JSONB,
    new_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_audit_log_record ON public.audit_log(table_name, record_id);

-- 12. Trigger for Applicants Updated At
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_applicants_updated_at
BEFORE UPDATE ON public.applicants
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 13. ROW LEVEL SECURITY (RLS) POLICIES
-- Strict Security: Anonymous users have ZERO access to all tables.
-- Authenticated users have role-based access verified through public.profiles.

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lookup_statuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lookup_provinces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lookup_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lookup_personnel ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lookup_screening_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applicants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.screenings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_panel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Helper to get auth user role
CREATE OR REPLACE FUNCTION public.get_auth_role()
RETURNS TEXT AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Profiles: Authenticated users can read all profiles; Admin can manage
CREATE POLICY "Profiles readable by authenticated staff"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Profiles editable by admin or self"
    ON public.profiles FOR ALL
    TO authenticated
    USING (id = auth.uid() OR public.get_auth_role() = 'admin');

-- Lookups & Settings: Readable by all authenticated staff; editable by admin
CREATE POLICY "Lookups read by authenticated staff"
    ON public.lookup_statuses FOR SELECT TO authenticated USING (true);
CREATE POLICY "Lookups managed by admin"
    ON public.lookup_statuses FOR ALL TO authenticated USING (public.get_auth_role() = 'admin');

CREATE POLICY "Provinces read by authenticated staff"
    ON public.lookup_provinces FOR SELECT TO authenticated USING (true);
CREATE POLICY "Provinces managed by admin"
    ON public.lookup_provinces FOR ALL TO authenticated USING (public.get_auth_role() = 'admin');

CREATE POLICY "Skills read by authenticated staff"
    ON public.lookup_skills FOR SELECT TO authenticated USING (true);
CREATE POLICY "Skills managed by admin"
    ON public.lookup_skills FOR ALL TO authenticated USING (public.get_auth_role() = 'admin');

CREATE POLICY "Personnel read by authenticated staff"
    ON public.lookup_personnel FOR SELECT TO authenticated USING (true);
CREATE POLICY "Personnel managed by admin"
    ON public.lookup_personnel FOR ALL TO authenticated USING (public.get_auth_role() = 'admin');

CREATE POLICY "Criteria read by authenticated staff"
    ON public.lookup_screening_criteria FOR SELECT TO authenticated USING (true);
CREATE POLICY "Criteria managed by admin"
    ON public.lookup_screening_criteria FOR ALL TO authenticated USING (public.get_auth_role() = 'admin');

CREATE POLICY "Settings read by authenticated staff"
    ON public.recruitment_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Settings managed by admin"
    ON public.recruitment_settings FOR ALL TO authenticated USING (public.get_auth_role() = 'admin');

-- Applicants:
-- Admin & Recruiter: full access
-- Panel member & Viewer: read access
CREATE POLICY "Applicants read by staff"
    ON public.applicants FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Applicants write by admin and recruiter"
    ON public.applicants FOR ALL
    TO authenticated
    USING (public.get_auth_role() IN ('admin', 'recruiter'));

-- Applications (Raw Submissions): Read-only for staff; write only via service role (server action)
CREATE POLICY "Applications read by staff"
    ON public.applications FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Application files read by staff"
    ON public.application_files FOR SELECT
    TO authenticated
    USING (true);

-- Screenings:
CREATE POLICY "Screenings read by staff"
    ON public.screenings FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Screenings write by admin and recruiter"
    ON public.screenings FOR ALL
    TO authenticated
    USING (public.get_auth_role() IN ('admin', 'recruiter'));

-- Interviews:
CREATE POLICY "Interviews read by staff"
    ON public.interviews FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Interviews write by admin, recruiter, and panel"
    ON public.interviews FOR ALL
    TO authenticated
    USING (public.get_auth_role() IN ('admin', 'recruiter', 'panel_member'));

CREATE POLICY "Interview panel members read by staff"
    ON public.interview_panel_members FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Interview panel members write by admin and recruiter"
    ON public.interview_panel_members FOR ALL
    TO authenticated
    USING (public.get_auth_role() IN ('admin', 'recruiter'));

-- Communication logs:
CREATE POLICY "Comm logs read by staff"
    ON public.communication_logs FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Comm logs write by admin and recruiter"
    ON public.communication_logs FOR ALL
    TO authenticated
    USING (public.get_auth_role() IN ('admin', 'recruiter'));

-- Status history & Audit log:
CREATE POLICY "Status history read by staff"
    ON public.status_history FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "Status history insert by admin and recruiter"
    ON public.status_history FOR INSERT
    TO authenticated
    WITH CHECK (public.get_auth_role() IN ('admin', 'recruiter'));

CREATE POLICY "Audit log read by admin"
    ON public.audit_log FOR SELECT
    TO authenticated
    USING (public.get_auth_role() = 'admin');

-- 14. Storage Bucket Setup (Storage bucket: applicant-documents)
-- Private bucket for uploaded documents (resumes, government IDs)
INSERT INTO storage.buckets (id, name, public)
VALUES ('applicant-documents', 'applicant-documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Disallow public anon reads and writes on bucket
CREATE POLICY "No public access to applicant documents"
    ON storage.objects FOR SELECT
    TO anon
    USING (false);

-- Authenticated staff can view objects via signed URLs
CREATE POLICY "Staff can view applicant documents"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (bucket_id = 'applicant-documents');

GRANT USAGE ON SCHEMA public, storage TO authenticated, service_role;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.profiles,
    public.lookup_statuses,
    public.lookup_provinces,
    public.lookup_skills,
    public.lookup_personnel,
    public.lookup_screening_criteria,
    public.recruitment_settings,
    public.applicants,
    public.applications,
    public.application_files,
    public.screenings,
    public.interviews,
    public.interview_panel_members,
    public.communication_logs,
    public.status_history,
    public.audit_log
TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_auth_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.handle_updated_at() TO authenticated;

GRANT EXECUTE ON FUNCTION public.generate_applicant_number() TO service_role;

GRANT ALL PRIVILEGES ON TABLE storage.buckets, storage.objects TO service_role;
GRANT SELECT ON TABLE storage.objects TO authenticated;
'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, getMemoryStore } from '@/lib/db';
import { Applicant, StatusHistory } from '@/types';
import { INITIAL_LOOKUP_STATUSES } from '@/lib/mock-data';
import { getCurrentStaffRole } from '@/lib/auth';

export async function fetchApplicants({
  search,
  status,
  province,
  skill,
  reviewer,
}: {
  search?: string;
  status?: string;
  province?: string;
  skill?: string;
  reviewer?: string;
} = {}) {
  if (!(await getCurrentStaffRole())) throw new Error('Authentication required.');

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      let query = supabase
        .from('applicants')
        .select('*, assigned_reviewer:assigned_reviewer_id(id, full_name, role)')
        .order('date_applied', { ascending: false });

      if (status && status !== 'all') {
        query = query.eq('current_recruitment_status', status);
      }
      if (province && province !== 'all') {
        query = query.eq('province_city', province);
      }
      if (reviewer && reviewer !== 'all') {
        query = query.eq('assigned_reviewer_id', reviewer);
      }
      if (search) {
        query = query.or(
          `full_name.ilike.%${search}%,applicant_number.ilike.%${search}%,email.ilike.%${search}%,current_profession.ilike.%${search}%`
        );
      }

      const { data, error } = await query;
      if (!error && data) {
        let results = data as Applicant[];
        if (skill && skill !== 'all') {
          results = results.filter((a) =>
            a.skills_specialization?.some((s) => s.toLowerCase().includes(skill.toLowerCase()))
          );
        }
        return results;
      }
    } catch {
      // Fall through to memory store
    }
  }

  // Memory store filtering
  let applicants = [...getMemoryStore().applicants];

  if (status && status !== 'all') {
    applicants = applicants.filter((a) => a.current_recruitment_status === status);
  }
  if (province && province !== 'all') {
    applicants = applicants.filter((a) => a.province_city === province);
  }
  if (reviewer && reviewer !== 'all') {
    applicants = applicants.filter((a) => a.assigned_reviewer_id === reviewer);
  }
  if (skill && skill !== 'all') {
    applicants = applicants.filter((a) =>
      a.skills_specialization.some((s) => s.toLowerCase().includes(skill.toLowerCase()))
    );
  }
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    applicants = applicants.filter(
      (a) =>
        a.full_name.toLowerCase().includes(q) ||
        a.applicant_number.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.current_profession.toLowerCase().includes(q)
    );
  }

  return applicants;
}

export async function fetchApplicantById(id: string) {
  if (!(await getCurrentStaffRole())) throw new Error('Authentication required.');

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data: applicant } = await supabase
        .from('applicants')
        .select('*, assigned_reviewer:assigned_reviewer_id(id, full_name, role)')
        .eq('id', id)
        .single();

      if (applicant) {
        const [appRes, screenRes, interviewRes, commRes, historyRes] = await Promise.all([
          supabase
            .from('applications')
            .select('*, files:application_files(*)')
            .eq('applicant_id', id)
            .maybeSingle(),
          supabase
            .from('screenings')
            .select('*, reviewer:reviewer_id(id, full_name, role)')
            .eq('applicant_id', id)
            .maybeSingle(),
          supabase
            .from('interviews')
            .select('*, panel_members:interview_panel_members(*, profile:user_id(id, full_name, role))')
            .eq('applicant_id', id)
            .order('created_at', { ascending: false }),
          supabase
            .from('communication_logs')
            .select('*, logged_by:logged_by_id(id, full_name, role)')
            .eq('applicant_id', id)
            .order('date_time', { ascending: false }),
          supabase
            .from('status_history')
            .select('*, changed_by:changed_by_id(id, full_name, role)')
            .eq('applicant_id', id)
            .order('created_at', { ascending: false }),
        ]);

        return {
          applicant: applicant as Applicant,
          application: appRes.data,
          screening: screenRes.data,
          interviews: interviewRes.data || [],
          communicationLogs: commRes.data || [],
          statusHistory: historyRes.data || [],
        };
      }
    } catch {
      // Fall through to memory store
    }
  }

  const mem = getMemoryStore();
  const applicant = mem.applicants.find((a) => a.id === id) || null;
  if (!applicant) return null;

  const application = mem.applications.find((a) => a.applicant_id === id) || {
    id: `raw-${id}`,
    applicant_id: id,
    submitted_at: applicant.date_applied,
    raw_data: {
      fullName: applicant.full_name,
      contactNumber: applicant.contact_number,
      email: applicant.email,
      provinceCity: applicant.province_city,
      currentProfession: applicant.current_profession,
      skillsSpecialization: applicant.skills_specialization,
      relevantExperience: applicant.relevant_experience,
      availability: applicant.availability,
    },
    consent_given: true,
    consent_text_version: 'RA-10173-v1',
    ip_hash: '9f86d081884c7d659a2feaa0c55ad015',
    files: [],
  };

  const statusHistory = mem.statusHistory.filter((sh) => sh.applicant_id === id);

  return {
    applicant,
    application,
    screening: null,
    interviews: [],
    communicationLogs: [],
    statusHistory,
  };
}

export async function updateApplicantStatus({
  applicantId,
  toStatus,
  reason,
}: {
  applicantId: string;
  toStatus: string;
  reason?: string;
}) {
  const currentRole = await getCurrentStaffRole();

  // Role check: Admin and Recruiter only
  if (!currentRole || (currentRole !== 'admin' && currentRole !== 'recruiter')) {
    return { error: 'Access denied: You do not have permission to change applicant status.' };
  }

  // Reason requirement check
  const targetLookup = INITIAL_LOOKUP_STATUSES.find((s) => s.label === toStatus);
  if (targetLookup?.requires_reason && (!reason || !reason.trim())) {
    return { error: `A documented reason is required to place an application in "${toStatus}".` };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data: current } = await supabase
        .from('applicants')
        .select('current_recruitment_status')
        .eq('id', applicantId)
        .single();

      const fromStatus = current?.current_recruitment_status || 'Unknown';

      // 1. Update status
      const { error: updateError } = await supabase
        .from('applicants')
        .update({
          current_recruitment_status: toStatus,
          last_updated: new Date().toISOString(),
          is_active: toStatus !== 'Not Proceeding' && toStatus !== 'Withdrawn',
        })
        .eq('id', applicantId);

      if (updateError) return { error: updateError.message };

      // 2. Insert into status history
      await supabase.from('status_history').insert({
        applicant_id: applicantId,
        from_status: fromStatus,
        to_status: toStatus,
        reason: reason?.trim() || null,
        created_at: new Date().toISOString(),
      });

      revalidatePath('/applicants');
      revalidatePath(`/applicants/${applicantId}`);
      revalidatePath('/dashboard');
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  // Memory store update
  const mem = getMemoryStore();
  const app = mem.applicants.find((a) => a.id === applicantId);
  if (!app) return { error: 'Applicant not found' };

  const fromStatus = app.current_recruitment_status;
  app.current_recruitment_status = toStatus;
  app.last_updated = new Date().toISOString();
  app.is_active = toStatus !== 'Not Proceeding' && toStatus !== 'Withdrawn';

  mem.statusHistory.unshift({
    id: `sh-${Date.now()}`,
    applicant_id: applicantId,
    from_status: fromStatus,
    to_status: toStatus,
    reason: reason?.trim() || null,
    created_at: new Date().toISOString(),
  });

  revalidatePath('/applicants');
  revalidatePath(`/applicants/${applicantId}`);
  revalidatePath('/dashboard');
  return { success: true };
}

export async function updateApplicantField({
  applicantId,
  field,
  value,
}: {
  applicantId: string;
  field: 'assigned_reviewer_id' | 'next_action' | 'next_action_due_date' | 'remarks' | 'eligibility_status';
  value: any;
}) {
  const currentRole = await getCurrentStaffRole();

  if (!currentRole || (currentRole !== 'admin' && currentRole !== 'recruiter')) {
    return { error: 'Access denied: Insufficient permissions.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { error } = await supabase
        .from('applicants')
        .update({ [field]: value, last_updated: new Date().toISOString() })
        .eq('id', applicantId);

      if (error) return { error: error.message };

      revalidatePath('/applicants');
      revalidatePath(`/applicants/${applicantId}`);
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  const mem = getMemoryStore();
  const app = mem.applicants.find((a) => a.id === applicantId);
  if (!app) return { error: 'Applicant not found' };

  (app as any)[field] = value;
  app.last_updated = new Date().toISOString();

  revalidatePath('/applicants');
  revalidatePath(`/applicants/${applicantId}`);
  return { success: true };
}

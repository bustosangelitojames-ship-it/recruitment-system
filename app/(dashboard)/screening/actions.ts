'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, getMemoryStore } from '@/lib/db';
import { Applicant, Screening, LookupScreeningCriteria } from '@/types';
import { INITIAL_CRITERIA } from '@/lib/mock-data';
import { getCurrentStaffRole } from '@/lib/auth';

export async function fetchScreeningData() {
  if (!(await getCurrentStaffRole())) throw new Error('Authentication required.');

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const [appRes, critRes] = await Promise.all([
        supabase
          .from('applicants')
          .select('*, assigned_reviewer:assigned_reviewer_id(id, full_name, role)')
          .order('date_applied', { ascending: false }),
        supabase
          .from('lookup_screening_criteria')
          .select('*')
          .order('sort_order', { ascending: true }),
      ]);

      const applicants = (appRes.data || []) as Applicant[];
      const criteria = (critRes.data && critRes.data.length > 0
        ? critRes.data
        : INITIAL_CRITERIA) as LookupScreeningCriteria[];

      // Sort queue: "New Application" and "For Screening" first
      const sortedQueue = applicants.sort((a, b) => {
        const orderMap: Record<string, number> = {
          'New Application': 1,
          'For Screening': 2,
          'For Clarification': 3,
          'For Interview Scheduling': 4,
        };
        const rankA = orderMap[a.current_recruitment_status] || 99;
        const rankB = orderMap[b.current_recruitment_status] || 99;
        return rankA - rankB;
      });

      return { queue: sortedQueue, criteria };
    } catch {
      // Fall through to memory store
    }
  }

  const mem = getMemoryStore();
  const queue = [...mem.applicants].sort((a, b) => {
    const orderMap: Record<string, number> = {
      'New Application': 1,
      'For Screening': 2,
      'For Clarification': 3,
      'For Interview Scheduling': 4,
    };
    const rankA = orderMap[a.current_recruitment_status] || 99;
    const rankB = orderMap[b.current_recruitment_status] || 99;
    return rankA - rankB;
  });

  return { queue, criteria: INITIAL_CRITERIA };
}

export async function submitScreeningEvaluation({
  applicantId,
  checklist,
  skillsAssessment,
  priority,
  recommendation,
  remarks,
  holdOrRejectReason,
}: {
  applicantId: string;
  checklist: Record<string, boolean>;
  skillsAssessment: Record<string, any>;
  priority: 'High' | 'Medium' | 'Low';
  recommendation: 'Proceed' | 'Clarify' | 'Hold' | 'Reject';
  remarks: string;
  holdOrRejectReason?: string;
}) {
  const currentRole = await getCurrentStaffRole();

  if (!currentRole || (currentRole !== 'admin' && currentRole !== 'recruiter')) {
    return { error: 'Access denied: Only screeners and admins can record screening evaluations.' };
  }

  // Determine Target Status based on Recommendation
  let targetStatus = 'For Interview Scheduling';
  let eligibilityStatus: 'Eligible' | 'Ineligible' | 'Conditional' | 'Pending Verification' = 'Eligible';
  let nextAction = 'Schedule Initial Board Interview';

  if (recommendation === 'Proceed') {
    targetStatus = 'For Interview Scheduling';
    eligibilityStatus = 'Eligible';
    nextAction = 'Schedule Initial Board Interview';
  } else if (recommendation === 'Clarify') {
    targetStatus = 'For Clarification';
    eligibilityStatus = 'Pending Verification';
    nextAction = 'Contact applicant for missing requirements / clarification';
  } else if (recommendation === 'Hold') {
    targetStatus = 'On Hold';
    eligibilityStatus = 'Conditional';
    nextAction = 'Hold pending applicant compliance';
    if (!holdOrRejectReason && !remarks) {
      return { error: 'A documented reason is mandatory when placing on hold.' };
    }
  } else if (recommendation === 'Reject') {
    targetStatus = 'Not Proceeding';
    eligibilityStatus = 'Ineligible';
    nextAction = 'Archive ineligible record';
    if (!holdOrRejectReason && !remarks) {
      return { error: 'A documented reason is mandatory when not proceeding with applicant.' };
    }
  }

  const statusReason = holdOrRejectReason || remarks || `Screening Recommendation: ${recommendation}`;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();

      // Get current status
      const { data: currentApp } = await supabase
        .from('applicants')
        .select('current_recruitment_status')
        .eq('id', applicantId)
        .single();
      const fromStatus = currentApp?.current_recruitment_status || 'For Screening';

      // 1. Upsert Screening Record
      await supabase.from('screenings').upsert(
        {
          applicant_id: applicantId,
          eligibility_checklist: checklist,
          skills_assessment: skillsAssessment,
          priority,
          recommendation,
          remarks,
          screened_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'applicant_id' }
      );

      // 2. Update Applicant Record
      await supabase
        .from('applicants')
        .update({
          current_recruitment_status: targetStatus,
          eligibility_status: eligibilityStatus,
          next_action: nextAction,
          last_updated: new Date().toISOString(),
          is_active: targetStatus !== 'Not Proceeding',
        })
        .eq('id', applicantId);

      // 3. Status History Entry
      await supabase.from('status_history').insert({
        applicant_id: applicantId,
        from_status: fromStatus,
        to_status: targetStatus,
        reason: statusReason,
        created_at: new Date().toISOString(),
      });

      revalidatePath('/screening');
      revalidatePath('/applicants');
      revalidatePath(`/applicants/${applicantId}`);
      revalidatePath('/dashboard');

      return { success: true, targetStatus };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  // Memory store fallback
  const mem = getMemoryStore();
  const app = mem.applicants.find((a) => a.id === applicantId);
  if (!app) return { error: 'Applicant not found' };

  const fromStatus = app.current_recruitment_status;
  app.current_recruitment_status = targetStatus;
  app.eligibility_status = eligibilityStatus;
  app.next_action = nextAction;
  app.last_updated = new Date().toISOString();
  app.is_active = targetStatus !== 'Not Proceeding';

  mem.statusHistory.unshift({
    id: `sh-${Date.now()}`,
    applicant_id: applicantId,
    from_status: fromStatus,
    to_status: targetStatus,
    reason: statusReason,
    created_at: new Date().toISOString(),
  });

  revalidatePath('/screening');
  revalidatePath('/applicants');
  revalidatePath(`/applicants/${applicantId}`);
  revalidatePath('/dashboard');

  return { success: true, targetStatus };
}

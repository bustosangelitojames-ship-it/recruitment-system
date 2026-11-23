'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, getMemoryStore } from '@/lib/db';
import { Interview, Applicant, LookupPersonnel, UserRole, InterviewStage, InterviewAttendance, InterviewResult } from '@/types';
import { INITIAL_PERSONNEL } from '@/lib/mock-data';

// Persistent in-memory interviews store for local preview
const memoryInterviews: Interview[] = [
  {
    id: 'iv-001',
    applicant_id: 'app-002',
    stage: 'Initial',
    is_final_screening_component: false,
    date_time: '2026-11-25T10:00:00Z',
    venue_or_link: 'Naval Reserve Command HQ, Boardroom Alpha',
    attendance: 'Pending',
    result: 'Pending',
    notes: 'Initial board interview with technical panel members.',
    next_step: 'Conduct interview evaluation',
    created_at: '2026-11-23T11:00:00Z',
    updated_at: '2026-11-23T11:00:00Z',
    panel_members: [
      { id: 'ip-1', user_id: 'p-3', profile: { id: 'p-3', full_name: 'LTJG Rafael Del Rosario PN(Res)', role: 'recruiter', created_at: '', updated_at: '' } },
      { id: 'ip-2', user_id: 'p-4', profile: { id: 'p-4', full_name: 'MCPO Virgilio Bautista PN', role: 'panel_member', created_at: '', updated_at: '' } },
    ],
  },
  {
    id: 'iv-002',
    applicant_id: 'app-003',
    stage: 'Final',
    is_final_screening_component: false,
    date_time: '2026-11-28T14:00:00Z',
    venue_or_link: 'Video Conference (Zoom Boardroom)',
    attendance: 'Pending',
    result: 'Pending',
    notes: 'Final board interview for commissioning endorsement.',
    next_step: 'Board recommendation',
    created_at: '2026-11-23T16:00:00Z',
    updated_at: '2026-11-23T16:00:00Z',
    panel_members: [
      { id: 'ip-3', user_id: 'p-1', profile: { id: 'p-1', full_name: 'CDR Ernesto Mendoza PN(GSC)', role: 'admin', created_at: '', updated_at: '' } },
    ],
  },
  {
    id: 'iv-003',
    applicant_id: 'app-007',
    stage: 'Physical Fitness Test',
    is_final_screening_component: true,
    date_time: '2026-11-18T06:00:00Z',
    venue_or_link: 'Navy Oval & Parade Ground, Sangley Point',
    attendance: 'Attended',
    result: 'Passed',
    notes: 'Completed 2-mile run, push-ups, and sit-ups with superior rating.',
    next_step: 'Proceed to Final Board',
    created_at: '2026-11-15T08:00:00Z',
    updated_at: '2026-11-18T09:00:00Z',
  },
  {
    id: 'iv-004',
    applicant_id: 'app-007',
    stage: 'Psych Test',
    is_final_screening_component: true,
    date_time: '2026-11-19T09:00:00Z',
    venue_or_link: 'Naval Medical Clinic Psychological Testing Room',
    attendance: 'Attended',
    result: 'Passed',
    notes: 'Military psychological evaluation test cleared.',
    next_step: 'Final Screening Board',
    created_at: '2026-11-15T08:00:00Z',
    updated_at: '2026-11-19T12:00:00Z',
  },
];

export async function fetchInterviewsData() {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const [ivRes, appRes, personRes] = await Promise.all([
        supabase
          .from('interviews')
          .select('*, panel_members:interview_panel_members(*, profile:user_id(id, full_name, role))')
          .order('date_time', { ascending: true }),
        supabase
          .from('applicants')
          .select('id, applicant_number, full_name, current_recruitment_status, email, contact_number')
          .order('full_name', { ascending: true }),
        supabase.from('lookup_personnel').select('*').eq('is_active', true),
      ]);

      return {
        interviews: (ivRes.data || []) as Interview[],
        applicants: (appRes.data || []) as Applicant[],
        personnel: (personRes.data || INITIAL_PERSONNEL) as LookupPersonnel[],
      };
    } catch {
      // Fallback
    }
  }

  const mem = getMemoryStore();
  return {
    interviews: memoryInterviews,
    applicants: mem.applicants,
    personnel: INITIAL_PERSONNEL,
  };
}

export async function scheduleInterviewAction({
  applicantId,
  stage,
  isFinalScreeningComponent,
  dateTime,
  venueOrLink,
  panelMemberIds,
  notes,
  nextStep,
}: {
  applicantId: string;
  stage: InterviewStage;
  isFinalScreeningComponent: boolean;
  dateTime?: string;
  venueOrLink?: string;
  panelMemberIds?: string[];
  notes?: string;
  nextStep?: string;
}) {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'recruiter';

  if (currentRole !== 'admin' && currentRole !== 'recruiter' && currentRole !== 'panel_member') {
    return { error: 'Access denied: Insufficient permissions.' };
  }

  // Determine Applicant Status Update
  let targetStatus: string | null = null;
  if (stage === 'Initial') targetStatus = 'Initial Interview Scheduled';
  else if (stage === 'Second') targetStatus = 'For Second Interview';
  else if (stage === 'Final') targetStatus = 'For Final Interview';

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();

      // 1. Insert Interview
      const { data: iv, error: ivErr } = await supabase
        .from('interviews')
        .insert({
          applicant_id: applicantId,
          stage,
          is_final_screening_component: isFinalScreeningComponent,
          date_time: dateTime || null,
          venue_or_link: venueOrLink || null,
          attendance: 'Pending',
          result: 'Pending',
          notes: notes || null,
          next_step: nextStep || null,
        })
        .select()
        .single();

      if (ivErr || !iv) return { error: ivErr?.message || 'Failed to schedule' };

      // 2. Link Panel Members
      if (panelMemberIds && panelMemberIds.length > 0) {
        for (const pId of panelMemberIds) {
          await supabase.from('interview_panel_members').insert({
            interview_id: iv.id,
            user_id: pId,
          });
        }
      }

      // 3. Update Applicant Status if applicable
      if (targetStatus) {
        const { data: cur } = await supabase
          .from('applicants')
          .select('current_recruitment_status')
          .eq('id', applicantId)
          .single();

        await supabase
          .from('applicants')
          .update({
            current_recruitment_status: targetStatus,
            next_action: `Attend ${stage} Interview: ${dateTime ? new Date(dateTime).toLocaleDateString() : ''}`,
            last_updated: new Date().toISOString(),
          })
          .eq('id', applicantId);

        await supabase.from('status_history').insert({
          applicant_id: applicantId,
          from_status: cur?.current_recruitment_status || 'For Interview Scheduling',
          to_status: targetStatus,
          reason: `Scheduled for ${stage} Interview on ${dateTime || 'scheduled date'}.`,
          created_at: new Date().toISOString(),
        });
      }

      revalidatePath('/interviews');
      revalidatePath('/applicants');
      revalidatePath(`/applicants/${applicantId}`);
      revalidatePath('/dashboard');
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  // Memory store fallback
  const newIv: Interview = {
    id: `iv-${Date.now()}`,
    applicant_id: applicantId,
    stage,
    is_final_screening_component: isFinalScreeningComponent,
    date_time: dateTime || null,
    venue_or_link: venueOrLink || null,
    attendance: 'Pending',
    result: 'Pending',
    notes: notes || null,
    next_step: nextStep || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  memoryInterviews.unshift(newIv);

  const mem = getMemoryStore();
  const app = mem.applicants.find((a) => a.id === applicantId);
  if (app && targetStatus) {
    const fromStatus = app.current_recruitment_status;
    app.current_recruitment_status = targetStatus;
    app.next_action = `Attend ${stage} Interview: ${dateTime ? new Date(dateTime).toLocaleDateString() : ''}`;
    app.last_updated = new Date().toISOString();

    mem.statusHistory.unshift({
      id: `sh-${Date.now()}`,
      applicant_id: applicantId,
      from_status: fromStatus,
      to_status: targetStatus,
      reason: `Scheduled for ${stage} Interview.`,
      created_at: new Date().toISOString(),
    });
  }

  revalidatePath('/interviews');
  revalidatePath('/applicants');
  revalidatePath(`/applicants/${applicantId}`);
  revalidatePath('/dashboard');
  return { success: true };
}

export async function recordInterviewResultAction({
  interviewId,
  attendance,
  result,
  notes,
  nextStep,
  failReason,
}: {
  interviewId: string;
  attendance: InterviewAttendance;
  result: InterviewResult;
  notes?: string;
  nextStep?: string;
  failReason?: string;
}) {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'recruiter';

  if (currentRole !== 'admin' && currentRole !== 'recruiter' && currentRole !== 'panel_member') {
    return { error: 'Access denied: Insufficient permissions.' };
  }

  if (result === 'Failed' && !failReason?.trim() && !notes?.trim()) {
    return { error: 'A documented reason is mandatory when recording a Failed result.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();

      const { data: iv } = await supabase
        .from('interviews')
        .select('*')
        .eq('id', interviewId)
        .single();

      if (!iv) return { error: 'Interview not found' };

      // Update Interview
      await supabase
        .from('interviews')
        .update({
          attendance,
          result,
          notes: notes || iv.notes,
          next_step: nextStep || iv.next_step,
          updated_at: new Date().toISOString(),
        })
        .eq('id', interviewId);

      // Workflow Transition based on result
      let targetStatus: string | null = null;
      let reasonText = `Interview Result recorded: ${result} (${attendance}).`;

      if (result === 'Passed') {
        if (iv.stage === 'Initial') targetStatus = 'For Second Interview';
        else if (iv.stage === 'Second') targetStatus = 'For Final Interview';
        else if (iv.stage === 'Final' || iv.stage === 'Basic Health Screening') targetStatus = 'For Endorsement';
      } else if (result === 'Failed') {
        targetStatus = 'Not Proceeding';
        reasonText = failReason || notes || `Failed evaluation during ${iv.stage} stage.`;
      }

      if (targetStatus) {
        const { data: app } = await supabase
          .from('applicants')
          .select('current_recruitment_status')
          .eq('id', iv.applicant_id)
          .single();

        await supabase
          .from('applicants')
          .update({
            current_recruitment_status: targetStatus,
            last_updated: new Date().toISOString(),
            is_active: targetStatus !== 'Not Proceeding',
          })
          .eq('id', iv.applicant_id);

        await supabase.from('status_history').insert({
          applicant_id: iv.applicant_id,
          from_status: app?.current_recruitment_status || 'Under Interview',
          to_status: targetStatus,
          reason: reasonText,
          created_at: new Date().toISOString(),
        });
      }

      revalidatePath('/interviews');
      revalidatePath('/applicants');
      revalidatePath(`/applicants/${iv.applicant_id}`);
      revalidatePath('/dashboard');
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  // Memory store fallback
  const iv = memoryInterviews.find((i) => i.id === interviewId);
  if (!iv) return { error: 'Interview not found' };

  iv.attendance = attendance;
  iv.result = result;
  if (notes) iv.notes = notes;
  if (nextStep) iv.next_step = nextStep;
  iv.updated_at = new Date().toISOString();

  let targetStatus: string | null = null;
  let reasonText = `Interview Result: ${result} (${attendance}).`;

  if (result === 'Passed') {
    if (iv.stage === 'Initial') targetStatus = 'For Second Interview';
    else if (iv.stage === 'Second') targetStatus = 'For Final Interview';
    else if (iv.stage === 'Final') targetStatus = 'For Endorsement';
  } else if (result === 'Failed') {
    targetStatus = 'Not Proceeding';
    reasonText = failReason || notes || `Failed during ${iv.stage} stage.`;
  }

  const mem = getMemoryStore();
  const app = mem.applicants.find((a) => a.id === iv.applicant_id);
  if (app && targetStatus) {
    const fromStatus = app.current_recruitment_status;
    app.current_recruitment_status = targetStatus;
    app.last_updated = new Date().toISOString();
    app.is_active = targetStatus !== 'Not Proceeding';

    mem.statusHistory.unshift({
      id: `sh-${Date.now()}`,
      applicant_id: app.id,
      from_status: fromStatus,
      to_status: targetStatus,
      reason: reasonText,
      created_at: new Date().toISOString(),
    });
  }

  revalidatePath('/interviews');
  revalidatePath('/applicants');
  revalidatePath(`/applicants/${iv.applicant_id}`);
  revalidatePath('/dashboard');
  return { success: true };
}

'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, getMemoryStore } from '@/lib/db';
import { CommunicationLog, Applicant } from '@/types';
import { getCurrentStaffRole } from '@/lib/auth';

// Persistent in-memory communication logs for preview
const memoryCommLogs: (CommunicationLog & { applicant?: Applicant })[] = [
  {
    id: 'comm-001',
    applicant_id: 'app-002',
    date_time: '2026-11-23T10:30:00Z',
    channel: 'SMS',
    outcome: 'Sent Schedule Confirmation',
    follow_up_date: '2026-11-25',
    notes: 'Sent formal SMS advisory for Initial Board Interview on Nov 25 at 1000H.',
    created_at: '2026-11-23T10:30:00Z',
    logged_by: { id: 'p-3', full_name: 'LTJG Rafael Del Rosario PN(Res)', role: 'recruiter', created_at: '', updated_at: '' },
  },
  {
    id: 'comm-002',
    applicant_id: 'app-006',
    date_time: '2026-11-20T14:15:00Z',
    channel: 'Call',
    outcome: 'Spoke with Applicant',
    follow_up_date: '2026-12-05',
    notes: 'Informed applicant regarding expired NBI clearance; applicant confirmed obtaining updated certificate next week.',
    created_at: '2026-11-20T14:15:00Z',
    logged_by: { id: 'p-2', full_name: 'LCDR Maria Theresa Santos PN(Res)', role: 'recruiter', created_at: '', updated_at: '' },
  },
  {
    id: 'comm-003',
    applicant_id: 'app-001',
    date_time: '2026-11-22T16:00:00Z',
    channel: 'Email',
    outcome: 'Sent Document Request',
    follow_up_date: '2026-11-26',
    notes: 'Requested copy of Merchant Marine Chief Engineer license certificate.',
    created_at: '2026-11-22T16:00:00Z',
    logged_by: { id: 'p-2', full_name: 'LCDR Maria Theresa Santos PN(Res)', role: 'recruiter', created_at: '', updated_at: '' },
  },
];

export async function fetchCommunicationData() {
  if (!(await getCurrentStaffRole())) throw new Error('Authentication required.');

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const [commRes, appRes] = await Promise.all([
        supabase
          .from('communication_logs')
          .select('*, applicant:applicant_id(*), logged_by:logged_by_id(id, full_name, role)')
          .order('date_time', { ascending: false }),
        supabase
          .from('applicants')
          .select('id, applicant_number, full_name, contact_number, email')
          .order('full_name', { ascending: true }),
      ]);

      return {
        logs: (commRes.data || []) as CommunicationLog[],
        applicants: (appRes.data || []) as Applicant[],
      };
    } catch {
      // Fallback
    }
  }

  const mem = getMemoryStore();
  const enriched = memoryCommLogs.map((c) => ({
    ...c,
    applicant: mem.applicants.find((a) => a.id === c.applicant_id),
  }));

  return {
    logs: enriched,
    applicants: mem.applicants,
  };
}

export async function addCommunicationLogAction({
  applicantId,
  channel,
  outcome,
  followUpDate,
  notes,
}: {
  applicantId: string;
  channel: 'Call' | 'SMS' | 'Email' | 'Messenger';
  outcome: string;
  followUpDate?: string;
  notes?: string;
}) {
  const currentRole = await getCurrentStaffRole();

  if (!currentRole || (currentRole !== 'admin' && currentRole !== 'recruiter')) {
    return { error: 'Access denied: Insufficient permissions to add communication log.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();

      const { data: log, error: logErr } = await supabase
        .from('communication_logs')
        .insert({
          applicant_id: applicantId,
          channel,
          outcome,
          follow_up_date: followUpDate || null,
          notes: notes || null,
          date_time: new Date().toISOString(),
        })
        .select()
        .single();

      if (logErr) return { error: logErr.message };

      if (followUpDate) {
        await supabase
          .from('applicants')
          .update({
            next_action_due_date: followUpDate,
            last_updated: new Date().toISOString(),
          })
          .eq('id', applicantId);
      }

      revalidatePath('/communication');
      revalidatePath(`/applicants/${applicantId}`);
      revalidatePath('/dashboard');
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  // Memory store fallback
  const newLog: CommunicationLog = {
    id: `comm-${Date.now()}`,
    applicant_id: applicantId,
    channel,
    outcome,
    follow_up_date: followUpDate || null,
    notes: notes || null,
    date_time: new Date().toISOString(),
    created_at: new Date().toISOString(),
    logged_by: {
      id: 'current-user',
      full_name: 'Recruitment Officer',
      role: currentRole,
      created_at: '',
      updated_at: '',
    },
  };

  memoryCommLogs.unshift(newLog);

  if (followUpDate) {
    const mem = getMemoryStore();
    const app = mem.applicants.find((a) => a.id === applicantId);
    if (app) {
      app.next_action_due_date = followUpDate;
      app.last_updated = new Date().toISOString();
    }
  }

  revalidatePath('/communication');
  revalidatePath(`/applicants/${applicantId}`);
  revalidatePath('/dashboard');
  return { success: true };
}

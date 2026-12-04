'use server';

import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, getMemoryStore } from '@/lib/db';
import { Applicant } from '@/types';
import { INITIAL_LOOKUP_STATUSES } from '@/lib/mock-data';
import { getCurrentStaffRole } from '@/lib/auth';

export interface DashboardMetrics {
  totalApplicants: number;
  newThisWeek: number;
  forScreening: number;
  interviewsScheduled: number;
  shortlisted: number;
  completed: number;
  pipelineStats: { label: string; count: number; category: string; color: string }[];
  provinceStats: { province: string; count: number; percentage: number }[];
  needsAttention: {
    applicant: Applicant;
    type: 'overdue_followup' | 'stuck_in_status' | 'unscheduled_interview';
    reason: string;
    daysCount: number;
  }[];
}

export async function fetchDashboardMetrics(): Promise<DashboardMetrics> {
  if (!(await getCurrentStaffRole())) throw new Error('Authentication required.');

  let applicants: Applicant[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from('applicants')
        .select('*')
        .order('date_applied', { ascending: false });

      if (!error && data) {
        applicants = data as Applicant[];
      }
    } catch {
      // Fallback
    }
  }

  if (applicants.length === 0) {
    applicants = [...getMemoryStore().applicants];
  }

  const now = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 86400000).toISOString();
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Stat Cards
  const totalApplicants = applicants.length;
  const newThisWeek = applicants.filter((a) => a.date_applied >= sevenDaysAgo).length;
  const forScreening = applicants.filter(
    (a) => a.current_recruitment_status === 'For Screening' || a.current_recruitment_status === 'New Application'
  ).length;
  const interviewsScheduled = applicants.filter((a) =>
    a.current_recruitment_status.toLowerCase().includes('interview')
  ).length;
  const shortlisted = applicants.filter(
    (a) => a.current_recruitment_status === 'Shortlisted'
  ).length;
  const completed = applicants.filter(
    (a) =>
      a.current_recruitment_status === 'Process Completed' ||
      a.current_recruitment_status === 'For Endorsement'
  ).length;

  // 2. Pipeline Chart (count per status)
  const pipelineStats = INITIAL_LOOKUP_STATUSES.map((status) => {
    const count = applicants.filter((a) => a.current_recruitment_status === status.label).length;
    return {
      label: status.label,
      count,
      category: status.category,
      color: status.badge_color,
    };
  });

  // 3. Applicants by Province (Top provinces)
  const provinceMap: Record<string, number> = {};
  applicants.forEach((a) => {
    const p = a.province_city.split('(')[0].trim();
    provinceMap[p] = (provinceMap[p] || 0) + 1;
  });

  const provinceStats = Object.entries(provinceMap)
    .map(([province, count]) => ({
      province,
      count,
      percentage: totalApplicants > 0 ? Math.round((count / totalApplicants) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 7);

  // 4. "Needs Attention" List
  const needsAttention: DashboardMetrics['needsAttention'] = [];

  applicants.forEach((app) => {
    // Condition A: Overdue next action due date
    if (app.next_action_due_date && app.next_action_due_date < todayStr && app.is_active) {
      const diffDays = Math.ceil(
        (now - new Date(app.next_action_due_date).getTime()) / 86400000
      );
      needsAttention.push({
        applicant: app,
        type: 'overdue_followup',
        reason: `Action overdue: "${app.next_action || 'Follow-up'}" was due ${diffDays} day(s) ago`,
        daysCount: diffDays,
      });
      return;
    }

    // Condition B: Stuck in status > 7 days
    if (
      app.is_active &&
      app.current_recruitment_status !== 'Process Completed' &&
      app.current_recruitment_status !== 'Not Proceeding'
    ) {
      const diffDays = Math.ceil(
        (now - new Date(app.last_updated).getTime()) / 86400000
      );
      if (diffDays > 7) {
        needsAttention.push({
          applicant: app,
          type: 'stuck_in_status',
          reason: `Stuck in "${app.current_recruitment_status}" for ${diffDays} days without update`,
          daysCount: diffDays,
        });
        return;
      }
    }

    // Condition C: In "For Interview Scheduling"
    if (app.current_recruitment_status === 'For Interview Scheduling') {
      const diffDays = Math.ceil(
        (now - new Date(app.last_updated).getTime()) / 86400000
      );
      needsAttention.push({
        applicant: app,
        type: 'unscheduled_interview',
        reason: 'Shortlisted candidate pending board interview scheduling',
        daysCount: diffDays,
      });
    }
  });

  // Sort needs attention by urgency
  needsAttention.sort((a, b) => b.daysCount - a.daysCount);

  return {
    totalApplicants,
    newThisWeek,
    forScreening,
    interviewsScheduled,
    shortlisted,
    completed,
    pipelineStats,
    provinceStats,
    needsAttention: needsAttention.slice(0, 6),
  };
}

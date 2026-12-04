import React from 'react';
import { redirect } from 'next/navigation';
import DashboardShell from './DashboardShell';
import { getMemoryStore, isSupabaseConfigured } from '@/lib/db';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCurrentStaffRole } from '@/lib/auth';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  let newCount = 0;
  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { count } = await supabase
        .from('applicants')
        .select('*', { count: 'exact', head: true })
        .eq('current_recruitment_status', 'New Application');
      newCount = count || 0;
    } catch {
      // Fallback
    }
  } else {
    newCount = getMemoryStore().applicants.filter(
      (a) => a.current_recruitment_status === 'New Application'
    ).length;
  }

  return (
    <DashboardShell currentRole={currentRole} newCount={newCount}>
      {children}
    </DashboardShell>
  );
}

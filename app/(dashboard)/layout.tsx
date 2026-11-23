import React from 'react';
import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import DashboardShell from './DashboardShell';
import { getMemoryStore, isSupabaseConfigured } from '@/lib/db';
import { createAdminClient } from '@/lib/supabase/admin';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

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

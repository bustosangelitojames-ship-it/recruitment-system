import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { fetchApplicantById } from '../actions';
import ApplicantDetailClient from './ApplicantDetailClient';
import { INITIAL_PERSONNEL } from '@/lib/mock-data';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/db';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Applicant Details | Navy Reserve Recruitment Tracker',
};

export default async function ApplicantDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  const data = await fetchApplicantById(params.id);
  if (!data) {
    notFound();
  }

  let personnel = INITIAL_PERSONNEL;
  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data: pData } = await supabase
        .from('lookup_personnel')
        .select('*')
        .eq('is_active', true);
      if (pData) personnel = pData;
    } catch {
      // Fallback
    }
  }

  return (
    <ApplicantDetailClient
      applicant={data.applicant}
      application={data.application}
      screening={data.screening}
      interviews={data.interviews}
      communicationLogs={data.communicationLogs}
      statusHistory={data.statusHistory}
      personnel={personnel}
      currentRole={currentRole}
    />
  );
}

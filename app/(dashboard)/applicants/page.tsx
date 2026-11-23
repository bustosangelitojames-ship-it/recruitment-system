import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { fetchApplicants } from './actions';
import ApplicantsClient from './ApplicantsClient';
import {
  INITIAL_PROVINCES,
  INITIAL_SKILLS,
  INITIAL_PERSONNEL,
} from '@/lib/mock-data';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/db';

export const metadata = {
  title: 'Applicants Registry | Navy Reserve Recruitment Tracker',
};

export default async function ApplicantsPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  const applicants = await fetchApplicants();

  let provinces = INITIAL_PROVINCES;
  let skills = INITIAL_SKILLS;
  let personnel = INITIAL_PERSONNEL;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const [provRes, skillRes, personRes] = await Promise.all([
        supabase.from('lookup_provinces').select('*').order('name'),
        supabase.from('lookup_skills').select('*').order('name'),
        supabase.from('lookup_personnel').select('*').eq('is_active', true),
      ]);
      if (provRes.data) provinces = provRes.data;
      if (skillRes.data) skills = skillRes.data;
      if (personRes.data) personnel = personRes.data;
    } catch {
      // Fallback to initial
    }
  }

  return (
    <ApplicantsClient
      initialApplicants={applicants}
      provinces={provinces}
      skills={skills}
      personnel={personnel}
      currentRole={currentRole}
    />
  );
}

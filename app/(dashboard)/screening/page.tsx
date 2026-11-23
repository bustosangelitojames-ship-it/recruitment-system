import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { fetchScreeningData } from './actions';
import ScreeningClient from './ScreeningClient';

export const metadata = {
  title: 'Screening Module | Navy Reserve Recruitment Tracker',
};

export default async function ScreeningPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  const { queue, criteria } = await fetchScreeningData();

  return (
    <ScreeningClient
      initialQueue={queue}
      criteria={criteria}
      currentRole={currentRole}
    />
  );
}

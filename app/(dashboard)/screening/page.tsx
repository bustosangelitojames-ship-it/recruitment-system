import { redirect } from 'next/navigation';
import { fetchScreeningData } from './actions';
import ScreeningClient from './ScreeningClient';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Screening Module | Navy Reserve Recruitment Tracker',
};

export default async function ScreeningPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  const { queue, criteria } = await fetchScreeningData();

  return (
    <ScreeningClient
      initialQueue={queue}
      criteria={criteria}
      currentRole={currentRole}
    />
  );
}

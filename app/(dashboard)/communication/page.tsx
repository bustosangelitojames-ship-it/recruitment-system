import { redirect } from 'next/navigation';
import { fetchCommunicationData } from './actions';
import CommunicationClient from './CommunicationClient';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Communication Log | Navy Reserve Recruitment Tracker',
};

export default async function CommunicationPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  const { logs, applicants } = await fetchCommunicationData();

  return (
    <CommunicationClient
      initialLogs={logs}
      applicants={applicants}
      currentRole={currentRole}
    />
  );
}

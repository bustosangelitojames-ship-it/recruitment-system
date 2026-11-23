import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { fetchCommunicationData } from './actions';
import CommunicationClient from './CommunicationClient';

export const metadata = {
  title: 'Communication Log | Navy Reserve Recruitment Tracker',
};

export default async function CommunicationPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  const { logs, applicants } = await fetchCommunicationData();

  return (
    <CommunicationClient
      initialLogs={logs}
      applicants={applicants}
      currentRole={currentRole}
    />
  );
}

import { redirect } from 'next/navigation';
import { fetchRawApplications } from './actions';
import ApplicationsClient from './ApplicationsClient';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Raw Applications | Navy Reserve Recruitment Tracker',
};

export default async function ApplicationsPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  const applications = await fetchRawApplications();

  return (
    <ApplicationsClient
      initialApplications={applications}
      currentRole={currentRole}
    />
  );
}

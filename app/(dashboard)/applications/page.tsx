import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { fetchRawApplications } from './actions';
import ApplicationsClient from './ApplicationsClient';

export const metadata = {
  title: 'Raw Applications | Navy Reserve Recruitment Tracker',
};

export default async function ApplicationsPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  const applications = await fetchRawApplications();

  return (
    <ApplicationsClient
      initialApplications={applications}
      currentRole={currentRole}
    />
  );
}

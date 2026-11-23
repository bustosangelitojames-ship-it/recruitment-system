import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { fetchDashboardMetrics } from './actions';
import DashboardClient from './DashboardClient';

export const metadata = {
  title: 'Dashboard | Navy Reserve Recruitment Tracker',
};

export default async function DashboardPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  const metrics = await fetchDashboardMetrics();

  return <DashboardClient metrics={metrics} currentRole={currentRole} />;
}

import { redirect } from 'next/navigation';
import { fetchDashboardMetrics } from './actions';
import DashboardClient from './DashboardClient';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Dashboard | Navy Reserve Recruitment Tracker',
};

export default async function DashboardPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  const metrics = await fetchDashboardMetrics();

  return <DashboardClient metrics={metrics} currentRole={currentRole} />;
}

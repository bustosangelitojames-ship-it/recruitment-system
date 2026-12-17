import { redirect } from 'next/navigation';
import { getCurrentStaffRole } from '@/lib/auth';
import { fetchAuthAuditLogs } from '@/lib/audit';
import AuditLogClient from './AuditLogClient';

export const metadata = {
  title: 'Audit Log Report | Recruitment & Selection Tracker',
};

export default async function AuditLogPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');
  if (currentRole !== 'admin') redirect('/dashboard');

  const logs = await fetchAuthAuditLogs();
  return <AuditLogClient initialLogs={logs} />;
}

'use server';

import { fetchAuthAuditLogs } from '@/lib/audit';
import { getCurrentStaffRole } from '@/lib/auth';

export async function fetchAuditLogReport() {
  if ((await getCurrentStaffRole()) !== 'admin') {
    throw new Error('Access denied.');
  }
  return fetchAuthAuditLogs();
}

import 'server-only';

import { headers } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/db';
import { AuthAuditLog } from '@/types';

const memoryAuthAuditLogs: AuthAuditLog[] = [];

function getHeaderValue(headerList: Headers, names: string[]) {
  for (const name of names) {
    const value = headerList.get(name);
    if (value) return value.split(',')[0].trim();
  }
  return null;
}

function parseBrowser(userAgent: string) {
  if (/EdgA?\//i.test(userAgent)) return 'Microsoft Edge';
  if (/OPR\/|Opera/i.test(userAgent)) return 'Opera';
  if (/Firefox\//i.test(userAgent)) return 'Firefox';
  if (/Chrome\//i.test(userAgent) && !/Chromium/i.test(userAgent)) return 'Chrome';
  if (/Safari\//i.test(userAgent) && /Version\//i.test(userAgent)) return 'Safari';
  if (/SamsungBrowser/i.test(userAgent)) return 'Samsung Internet';
  if (/MSIE|Trident/i.test(userAgent)) return 'Internet Explorer';
  return 'Unknown';
}

function parseDevice(userAgent: string) {
  if (/iPad|Tablet|PlayBook/i.test(userAgent)) return 'Tablet';
  if (/Mobile|Android|iPhone|iPod/i.test(userAgent)) return 'Mobile';
  return 'Desktop';
}

export function getAuthRequestMetadata() {
  const headerList = headers();
  const userAgent = headerList.get('user-agent') || '';
  const ipAddress =
    getHeaderValue(headerList, ['cf-connecting-ip', 'x-forwarded-for', 'x-real-ip']) ||
    'Unknown';

  const country =
    getHeaderValue(headerList, ['x-vercel-ip-country', 'cf-ipcountry']) ||
    getHeaderValue(headerList, ['x-country']) ||
    null;
  const region =
    getHeaderValue(headerList, ['x-vercel-ip-country-region', 'cf-region']) ||
    null;
  const city =
    getHeaderValue(headerList, ['x-vercel-ip-city', 'cf-ipcity']) ||
    null;
  const locationParts = [city, region, country].filter((value): value is string =>
    Boolean(value)
  );

  return {
    ipAddress,
    browser: parseBrowser(userAgent),
    device: parseDevice(userAgent),
    location: locationParts.length ? locationParts.join(', ') : 'Unknown',
    userAgent,
  };
}

export async function recordAuthAuditEvent(
  event: 'LOGIN' | 'LOGOUT',
  identity?: { id?: string | null; email?: string | null; name?: string | null }
) {
  const metadata = getAuthRequestMetadata();
  const row: AuthAuditLog = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    event,
    staff_id: identity?.id || null,
    staff_email: identity?.email || null,
    staff_name: identity?.name || null,
    ip_address: metadata.ipAddress,
    browser: metadata.browser,
    device: metadata.device,
    location: metadata.location,
    user_agent: metadata.userAgent,
    created_at: new Date().toISOString(),
  };

  memoryAuthAuditLogs.unshift(row);
  if (memoryAuthAuditLogs.length > 500) memoryAuthAuditLogs.pop();

  if (isSupabaseConfigured()) {
    try {
      await createAdminClient()
        .from('auth_audit_logs')
        .insert({
          event,
          staff_id: identity?.id || null,
          staff_email: identity?.email || null,
          staff_name: identity?.name || null,
          ip_address: metadata.ipAddress,
          browser: metadata.browser,
          device: metadata.device,
          location: metadata.location,
          user_agent: metadata.userAgent,
        });
    } catch {
      // The in-memory fallback keeps the report usable in local/demo mode.
    }
  }

  return row;
}

export async function fetchAuthAuditLogs(): Promise<AuthAuditLog[]> {
  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await createAdminClient()
        .from('auth_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500);
      if (!error && data) return data as AuthAuditLog[];
    } catch {
      // Fall through to demo records.
    }
  }
  return [...memoryAuthAuditLogs];
}

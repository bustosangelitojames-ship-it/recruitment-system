'use client';

import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Download,
  Search,
  LogIn,
  LogOut,
  Monitor,
  Smartphone,
  Tablet,
  MapPin,
} from 'lucide-react';
import { AuthAuditLog } from '@/types';

export default function AuditLogClient({
  initialLogs,
}: {
  initialLogs: AuthAuditLog[];
}) {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<'ALL' | 'LOGIN' | 'LOGOUT'>('ALL');

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return initialLogs.filter((log) => {
      if (eventFilter !== 'ALL' && log.event !== eventFilter) return false;
      if (!query) return true;
      return [
        log.staff_name,
        log.staff_email,
        log.ip_address,
        log.browser,
        log.device,
        log.location,
        log.event,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [initialLogs, eventFilter, search]);

  const exportCsv = () => {
    const headers = [
      'Date/Time',
      'Indicator',
      'Staff Name',
      'Staff Email',
      'IP Address',
      'Browser',
      'Device',
      'Location',
    ];
    const escape = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((log) =>
      [
        log.created_at,
        log.event,
        log.staff_name,
        log.staff_email,
        log.ip_address,
        log.browser,
        log.device,
        log.location,
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.map(escape).join(','), ...rows].join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.download = `audit-log-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const formatDateTime = (value: string) =>
    new Intl.DateTimeFormat('en-PH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));

  const DeviceIcon = ({ device }: { device?: string | null }) => {
    if (device === 'Mobile') return <Smartphone className="w-3.5 h-3.5" />;
    if (device === 'Tablet') return <Tablet className="w-3.5 h-3.5" />;
    return <Monitor className="w-3.5 h-3.5" />;
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-navy-800" />
            Audit Log Report
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Staff login and logout activity with connection details.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-bold hover:bg-navy-800"
        >
          <Download className="w-4 h-4 mr-2" />
          Export CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search staff, IP, browser, or location..."
            className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 text-xs"
          />
        </div>
        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value as 'ALL' | 'LOGIN' | 'LOGOUT')}
          className="px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold"
        >
          <option value="ALL">All Activity</option>
          <option value="LOGIN">Login Only</option>
          <option value="LOGOUT">Logout Only</option>
        </select>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Date / Time</th>
                <th className="px-4 py-3">Indicator</th>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">IP Address</th>
                <th className="px-4 py-3">Browser</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                    {formatDateTime(log.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-bold ${
                        log.event === 'LOGIN'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {log.event === 'LOGIN' ? (
                        <LogIn className="w-3 h-3" />
                      ) : (
                        <LogOut className="w-3 h-3" />
                      )}
                      {log.event}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{log.staff_name || 'Unknown Staff'}</div>
                    <div className="text-[10px] text-slate-500">{log.staff_email || '—'}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-700">{log.ip_address || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">{log.browser || '—'}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <DeviceIcon device={log.device} />
                      {log.device || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {log.location || '—'}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No audit activity found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

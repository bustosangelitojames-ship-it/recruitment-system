'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Lock,
  Download,
  Upload,
  Search,
  Eye,
  CheckCircle2,
  AlertCircle,
  X,
  FileCode,
  Shield,
  Clock,
} from 'lucide-react';
import { Application, UserRole } from '@/types';
import { formatDate } from '@/lib/utils';
import { importLegacyGoogleFormsCSV } from './actions';

interface ApplicationsClientProps {
  initialApplications: Application[];
  currentRole: UserRole;
}

export default function ApplicationsClient({
  initialApplications,
  currentRole,
}: ApplicationsClientProps) {
  const [applications, setApplications] = useState<Application[]>(initialApplications);
  const [search, setSearch] = useState('');
  const [inspectApp, setInspectApp] = useState<Application | null>(null);

  // Import Modal State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success?: boolean;
    message?: string;
    error?: string;
  } | null>(null);

  // Search Filter
  const filtered = applications.filter((app) => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    const name = app.applicant?.full_name?.toLowerCase() || '';
    const num = app.applicant?.applicant_number?.toLowerCase() || '';
    const email = app.applicant?.email?.toLowerCase() || '';
    const ip = app.ip_hash.toLowerCase();
    return name.includes(q) || num.includes(q) || email.includes(q) || ip.includes(q);
  });

  // Export to CSV
  const handleExportCSV = () => {
    const headers = [
      'Submission ID',
      'Submitted At',
      'Applicant ID',
      'Full Name',
      'Email',
      'Contact Number',
      'Consent Given',
      'Consent Version',
      'IP Hash',
      'Raw JSON Data',
    ];

    const rows = filtered.map((app) => [
      app.id,
      app.submitted_at,
      app.applicant?.applicant_number || '',
      `"${(app.applicant?.full_name || '').replace(/"/g, '""')}"`,
      app.applicant?.email || '',
      app.applicant?.contact_number || '',
      app.consent_given ? 'YES' : 'NO',
      app.consent_text_version,
      app.ip_hash,
      `"${JSON.stringify(app.raw_data).replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Navy_Reserve_Raw_Submissions_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle CSV Import Submit
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;

    setIsImporting(true);
    setImportResult(null);

    try {
      const res = await importLegacyGoogleFormsCSV(csvText);
      setImportResult(res);
      if (res.success) {
        window.location.reload();
      }
    } catch {
      setImportResult({ error: 'Failed to process import.' });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
            <FileText className="w-6 h-6 text-navy-800" />
            Applications (Raw Submissions)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable legal snapshots preserved under Republic Act 10173 and military archiving rules.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {currentRole === 'admin' && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-colors"
            >
              <Upload className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
              Import Google Form CSV
            </button>
          )}

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-2xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-gold-400" />
            Export Raw Submissions (CSV)
          </button>
        </div>
      </div>

      {/* Security & Immutability Notice Banner */}
      <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-start space-x-3 text-xs">
        <Lock className="w-5 h-5 text-navy-800 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-navy-950">
            Read-Only Immutable Audit Snapshot
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            Every online submission automatically creates a permanent, unalterable jsonb record capturing the applicant’s exact submitted inputs, IP hash, and consent agreement. These records can never be edited or deleted from the tracker. Any corrections made by recruitment staff are tracked on the active Applicant record and logged in the audit trail.
          </p>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search raw submissions by applicant name, OAN-2027-XXXX, email, or IP hash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy-900"
          />
        </div>
        {search && (
          <button
            onClick={() => setSearch('')}
            className="text-xs text-navy-700 hover:underline font-semibold px-2"
          >
            Clear
          </button>
        )}
      </div>

      {/* Raw Applications Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Submission Timestamp</th>
                <th className="px-4 py-3">Applicant & ID</th>
                <th className="px-4 py-3">Consent & Version</th>
                <th className="px-4 py-3">IP Hash</th>
                <th className="px-4 py-3">Documents</th>
                <th className="px-4 py-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No raw application records found matching search.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                    {/* Timestamp */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {formatDate(app.submitted_at)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(app.submitted_at).toLocaleTimeString('en-PH')}
                      </div>
                    </td>

                    {/* Applicant */}
                    <td className="px-4 py-3">
                      <div className="font-bold text-navy-950">
                        {app.applicant?.full_name || 'Anonymous Submission'}
                      </div>
                      <div className="text-[11px] font-mono text-navy-700">
                        {app.applicant ? (
                          <Link
                            href={`/applicants/${app.applicant.id}`}
                            className="hover:underline"
                          >
                            {app.applicant.applicant_number}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </div>
                    </td>

                    {/* Consent */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                        <CheckCircle2 className="w-3 h-3 mr-1 text-emerald-600" />
                        {app.consent_text_version}
                      </span>
                    </td>

                    {/* IP Hash */}
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600 truncate max-w-[120px]">
                      {app.ip_hash.substring(0, 14)}...
                    </td>

                    {/* Files */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {app.files && app.files.length > 0 ? (
                        <div className="flex items-center gap-1.5">
                          {app.files.map((f) => (
                            <a
                              key={f.id}
                              href={f.signed_url || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded border border-slate-200 hover:border-gold-500 hover:bg-gold-50 text-[10px] font-semibold text-navy-900 flex items-center gap-1"
                              title={f.file_name}
                            >
                              <Download className="w-2.5 h-2.5" />
                              <span className="truncate max-w-[100px]">{f.file_name}</span>
                            </a>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px]">No files</span>
                      )}
                    </td>

                    {/* Action */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setInspectApp(app)}
                        className="inline-flex items-center px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        View JSON
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* JSON Inspector Modal */}
      {inspectApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b-2 border-gold-500">
              <div className="flex items-center space-x-2">
                <FileCode className="w-5 h-5 text-gold-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Raw Submission Snapshot ({inspectApp.applicant?.applicant_number || inspectApp.id})
                  </h3>
                  <div className="text-[10px] text-slate-300">
                    Recorded {formatDate(inspectApp.submitted_at, true)}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setInspectApp(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex-1 overflow-y-auto space-y-4">
              <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl text-xs font-mono overflow-x-auto">
                <pre>{JSON.stringify(inspectApp.raw_data, null, 2)}</pre>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 space-y-1">
                <div>
                  <strong>Snapshot ID:</strong> {inspectApp.id}
                </div>
                <div>
                  <strong>Consent Record:</strong> Consented ({inspectApp.consent_text_version})
                </div>
                <div>
                  <strong>Cryptographic IP Hash:</strong> {inspectApp.ip_hash}
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setInspectApp(null)}
                className="px-4 py-2 bg-navy-900 text-white text-xs font-bold rounded-lg hover:bg-navy-800"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legacy CSV Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
            <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b-2 border-gold-500">
              <div className="flex items-center space-x-2">
                <Upload className="w-5 h-5 text-gold-400" />
                <h3 className="text-sm font-bold text-white">Import Legacy Google Form Data</h3>
              </div>
              <button
                onClick={() => {
                  setIsImportModalOpen(false);
                  setImportResult(null);
                }}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Paste the CSV contents from your legacy recruitment Google Form. Duplicate protection automatically matches existing records by email and full name to avoid duplicates.
              </p>

              {importResult?.error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <span>{importResult.error}</span>
                </div>
              )}

              {importResult?.success && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>{importResult.message}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  CSV Data Content
                </label>
                <textarea
                  required
                  rows={8}
                  placeholder={`Timestamp,Full Name,Contact Number,Email Address,Province / City,Profession,Skills,Experience,Availability\n2026-10-01 09:00:00,Juan Carlos Mendoza,09171112222,juan.mendoza@example.ph,Cavite,Civil Engineer,Mechanical Engineering,5 years construction,Weekends`}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full p-3 font-mono text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy-900"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsImportModalOpen(false);
                    setImportResult(null);
                  }}
                  disabled={isImporting}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isImporting || !csvText.trim()}
                  className="px-5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow disabled:opacity-50"
                >
                  {isImporting ? 'Importing...' : 'Run Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

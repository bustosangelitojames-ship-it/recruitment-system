'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Filter,
  Download,
  LayoutGrid,
  Table as TableIcon,
  ChevronRight,
  MoreVertical,
  ArrowUpDown,
  Clock,
  Shield,
  ExternalLink,
  Edit3,
} from 'lucide-react';
import { Applicant, LookupProvince, LookupSkill, LookupPersonnel, UserRole } from '@/types';
import { getStatusColor, formatDate } from '@/lib/utils';
import StatusChangeModal from '@/components/applicants/StatusChangeModal';
import { INITIAL_LOOKUP_STATUSES } from '@/lib/mock-data';

interface ApplicantsClientProps {
  initialApplicants: Applicant[];
  provinces: LookupProvince[];
  skills: LookupSkill[];
  personnel: LookupPersonnel[];
  currentRole: UserRole;
}

export default function ApplicantsClient({
  initialApplicants,
  provinces,
  skills,
  personnel,
  currentRole,
}: ApplicantsClientProps) {
  const [applicants, setApplicants] = useState<Applicant[]>(initialApplicants);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedProvince, setSelectedProvince] = useState('all');
  const [selectedSkill, setSelectedSkill] = useState('all');
  const [selectedReviewer, setSelectedReviewer] = useState('all');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [sortField, setSortField] = useState<'date_applied' | 'full_name' | 'applicant_number'>('date_applied');
  const [sortAsc, setSortAsc] = useState(false);

  // Status Change Modal State
  const [modalApplicant, setModalApplicant] = useState<Applicant | null>(null);

  // Filtered & Sorted Applicants
  const filteredApplicants = useMemo(() => {
    return applicants
      .filter((a) => {
        if (selectedStatus !== 'all' && a.current_recruitment_status !== selectedStatus) return false;
        if (selectedProvince !== 'all' && a.province_city !== selectedProvince) return false;
        if (selectedReviewer !== 'all' && a.assigned_reviewer_id !== selectedReviewer) return false;
        if (
          selectedSkill !== 'all' &&
          !a.skills_specialization?.some((s) => s.toLowerCase().includes(selectedSkill.toLowerCase()))
        ) {
          return false;
        }
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const matches =
            a.full_name.toLowerCase().includes(q) ||
            a.applicant_number.toLowerCase().includes(q) ||
            a.email.toLowerCase().includes(q) ||
            a.current_profession.toLowerCase().includes(q);
          if (!matches) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];
        if (valA < valB) return sortAsc ? -1 : 1;
        if (valA > valB) return sortAsc ? 1 : -1;
        return 0;
      });
  }, [
    applicants,
    search,
    selectedStatus,
    selectedProvince,
    selectedSkill,
    selectedReviewer,
    sortField,
    sortAsc,
  ]);

  // Export Filtered to CSV
  const handleExportCSV = () => {
    const headers = [
      'Applicant ID',
      'Date Applied',
      'Full Name',
      'Contact Number',
      'Email',
      'Province / City',
      'Current Profession',
      'Skills',
      'Availability',
      'Eligibility Status',
      'Recruitment Status',
      'Next Action',
      'Next Action Due Date',
      'Remarks',
    ];

    const rows = filteredApplicants.map((a) => [
      a.applicant_number,
      a.date_applied,
      `"${a.full_name.replace(/"/g, '""')}"`,
      a.contact_number,
      a.email,
      `"${a.province_city.replace(/"/g, '""')}"`,
      `"${a.current_profession.replace(/"/g, '""')}"`,
      `"${(a.skills_specialization || []).join('; ').replace(/"/g, '""')}"`,
      a.availability,
      a.eligibility_status,
      a.current_recruitment_status,
      `"${(a.next_action || '').replace(/"/g, '""')}"`,
      a.next_action_due_date || '',
      `"${(a.remarks || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `Navy_Reserve_Applicants_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Kanban Columns Definition
  const kanbanColumns = [
    {
      id: 'screening',
      title: '1. New & Screening',
      statuses: ['New Application', 'For Screening', 'For Clarification'],
      color: 'border-blue-500',
    },
    {
      id: 'interviews',
      title: '2. Interviews & Boards',
      statuses: [
        'Shortlisted',
        'For Interview Scheduling',
        'Initial Interview Scheduled',
        'For Second Interview',
        'For Final Interview',
      ],
      color: 'border-indigo-500',
    },
    {
      id: 'endorsement',
      title: '3. Endorsement & Passed',
      statuses: ['For Endorsement', 'Process Completed'],
      color: 'border-emerald-500',
    },
    {
      id: 'hold_terminal',
      title: '4. Hold & Not Proceeding',
      statuses: ['On Hold', 'Not Proceeding', 'Withdrawn'],
      color: 'border-amber-500',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
            <Users className="w-6 h-6 text-navy-800" />
            Applicants Master Registry
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Total of {filteredApplicants.length} applicants matching active filters.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {/* View Toggle */}
          <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg border border-slate-300">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md text-xs font-semibold flex items-center gap-1 ${
                viewMode === 'table' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-md text-xs font-semibold flex items-center gap-1 ${
                viewMode === 'kanban' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kanban</span>
            </button>
          </div>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs transition-colors"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-slate-500" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by full name, OAN-2027-XXXX, email, or profession..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy-900"
            />
          </div>

          {/* Quick Clear */}
          {(search ||
            selectedStatus !== 'all' ||
            selectedProvince !== 'all' ||
            selectedSkill !== 'all' ||
            selectedReviewer !== 'all') && (
            <button
              onClick={() => {
                setSearch('');
                setSelectedStatus('all');
                setSelectedProvince('all');
                setSelectedSkill('all');
                setSelectedReviewer('all');
              }}
              className="text-xs text-navy-700 hover:text-navy-900 font-semibold whitespace-nowrap px-2"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
              Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-navy-900"
            >
              <option value="all">All Recruitment Statuses</option>
              {INITIAL_LOOKUP_STATUSES.map((s) => (
                <option key={s.id} value={s.label}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
              Province / Region
            </label>
            <select
              value={selectedProvince}
              onChange={(e) => setSelectedProvince(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-navy-900 truncate"
            >
              <option value="all">All Provinces & Cities</option>
              {provinces.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
              Skill
            </label>
            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-navy-900 truncate"
            >
              <option value="all">All Skills & Specializations</option>
              {skills.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
              Reviewer
            </label>
            <select
              value={selectedReviewer}
              onChange={(e) => setSelectedReviewer(e.target.value)}
              className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-navy-900 truncate"
            >
              <option value="all">All Reviewers</option>
              {personnel.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ---------------- TABLE VIEW ---------------- */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-navy-900"
                    onClick={() => {
                      setSortField('applicant_number');
                      setSortAsc(!sortAsc);
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Applicant ID <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-navy-900"
                    onClick={() => {
                      setSortField('full_name');
                      setSortAsc(!sortAsc);
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Full Name <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3">Location & Profession</th>
                  <th className="px-4 py-3">Skills</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Next Action</th>
                  <th
                    className="px-4 py-3 cursor-pointer hover:text-navy-900"
                    onClick={() => {
                      setSortField('date_applied');
                      setSortAsc(!sortAsc);
                    }}
                  >
                    <div className="flex items-center gap-1">
                      Applied <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredApplicants.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      No applicants found matching the selected search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredApplicants.map((applicant) => {
                    const statusColor = getStatusColor(applicant.current_recruitment_status);
                    const canEditStatus = currentRole === 'admin' || currentRole === 'recruiter';

                    return (
                      <tr
                        key={applicant.id}
                        className="hover:bg-slate-50 transition-colors group"
                      >
                        {/* ID */}
                        <td className="px-4 py-3 font-mono font-bold text-navy-900 whitespace-nowrap">
                          <Link
                            href={`/applicants/${applicant.id}`}
                            className="hover:underline text-navy-900 hover:text-gold-600"
                          >
                            {applicant.applicant_number}
                          </Link>
                        </td>

                        {/* Full Name & Contact */}
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{applicant.full_name}</div>
                          <div className="text-[11px] text-slate-500">{applicant.email}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {applicant.contact_number}
                          </div>
                        </td>

                        {/* Province & Profession */}
                        <td className="px-4 py-3">
                          <div className="text-slate-800 font-medium">
                            {applicant.current_profession}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">
                            {applicant.province_city}
                          </div>
                        </td>

                        {/* Skills */}
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {applicant.skills_specialization?.slice(0, 2).map((s, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium truncate max-w-[140px]"
                              >
                                {s}
                              </span>
                            ))}
                            {applicant.skills_specialization &&
                              applicant.skills_specialization.length > 2 && (
                                <span className="text-[10px] text-slate-400">
                                  +{applicant.skills_specialization.length - 2}
                                </span>
                              )}
                          </div>
                        </td>

                        {/* Status Badge */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${statusColor.bg} ${statusColor.text} ${statusColor.border}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full mr-1 ${statusColor.dot}`} />
                            {applicant.current_recruitment_status}
                          </span>
                        </td>

                        {/* Next Action */}
                        <td className="px-4 py-3 max-w-xs">
                          {applicant.next_action ? (
                            <div>
                              <div className="text-slate-800 font-medium truncate">
                                {applicant.next_action}
                              </div>
                              {applicant.next_action_due_date && (
                                <div className="text-[10px] text-slate-400 flex items-center gap-1">
                                  <Clock className="w-2.5 h-2.5" /> Due:{' '}
                                  {formatDate(applicant.next_action_due_date)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        {/* Applied Date */}
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                          {formatDate(applicant.date_applied)}
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {canEditStatus && (
                              <button
                                type="button"
                                onClick={() => setModalApplicant(applicant)}
                                className="px-2 py-1 rounded border border-slate-200 hover:border-gold-500 hover:bg-gold-50 text-[11px] font-bold text-navy-900 transition-colors"
                              >
                                Change Status
                              </button>
                            )}

                            <Link
                              href={`/applicants/${applicant.id}`}
                              className="p-1 rounded text-slate-400 hover:text-navy-900 hover:bg-slate-100"
                              title="View Details"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------- KANBAN VIEW ---------------- */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {kanbanColumns.map((col) => {
            const colApplicants = filteredApplicants.filter((a) =>
              col.statuses.includes(a.current_recruitment_status)
            );

            return (
              <div
                key={col.id}
                className="bg-slate-100/70 rounded-xl border border-slate-200 flex flex-col max-h-[750px]"
              >
                <div className={`p-3 border-t-4 ${col.color} bg-white rounded-t-xl border-b border-slate-200 flex items-center justify-between`}>
                  <h3 className="font-bold text-xs text-navy-950">{col.title}</h3>
                  <span className="text-[11px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                    {colApplicants.length}
                  </span>
                </div>

                <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
                  {colApplicants.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-slate-400 italic">
                      No applicants in this stage
                    </div>
                  ) : (
                    colApplicants.map((applicant) => {
                      const color = getStatusColor(applicant.current_recruitment_status);

                      return (
                        <div
                          key={applicant.id}
                          className="bg-white p-3 rounded-lg border border-slate-200 shadow-2xs hover:shadow-sm transition-shadow space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <Link
                              href={`/applicants/${applicant.id}`}
                              className="font-mono text-xs font-bold text-navy-900 hover:underline"
                            >
                              {applicant.applicant_number}
                            </Link>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${color.bg} ${color.text} ${color.border}`}
                            >
                              {applicant.current_recruitment_status}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-bold text-xs text-slate-900">
                              {applicant.full_name}
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              {applicant.current_profession}
                            </p>
                          </div>

                          {applicant.next_action && (
                            <div className="p-2 bg-slate-50 rounded border border-slate-100 text-[10px] text-slate-700">
                              <span className="font-semibold text-slate-900">Next:</span>{' '}
                              {applicant.next_action}
                            </div>
                          )}

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="text-[10px] text-slate-400">
                              {formatDate(applicant.date_applied)}
                            </span>
                            <div className="flex items-center gap-2">
                              {(currentRole === 'admin' || currentRole === 'recruiter') && (
                                <button
                                  type="button"
                                  onClick={() => setModalApplicant(applicant)}
                                  className="text-[10px] font-bold text-navy-800 hover:underline"
                                >
                                  Move
                                </button>
                              )}
                              <Link
                                href={`/applicants/${applicant.id}`}
                                className="text-[10px] font-semibold text-gold-700 hover:underline"
                              >
                                View →
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Status Change Modal */}
      {modalApplicant && (
        <StatusChangeModal
          applicantId={modalApplicant.id}
          applicantNumber={modalApplicant.applicant_number}
          applicantName={modalApplicant.full_name}
          currentStatus={modalApplicant.current_recruitment_status}
          isOpen={Boolean(modalApplicant)}
          onClose={() => setModalApplicant(null)}
          onSuccess={() => {
            window.location.reload();
          }}
        />
      )}
    </div>
  );
}

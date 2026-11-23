'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  User,
  FileText,
  CheckSquare,
  Calendar,
  MessageSquare,
  History,
  Shield,
  Clock,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  AlertCircle,
  CheckCircle2,
  Download,
  Plus,
  Edit2,
  Lock,
} from 'lucide-react';
import {
  Applicant,
  Application,
  Screening,
  Interview,
  CommunicationLog,
  StatusHistory,
  LookupPersonnel,
  UserRole,
} from '@/types';
import { getStatusColor, formatDate, formatTime } from '@/lib/utils';
import StatusChangeModal from '@/components/applicants/StatusChangeModal';
import { updateApplicantField } from '../actions';

interface ApplicantDetailClientProps {
  applicant: Applicant;
  application: Application | null;
  screening: Screening | null;
  interviews: Interview[];
  communicationLogs: CommunicationLog[];
  statusHistory: StatusHistory[];
  personnel: LookupPersonnel[];
  currentRole: UserRole;
}

export default function ApplicantDetailClient({
  applicant: initialApplicant,
  application,
  screening,
  interviews,
  communicationLogs,
  statusHistory,
  personnel,
  currentRole,
}: ApplicantDetailClientProps) {
  const [applicant, setApplicant] = useState<Applicant>(initialApplicant);
  const [activeTab, setActiveTab] = useState<
    'profile' | 'application' | 'screening' | 'interviews' | 'communication' | 'timeline'
  >('profile');

  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [isUpdatingField, setIsUpdatingField] = useState(false);

  const canEdit = currentRole === 'admin' || currentRole === 'recruiter';
  const statusColor = getStatusColor(applicant.current_recruitment_status);

  // Handle Quick Inline Update
  const handleSaveField = async (
    field: 'next_action' | 'next_action_due_date' | 'remarks' | 'assigned_reviewer_id' | 'eligibility_status',
    val: any
  ) => {
    setIsUpdatingField(true);
    try {
      const res = await updateApplicantField({
        applicantId: applicant.id,
        field,
        value: val,
      });
      if (res.success) {
        setApplicant((prev) => ({ ...prev, [field]: val }));
        setEditingField(null);
      }
    } finally {
      setIsUpdatingField(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <div className="flex items-center justify-between">
        <Link
          href="/applicants"
          className="inline-flex items-center text-xs font-semibold text-navy-800 hover:text-navy-950 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Master Applicants
        </Link>
      </div>

      {/* Applicant Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-4">
            <div className="w-14 h-14 rounded-full bg-navy-900 border-2 border-gold-400 text-gold-400 flex items-center justify-center font-bold text-lg shadow-sm">
              {applicant.full_name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')}
            </div>

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-navy-950">
                  {applicant.full_name}
                </h1>
                <span className="font-mono text-xs font-bold bg-navy-100 text-navy-900 px-2 py-0.5 rounded">
                  {applicant.applicant_number}
                </span>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusColor.bg} ${statusColor.text} ${statusColor.border}`}
                >
                  <span className={`w-2 h-2 rounded-full mr-1.5 ${statusColor.dot}`} />
                  {applicant.current_recruitment_status}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-y-1 gap-x-4 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {applicant.email}
                </span>
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {applicant.contact_number}
                </span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> {applicant.province_city}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Applied:{' '}
                  {formatDate(applicant.date_applied)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => setIsStatusModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition-colors"
              >
                Change Status
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="flex border-b border-slate-200 overflow-x-auto text-xs font-bold">
          {[
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'application', label: 'Application (Raw)', icon: FileText },
            { id: 'screening', label: 'Screening', icon: CheckSquare },
            { id: 'interviews', label: 'Interviews & Tests', icon: Calendar },
            { id: 'communication', label: 'Communication', icon: MessageSquare },
            { id: 'timeline', label: 'Timeline & History', icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-5 py-3 border-b-2 whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-navy-900 text-navy-950 bg-slate-50'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-navy-900' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-6">
          {/* 1. PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Personal & Career Details */}
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-navy-700" /> Career & Demographics
                  </h3>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Current Profession
                      </span>
                      <strong className="text-slate-900">{applicant.current_profession}</strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Availability
                      </span>
                      <strong className="text-slate-900">{applicant.availability}</strong>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Province / City
                      </span>
                      <span className="text-slate-800">{applicant.province_city}</span>
                    </div>

                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Eligibility Status
                      </span>
                      {canEdit ? (
                        <select
                          value={applicant.eligibility_status}
                          onChange={(e) => handleSaveField('eligibility_status', e.target.value)}
                          className="mt-0.5 text-xs font-semibold rounded border border-slate-300 bg-white px-2 py-0.5"
                        >
                          <option value="Eligible">Eligible</option>
                          <option value="Ineligible">Ineligible</option>
                          <option value="Pending Verification">Pending Verification</option>
                          <option value="Conditional">Conditional</option>
                        </select>
                      ) : (
                        <span className="font-semibold text-slate-800">
                          {applicant.eligibility_status}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Skills & Specializations
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {applicant.skills_specialization?.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-800 text-xs font-medium shadow-2xs"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Relevant Experience
                    </span>
                    <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-lg border border-slate-200">
                      {applicant.relevant_experience}
                    </p>
                  </div>
                </div>

                {/* Recruitment Management & Next Action */}
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-navy-700" /> Processing & Actions
                  </h3>

                  {/* Assigned Reviewer */}
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Assigned Reviewer / Screener
                    </span>
                    {canEdit ? (
                      <select
                        value={applicant.assigned_reviewer_id || ''}
                        onChange={(e) =>
                          handleSaveField('assigned_reviewer_id', e.target.value || null)
                        }
                        className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
                      >
                        <option value="">-- Unassigned --</option>
                        {personnel.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.role})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs font-semibold text-slate-800">
                        {applicant.assigned_reviewer?.full_name || 'Unassigned'}
                      </span>
                    )}
                  </div>

                  {/* Next Action */}
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Next Action
                    </span>
                    {canEdit && editingField === 'next_action' ? (
                      <div className="space-y-1.5">
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-full text-xs rounded border border-slate-300 p-2"
                          placeholder="e.g. Schedule Initial Board Interview"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSaveField('next_action', editValue)}
                            className="px-2.5 py-1 bg-navy-900 text-white rounded text-[11px] font-bold"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingField(null)}
                            className="px-2.5 py-1 border border-slate-300 rounded text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs text-slate-800 font-medium bg-white p-2.5 rounded border border-slate-200">
                        <span>{applicant.next_action || 'No pending action scheduled'}</span>
                        {canEdit && (
                          <button
                            onClick={() => {
                              setEditingField('next_action');
                              setEditValue(applicant.next_action || '');
                            }}
                            className="text-navy-700 hover:text-navy-900 p-1"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Remarks */}
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Internal Remarks
                    </span>
                    {canEdit && editingField === 'remarks' ? (
                      <div className="space-y-1.5">
                        <textarea
                          rows={3}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-full text-xs rounded border border-slate-300 p-2"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleSaveField('remarks', editValue)}
                            className="px-2.5 py-1 bg-navy-900 text-white rounded text-[11px] font-bold"
                          >
                            Save Remarks
                          </button>
                          <button
                            onClick={() => setEditingField(null)}
                            className="px-2.5 py-1 border border-slate-300 rounded text-[11px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between text-xs text-slate-700 bg-white p-3 rounded border border-slate-200 min-h-[70px]">
                        <p className="whitespace-pre-wrap">{applicant.remarks || 'No remarks added yet.'}</p>
                        {canEdit && (
                          <button
                            onClick={() => {
                              setEditingField('remarks');
                              setEditValue(applicant.remarks || '');
                            }}
                            className="text-navy-700 hover:text-navy-900 p-1"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. APPLICATION (RAW SUBMISSION) TAB */}
          {activeTab === 'application' && (
            <div className="space-y-5">
              <div className="p-4 bg-slate-100 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-navy-800" />
                    Immutable Raw Application Submission
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Submitted at: {formatDate(application?.submitted_at, true)} • IP Hash:{' '}
                    <span className="font-mono text-slate-700">{application?.ip_hash}</span> •
                    Consent: RA 10173 Verified
                  </div>
                </div>
                <span className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded font-mono text-[10px] font-bold">
                  READ ONLY
                </span>
              </div>

              {/* Uploaded Documents */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  Uploaded Applicant Documents
                </h4>
                {application?.files && application.files.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {application.files.map((file) => (
                      <div
                        key={file.id}
                        className="bg-white p-3 rounded-lg border border-slate-200 flex items-center justify-between text-xs shadow-2xs"
                      >
                        <div className="truncate mr-2">
                          <div className="font-bold text-slate-900 truncate">{file.file_name}</div>
                          <div className="text-[10px] text-slate-400">
                            {(file.file_size / 1024 / 1024).toFixed(2)} MB • {file.mime_type}
                          </div>
                        </div>
                        <a
                          href={file.signed_url || `#`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded bg-navy-900 hover:bg-navy-800 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                        >
                          <Download className="w-3 h-3" /> View / Download
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-500 italic">
                    No documents were attached to this online submission.
                  </div>
                )}
              </div>

              {/* Raw JSON Snapshot */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                  Full Submission JSON Snapshot
                </h4>
                <pre className="bg-slate-900 text-emerald-400 p-4 rounded-xl text-xs font-mono overflow-x-auto max-h-96">
                  {JSON.stringify(application?.raw_data || {}, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* 3. SCREENING TAB */}
          {activeTab === 'screening' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-navy-950">Initial Screening Evaluation</h3>
                  <p className="text-xs text-slate-500">
                    Verify statutory qualifications and assess technical reserve suitability.
                  </p>
                </div>
                <Link
                  href="/screening"
                  className="text-xs font-bold text-navy-800 hover:underline"
                >
                  Go to Full Screening Queue →
                </Link>
              </div>

              <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Reviewer</span>
                    <strong className="text-slate-900">
                      {screening?.reviewer?.full_name || 'Not yet screened'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Priority</span>
                    <strong className="text-slate-900">{screening?.priority || 'Medium'}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">
                      Recommendation
                    </span>
                    <strong className="text-slate-900">
                      {screening?.recommendation || 'Pending Evaluation'}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Screened Date</span>
                    <span className="text-slate-700">
                      {screening ? formatDate(screening.screened_at) : '—'}
                    </span>
                  </div>
                </div>

                {screening?.remarks && (
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase mb-1">
                      Screening Remarks
                    </span>
                    <p className="p-3 bg-white rounded border border-slate-200 text-slate-800">
                      {screening.remarks}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4. INTERVIEWS & FINAL SCREENING TAB */}
          {activeTab === 'interviews' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-navy-950">Interview Boards & Final Screening</h3>
                  <p className="text-xs text-slate-500">
                    Initial & Final Interview boards plus 5 Final Screening components.
                  </p>
                </div>
                <Link
                  href="/interviews"
                  className="text-xs font-bold text-navy-800 hover:underline"
                >
                  Manage Interviews →
                </Link>
              </div>

              {interviews.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                  No interview or screening boards scheduled for this applicant yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {interviews.map((iv) => (
                    <div
                      key={iv.id}
                      className="p-4 bg-white rounded-xl border border-slate-200 text-xs space-y-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-navy-900 text-sm">{iv.stage}</span>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">
                            {iv.attendance}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                              iv.result === 'Passed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : iv.result === 'Failed'
                                ? 'bg-red-100 text-red-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            Result: {iv.result}
                          </span>
                        </div>
                      </div>

                      <div className="text-slate-600 text-[11px]">
                        Date & Time: {iv.date_time ? formatDate(iv.date_time, true) : 'TBD'} • Venue / Link:{' '}
                        {iv.venue_or_link || 'TBD'}
                      </div>

                      {iv.notes && (
                        <p className="p-2.5 bg-slate-50 rounded border border-slate-100 text-slate-700">
                          {iv.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. COMMUNICATION LOG TAB */}
          {activeTab === 'communication' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-navy-950">Applicant Communication Log</h3>
                  <p className="text-xs text-slate-500">
                    Contact attempts, invitations, calls, and email correspondence.
                  </p>
                </div>
                <Link
                  href="/communication"
                  className="text-xs font-bold text-navy-800 hover:underline"
                >
                  Full Communication Log →
                </Link>
              </div>

              {communicationLogs.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500">
                  No contact attempts or messages logged for this applicant yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {communicationLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-4 bg-white rounded-xl border border-slate-200 text-xs space-y-1 shadow-2xs"
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span className="flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-navy-700" />
                          {log.channel} • Outcome: {log.outcome}
                        </span>
                        <span className="text-[11px] text-slate-400 font-normal">
                          {formatDate(log.date_time, true)}
                        </span>
                      </div>
                      <p className="text-slate-700">{log.notes}</p>
                      {log.follow_up_date && (
                        <div className="text-[10px] text-slate-500">
                          Follow-up scheduled: {formatDate(log.follow_up_date)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. TIMELINE & STATUS HISTORY TAB */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-navy-950">Status History & Audit Trail</h3>
                <p className="text-xs text-slate-500">
                  Full chronological record of all recruitment state transitions.
                </p>
              </div>

              <div className="relative pl-6 border-l-2 border-navy-900/20 space-y-6 my-4">
                {statusHistory.map((sh, idx) => {
                  const toColor = getStatusColor(sh.to_status);
                  return (
                    <div key={sh.id} className="relative group">
                      <div className="absolute -left-[31px] top-1 w-4 h-4 rounded-full bg-navy-900 border-2 border-white shadow-xs" />
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1.5 shadow-2xs">
                        <div className="flex items-center justify-between">
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <span>{sh.from_status}</span>
                            <span className="text-slate-400">→</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold border ${toColor.bg} ${toColor.text} ${toColor.border}`}
                            >
                              {sh.to_status}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            {formatDate(sh.created_at, true)}
                          </span>
                        </div>

                        {sh.reason && (
                          <div className="p-2.5 bg-white rounded border border-slate-200 text-slate-800 text-xs">
                            <strong className="text-slate-900 block text-[10px] uppercase text-slate-500">
                              Documented Reason:
                            </strong>
                            {sh.reason}
                          </div>
                        )}

                        <div className="text-[10px] text-slate-400">
                          Logged by: {sh.changed_by?.full_name || 'System / Recruitment Officer'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Change Modal */}
      <StatusChangeModal
        applicantId={applicant.id}
        applicantNumber={applicant.applicant_number}
        applicantName={applicant.full_name}
        currentStatus={applicant.current_recruitment_status}
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        onSuccess={() => {
          window.location.reload();
        }}
      />
    </div>
  );
}

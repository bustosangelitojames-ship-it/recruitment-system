'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  List,
  Plus,
  Clock,
  User,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  Filter,
  Users,
  Shield,
  ChevronRight,
  Activity,
  Heart,
  Brain,
} from 'lucide-react';
import {
  Interview,
  Applicant,
  LookupPersonnel,
  UserRole,
  InterviewStage,
  InterviewAttendance,
  InterviewResult,
} from '@/types';
import { formatDate, formatTime } from '@/lib/utils';
import { scheduleInterviewAction, recordInterviewResultAction } from './actions';

interface InterviewsClientProps {
  initialInterviews: Interview[];
  applicants: Applicant[];
  personnel: LookupPersonnel[];
  currentRole: UserRole;
}

const STAGE_OPTIONS: { stage: InterviewStage; label: string; isFinal: boolean }[] = [
  { stage: 'Initial', label: 'Initial Interview', isFinal: false },
  { stage: 'Second', label: 'Second Interview', isFinal: false },
  { stage: 'Final', label: 'Final Interview', isFinal: false },
  { stage: 'Psych Test', label: 'Psychological Test (Final Screening)', isFinal: true },
  { stage: 'Physical Fitness Test', label: 'Physical Fitness Test (PFT)', isFinal: true },
  { stage: 'Basic Health Screening', label: 'Basic Health Screening', isFinal: true },
  { stage: 'Background Investigation', label: 'Background Investigation (BI)', isFinal: true },
];

export default function InterviewsClient({
  initialInterviews,
  applicants,
  personnel,
  currentRole,
}: InterviewsClientProps) {
  const [interviews, setInterviews] = useState<Interview[]>(initialInterviews);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [filterStage, setFilterStage] = useState('all');
  const [filterResult, setFilterResult] = useState('all');
  const [search, setSearch] = useState('');

  // Modals
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [resultModalIv, setResultModalIv] = useState<Interview | null>(null);

  // Schedule Form State
  const [schedApplicantId, setSchedApplicantId] = useState('');
  const [schedStage, setSchedStage] = useState<InterviewStage>('Initial');
  const [schedDateTime, setSchedDateTime] = useState('');
  const [schedVenue, setSchedVenue] = useState('Naval Reserve Command HQ');
  const [schedPanelIds, setSchedPanelIds] = useState<string[]>([]);
  const [schedNotes, setSchedNotes] = useState('');
  const [isScheduling, setIsScheduling] = useState(false);
  const [schedError, setSchedError] = useState<string | null>(null);

  // Result Form State
  const [resAttendance, setResAttendance] = useState<InterviewAttendance>('Attended');
  const [resResult, setResResult] = useState<InterviewResult>('Passed');
  const [resNotes, setResNotes] = useState('');
  const [resFailReason, setResFailReason] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [resError, setResError] = useState<string | null>(null);

  const canManage = currentRole === 'admin' || currentRole === 'recruiter' || currentRole === 'panel_member';

  // Filtered Interviews
  const filteredInterviews = interviews.filter((iv) => {
    if (filterStage !== 'all' && iv.stage !== filterStage) return false;
    if (filterResult !== 'all' && iv.result !== filterResult) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const app = applicants.find((a) => a.id === iv.applicant_id);
      const name = app?.full_name?.toLowerCase() || '';
      const num = app?.applicant_number?.toLowerCase() || '';
      const venue = iv.venue_or_link?.toLowerCase() || '';
      return name.includes(q) || num.includes(q) || venue.includes(q);
    }
    return true;
  });

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedApplicantId) {
      setSchedError('Please select an applicant.');
      return;
    }

    setIsScheduling(true);
    setSchedError(null);

    const stageConfig = STAGE_OPTIONS.find((s) => s.stage === schedStage);

    try {
      const res = await scheduleInterviewAction({
        applicantId: schedApplicantId,
        stage: schedStage,
        isFinalScreeningComponent: stageConfig?.isFinal || false,
        dateTime: schedDateTime || undefined,
        venueOrLink: schedVenue.trim() || undefined,
        panelMemberIds: schedPanelIds,
        notes: schedNotes.trim() || undefined,
      });

      if (res.error) {
        setSchedError(res.error);
      } else {
        setIsScheduleOpen(false);
        window.location.reload();
      }
    } catch {
      setSchedError('Failed to schedule interview.');
    } finally {
      setIsScheduling(false);
    }
  };

  const handleRecordResultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultModalIv) return;

    if (resResult === 'Failed' && !resFailReason.trim() && !resNotes.trim()) {
      setResError('A documented reason is mandatory when recording a Failed result.');
      return;
    }

    setIsRecording(true);
    setResError(null);

    try {
      const res = await recordInterviewResultAction({
        interviewId: resultModalIv.id,
        attendance: resAttendance,
        result: resResult,
        notes: resNotes.trim() || undefined,
        failReason: resFailReason.trim() || undefined,
      });

      if (res.error) {
        setResError(res.error);
      } else {
        setResultModalIv(null);
        window.location.reload();
      }
    } catch {
      setResError('Failed to record result.');
    } finally {
      setIsRecording(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-navy-800" />
            Interview & Final Screening Tracker
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Initial & Final board panels, plus 5 Final Screening checks (Psych, Physical, Health, Background).
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {/* View Toggle */}
          <div className="flex items-center bg-slate-200/80 p-0.5 rounded-lg border border-slate-300">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md text-xs font-semibold flex items-center gap-1 ${
                viewMode === 'list' ? 'bg-white text-navy-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">List</span>
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`p-1.5 rounded-md text-xs font-semibold flex items-center gap-1 ${
                viewMode === 'calendar' ? 'bg-white text-navy-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Calendar</span>
            </button>
          </div>

          {canManage && (
            <button
              onClick={() => {
                setIsScheduleOpen(true);
                setSchedError(null);
              }}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow-2xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5 mr-1 text-gold-400" />
              Schedule Interview / Test
            </button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate name, ID, or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-navy-900"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none"
          >
            <option value="all">All Stages & Tests</option>
            {STAGE_OPTIONS.map((s) => (
              <option key={s.stage} value={s.stage}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={filterResult}
            onChange={(e) => setFilterResult(e.target.value)}
            className="px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none"
          >
            <option value="all">All Results</option>
            <option value="Pending">Pending</option>
            <option value="Passed">Passed</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>

      {/* ---------------- LIST VIEW ---------------- */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3">Stage / Component</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Date & Venue</th>
                  <th className="px-4 py-3">Panel / Evaluator</th>
                  <th className="px-4 py-3">Attendance</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredInterviews.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500">
                      No interviews scheduled matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredInterviews.map((iv) => {
                    const applicant = applicants.find((a) => a.id === iv.applicant_id);

                    return (
                      <tr key={iv.id} className="hover:bg-slate-50 transition-colors">
                        {/* Stage */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-bold text-navy-950 flex items-center gap-1.5">
                            {iv.is_final_screening_component ? (
                              <Shield className="w-3.5 h-3.5 text-gold-600" />
                            ) : (
                              <Users className="w-3.5 h-3.5 text-navy-700" />
                            )}
                            {iv.stage}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {iv.is_final_screening_component
                              ? 'Final Screening Check'
                              : 'Board Interview'}
                          </div>
                        </td>

                        {/* Applicant */}
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">
                            {applicant?.full_name || 'Candidate'}
                          </div>
                          <div className="text-[10px] font-mono text-navy-700">
                            {applicant ? (
                              <Link
                                href={`/applicants/${applicant.id}`}
                                className="hover:underline"
                              >
                                {applicant.applicant_number}
                              </Link>
                            ) : (
                              '—'
                            )}
                          </div>
                        </td>

                        {/* Date & Venue */}
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-800">
                            {iv.date_time ? formatDate(iv.date_time, true) : 'To be scheduled'}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate max-w-xs">
                            <MapPin className="w-2.5 h-2.5 text-slate-400" />
                            {iv.venue_or_link || 'HQ Boardroom'}
                          </div>
                        </td>

                        {/* Panel */}
                        <td className="px-4 py-3 text-slate-600 max-w-xs">
                          {iv.panel_members && iv.panel_members.length > 0 ? (
                            <div className="space-y-0.5">
                              {iv.panel_members.map((pm) => (
                                <div key={pm.id} className="truncate text-[11px]">
                                  {pm.profile?.full_name || 'Panel Member'}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Assigned Board</span>
                          )}
                        </td>

                        {/* Attendance */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              iv.attendance === 'Attended'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : iv.attendance === 'No-show'
                                ? 'bg-red-50 text-red-800 border border-red-200'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {iv.attendance}
                          </span>
                        </td>

                        {/* Result */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              iv.result === 'Passed'
                                ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                : iv.result === 'Failed'
                                ? 'bg-red-100 text-red-900 border border-red-300'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {iv.result}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => {
                                setResultModalIv(iv);
                                setResAttendance(iv.attendance);
                                setResResult(iv.result);
                                setResNotes(iv.notes || '');
                                setResFailReason('');
                                setResError(null);
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 hover:border-navy-900 hover:bg-navy-50 text-navy-900 text-xs font-bold transition-colors"
                            >
                              Record Result
                            </button>
                          )}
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

      {/* ---------------- CALENDAR VIEW ---------------- */}
      {viewMode === 'calendar' && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-gold-600" /> Upcoming Interview Schedules
            </h3>
            <span className="text-xs text-slate-500">
              Showing active schedule dates
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredInterviews.map((iv) => {
              const applicant = applicants.find((a) => a.id === iv.applicant_id);

              return (
                <div
                  key={iv.id}
                  className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3 hover:shadow-xs transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-navy-900">{iv.stage}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        iv.result === 'Passed'
                          ? 'bg-emerald-100 text-emerald-900'
                          : iv.result === 'Failed'
                          ? 'bg-red-100 text-red-900'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {iv.result}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-slate-900">
                      {applicant?.full_name || 'Candidate'}
                    </h4>
                    <div className="text-[11px] text-slate-500">
                      ID: {applicant?.applicant_number}
                    </div>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1 pt-2 border-t border-slate-200">
                    <div className="flex items-center gap-1.5 font-semibold text-navy-950">
                      <Clock className="w-3.5 h-3.5 text-gold-600" />
                      {iv.date_time ? formatDate(iv.date_time, true) : 'TBD'}
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {iv.venue_or_link || 'HQ'}
                    </div>
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setResultModalIv(iv);
                        setResAttendance(iv.attendance);
                        setResResult(iv.result);
                        setResNotes(iv.notes || '');
                        setResFailReason('');
                        setResError(null);
                      }}
                      className="w-full py-1.5 mt-2 bg-white border border-slate-200 hover:border-navy-900 rounded text-xs font-bold text-navy-900 transition-colors"
                    >
                      Update Result
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------------- SCHEDULE INTERVIEW MODAL ---------------- */}
      {isScheduleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden">
            <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b-2 border-gold-500">
              <div className="flex items-center space-x-2">
                <CalendarIcon className="w-5 h-5 text-gold-400" />
                <h3 className="text-sm font-bold text-white">Schedule Interview or Component</h3>
              </div>
              <button
                onClick={() => setIsScheduleOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleScheduleSubmit} className="p-5 space-y-4 text-xs">
              {schedError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <span>{schedError}</span>
                </div>
              )}

              {/* Applicant Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Select Candidate <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={schedApplicantId}
                  onChange={(e) => setSchedApplicantId(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">-- Choose Candidate --</option>
                  {applicants.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.applicant_number} - {a.full_name} ({a.current_recruitment_status})
                    </option>
                  ))}
                </select>
              </div>

              {/* Stage Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Evaluation Stage / Check <span className="text-red-500">*</span>
                </label>
                <select
                  value={schedStage}
                  onChange={(e) => setSchedStage(e.target.value as any)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-semibold text-navy-900"
                >
                  {STAGE_OPTIONS.map((s) => (
                    <option key={s.stage} value={s.stage}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={schedDateTime}
                    onChange={(e) => setSchedDateTime(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Venue or Video Link
                  </label>
                  <input
                    type="text"
                    value={schedVenue}
                    onChange={(e) => setSchedVenue(e.target.value)}
                    placeholder="HQ Boardroom / Zoom link"
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              </div>

              {/* Panel Members Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Assigned Panel Members
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-lg max-h-36 overflow-y-auto">
                  {personnel.map((p) => {
                    const isChecked = schedPanelIds.includes(p.id);
                    return (
                      <label
                        key={p.id}
                        className="flex items-center gap-2 p-1.5 rounded hover:bg-white text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {
                            setSchedPanelIds((prev) =>
                              prev.includes(p.id)
                                ? prev.filter((id) => id !== p.id)
                                : [...prev, p.id]
                            );
                          }}
                          className="rounded text-navy-900"
                        />
                        <span className="truncate">{p.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Scheduling Instructions
                </label>
                <textarea
                  rows={2}
                  value={schedNotes}
                  onChange={(e) => setSchedNotes(e.target.value)}
                  placeholder="Instructions for candidate or panel..."
                  className="w-full p-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsScheduleOpen(false)}
                  disabled={isScheduling}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isScheduling}
                  className="px-5 py-2 rounded-lg bg-navy-900 text-white font-bold shadow hover:bg-navy-800 disabled:opacity-50"
                >
                  {isScheduling ? 'Saving Schedule...' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- RECORD RESULT MODAL ---------------- */}
      {resultModalIv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b-2 border-gold-500">
              <h3 className="text-sm font-bold text-white">
                Record Board Result: {resultModalIv.stage}
              </h3>
              <button
                onClick={() => setResultModalIv(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordResultSubmit} className="p-5 space-y-4 text-xs">
              {resError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <span>{resError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Attendance
                  </label>
                  <select
                    value={resAttendance}
                    onChange={(e) => setResAttendance(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Attended">Attended</option>
                    <option value="Pending">Pending</option>
                    <option value="No-show">No-show</option>
                    <option value="Rescheduled">Rescheduled</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Board Result <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={resResult}
                    onChange={(e) => setResResult(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white font-bold"
                  >
                    <option value="Passed">Passed</option>
                    <option value="Failed">Failed (Disqualified)</option>
                    <option value="Pending">Pending Decision</option>
                  </select>
                </div>
              </div>

              {/* Conditional Fail Reason */}
              {resResult === 'Failed' && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg space-y-1.5">
                  <div className="font-bold text-red-900 text-xs">
                    Mandatory Justification for Failed Result
                  </div>
                  <textarea
                    required
                    rows={2}
                    placeholder="Document why applicant failed evaluation..."
                    value={resFailReason}
                    onChange={(e) => setResFailReason(e.target.value)}
                    className="w-full p-2 text-xs rounded border border-red-300 bg-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Evaluation Notes & Scores
                </label>
                <textarea
                  rows={3}
                  value={resNotes}
                  onChange={(e) => setResNotes(e.target.value)}
                  placeholder="Panel feedback, board deliberations, rating scores..."
                  className="w-full p-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResultModalIv(null)}
                  disabled={isRecording}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRecording}
                  className="px-5 py-2 rounded-lg bg-navy-900 text-white font-bold shadow hover:bg-navy-800 disabled:opacity-50"
                >
                  {isRecording ? 'Saving...' : 'Record Result'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

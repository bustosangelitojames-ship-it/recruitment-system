'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Phone,
  Mail,
  Send,
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  User,
  AlertCircle,
  CheckCircle2,
  X,
  ExternalLink,
} from 'lucide-react';
import { CommunicationLog, Applicant, UserRole } from '@/types';
import { formatDate } from '@/lib/utils';
import { addCommunicationLogAction } from './actions';

interface CommunicationClientProps {
  initialLogs: (CommunicationLog & { applicant?: Applicant })[];
  applicants: Applicant[];
  currentRole: UserRole;
}

export default function CommunicationClient({
  initialLogs,
  applicants,
  currentRole,
}: CommunicationClientProps) {
  const [logs, setLogs] = useState<(CommunicationLog & { applicant?: Applicant })[]>(initialLogs);
  const [channelFilter, setChannelFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Log Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [targetApplicantId, setTargetApplicantId] = useState('');
  const [channel, setChannel] = useState<'Call' | 'SMS' | 'Email' | 'Messenger'>('Call');
  const [outcome, setOutcome] = useState('Spoke with Applicant');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canLog = currentRole === 'admin' || currentRole === 'recruiter';

  // Metrics
  const callCount = logs.filter((l) => l.channel === 'Call').length;
  const smsCount = logs.filter((l) => l.channel === 'SMS').length;
  const emailCount = logs.filter((l) => l.channel === 'Email').length;
  const messengerCount = logs.filter((l) => l.channel === 'Messenger').length;

  // Filtered Logs
  const filtered = logs.filter((l) => {
    if (channelFilter !== 'all' && l.channel !== channelFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const name = l.applicant?.full_name?.toLowerCase() || '';
      const num = l.applicant?.applicant_number?.toLowerCase() || '';
      const notesText = l.notes?.toLowerCase() || '';
      const outcomeText = l.outcome?.toLowerCase() || '';
      return name.includes(q) || num.includes(q) || notesText.includes(q) || outcomeText.includes(q);
    }
    return true;
  });

  const getChannelIcon = (ch: string) => {
    switch (ch) {
      case 'Call':
        return <Phone className="w-3.5 h-3.5 text-blue-600" />;
      case 'SMS':
        return <MessageSquare className="w-3.5 h-3.5 text-amber-600" />;
      case 'Email':
        return <Mail className="w-3.5 h-3.5 text-indigo-600" />;
      case 'Messenger':
        return <Send className="w-3.5 h-3.5 text-sky-600" />;
      default:
        return <MessageSquare className="w-3.5 h-3.5 text-slate-500" />;
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetApplicantId) {
      setFormError('Please select a candidate.');
      return;
    }
    if (!outcome.trim()) {
      setFormError('Please specify the communication outcome.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const res = await addCommunicationLogAction({
        applicantId: targetApplicantId,
        channel,
        outcome: outcome.trim(),
        followUpDate: followUpDate || undefined,
        notes: notes.trim() || undefined,
      });

      if (res.error) {
        setFormError(res.error);
      } else {
        setIsModalOpen(false);
        window.location.reload();
      }
    } catch {
      setFormError('Failed to record communication log.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-navy-800" />
            Communication Registry
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Log and track all outreach, telephone inquiries, SMS notifications, and formal emails.
          </p>
        </div>

        {canLog && (
          <button
            onClick={() => {
              setIsModalOpen(true);
              setFormError(null);
            }}
            className="inline-flex items-center px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow-2xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5 mr-1 text-gold-400" />
            Log Contact Attempt
          </button>
        )}
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          onClick={() => setChannelFilter('Call')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            channelFilter === 'Call'
              ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-500/20'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-semibold">Phone Calls</span>
            <Phone className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{callCount}</div>
        </div>

        <div
          onClick={() => setChannelFilter('SMS')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            channelFilter === 'SMS'
              ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-500/20'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-semibold">SMS Advisories</span>
            <MessageSquare className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{smsCount}</div>
        </div>

        <div
          onClick={() => setChannelFilter('Email')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            channelFilter === 'Email'
              ? 'bg-indigo-50 border-indigo-400 ring-2 ring-indigo-500/20'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-semibold">Emails</span>
            <Mail className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{emailCount}</div>
        </div>

        <div
          onClick={() => setChannelFilter('Messenger')}
          className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
            channelFilter === 'Messenger'
              ? 'bg-sky-50 border-sky-400 ring-2 ring-sky-500/20'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-semibold">Messenger</span>
            <Send className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-xl font-bold text-slate-900">{messengerCount}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate name, ID, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-navy-900"
          />
        </div>

        {channelFilter !== 'all' && (
          <button
            onClick={() => setChannelFilter('all')}
            className="text-xs text-navy-700 font-semibold hover:underline"
          >
            Show All Channels ({logs.length})
          </button>
        )}
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Date & Time</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3">Notes & Follow-up</th>
                <th className="px-4 py-3">Logged By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No communication records found matching filter.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    {/* Timestamp */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {formatDate(log.date_time)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(log.date_time).toLocaleTimeString('en-PH')}
                      </div>
                    </td>

                    {/* Channel */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 text-[11px] font-semibold">
                        {getChannelIcon(log.channel)}
                        {log.channel}
                      </span>
                    </td>

                    {/* Applicant */}
                    <td className="px-4 py-3">
                      <div className="font-bold text-navy-950">
                        {log.applicant?.full_name || 'Candidate'}
                      </div>
                      <div className="text-[10px] font-mono text-navy-700">
                        {log.applicant ? (
                          <Link
                            href={`/applicants/${log.applicant.id}`}
                            className="hover:underline"
                          >
                            {log.applicant.applicant_number}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </div>
                    </td>

                    {/* Outcome */}
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-800">
                      {log.outcome}
                    </td>

                    {/* Notes & Follow-up */}
                    <td className="px-4 py-3 max-w-md">
                      <p className="text-slate-700 line-clamp-2">{log.notes || '—'}</p>
                      {log.follow_up_date && (
                        <div className="mt-1 text-[10px] text-amber-700 font-semibold flex items-center gap-1">
                          <Clock className="w-2.5 h-2.5" /> Follow-up due:{' '}
                          {formatDate(log.follow_up_date)}
                        </div>
                      )}
                    </td>

                    {/* Owner */}
                    <td className="px-4 py-3 whitespace-nowrap text-slate-500 text-[11px]">
                      {log.logged_by?.full_name || 'Staff Member'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------- LOG MODAL ---------------- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b-2 border-gold-500">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-gold-400" />
                <h3 className="text-sm font-bold text-white">Log Contact Attempt</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Candidate Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Candidate <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={targetApplicantId}
                  onChange={(e) => setTargetApplicantId(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">-- Choose Candidate --</option>
                  {applicants.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.applicant_number} - {a.full_name} ({a.contact_number})
                    </option>
                  ))}
                </select>
              </div>

              {/* Channel */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Channel <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as any)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="Call">Phone Call</option>
                    <option value="SMS">SMS Advisory</option>
                    <option value="Email">Official Email</option>
                    <option value="Messenger">Messenger / Chat</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Follow-up Date
                  </label>
                  <input
                    type="date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 bg-white"
                  />
                </div>
              </div>

              {/* Outcome */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Outcome / Contact Result <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={outcome}
                  onChange={(e) => setOutcome(e.target.value)}
                  placeholder="e.g. Spoke with applicant, Confirmed attendance, No answer"
                  className="w-full p-2 rounded-lg border border-slate-300"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Notes & Details
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Summarize discussion, applicant inquiries, or instructions provided..."
                  className="w-full p-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-lg bg-navy-900 text-white font-bold shadow hover:bg-navy-800 disabled:opacity-50"
                >
                  {isSubmitting ? 'Recording Log...' : 'Save Communication'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

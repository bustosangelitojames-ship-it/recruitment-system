'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckSquare,
  Shield,
  User,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import { Applicant, LookupScreeningCriteria, UserRole } from '@/types';
import { getStatusColor, formatDate } from '@/lib/utils';
import { submitScreeningEvaluation } from './actions';

interface ScreeningClientProps {
  initialQueue: Applicant[];
  criteria: LookupScreeningCriteria[];
  currentRole: UserRole;
}

export default function ScreeningClient({
  initialQueue,
  criteria,
  currentRole,
}: ScreeningClientProps) {
  const [queue, setQueue] = useState<Applicant[]>(initialQueue);
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(
    initialQueue.length > 0 ? initialQueue[0] : null
  );
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('all');

  // Form State for Active Candidate
  const [checklist, setChecklist] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    criteria.forEach((c) => {
      init[c.id] = true; // Default checked
    });
    return init;
  });
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [recommendation, setRecommendation] = useState<'Proceed' | 'Clarify' | 'Hold' | 'Reject'>('Proceed');
  const [remarks, setRemarks] = useState('');
  const [holdOrRejectReason, setHoldOrRejectReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ success?: boolean; message?: string } | null>(null);

  const canEvaluate = currentRole === 'admin' || currentRole === 'recruiter';

  // Filtered Queue
  const filteredQueue = queue.filter((app) => {
    if (filterStage !== 'all' && app.current_recruitment_status !== filterStage) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        app.full_name.toLowerCase().includes(q) ||
        app.applicant_number.toLowerCase().includes(q) ||
        app.current_profession.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleSelectCandidate = (app: Applicant) => {
    setSelectedApplicant(app);
    setFeedback(null);
    setRemarks('');
    setHoldOrRejectReason('');
    setRecommendation('Proceed');
    const init: Record<string, boolean> = {};
    criteria.forEach((c) => {
      init[c.id] = true;
    });
    setChecklist(init);
  };

  const handleToggleCriteria = (id: string) => {
    setChecklist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmitEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApplicant) return;

    if (
      (recommendation === 'Hold' || recommendation === 'Reject') &&
      !holdOrRejectReason.trim() &&
      !remarks.trim()
    ) {
      setFeedback({
        success: false,
        message: `A documented reason is mandatory when recommending "${recommendation}".`,
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await submitScreeningEvaluation({
        applicantId: selectedApplicant.id,
        checklist,
        skillsAssessment: { evaluatedAt: new Date().toISOString() },
        priority,
        recommendation,
        remarks,
        holdOrRejectReason: holdOrRejectReason.trim() || undefined,
      });

      if (res.error) {
        setFeedback({ success: false, message: res.error });
      } else {
        setFeedback({
          success: true,
          message: `Evaluation submitted. Applicant moved to "${res.targetStatus}".`,
        });

        // Update local queue status
        setQueue((prev) =>
          prev.map((a) =>
            a.id === selectedApplicant.id
              ? { ...a, current_recruitment_status: res.targetStatus! }
              : a
          )
        );
        setSelectedApplicant((prev) =>
          prev ? { ...prev, current_recruitment_status: res.targetStatus! } : null
        );
      }
    } catch {
      setFeedback({ success: false, message: 'Failed to record screening evaluation.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
          <CheckSquare className="w-6 h-6 text-navy-800" />
          Initial Screening Module
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Verify legal eligibility, assess civilian skills, and determine recommendation for interview boards.
        </p>
      </div>

      {/* 2-Column Split: Queue List on Left, Active Evaluation on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Screening Queue */}
        <div className="lg:col-span-5 space-y-3">
          <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search queue..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-navy-900"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto text-[11px]">
              <button
                onClick={() => setFilterStage('all')}
                className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap ${
                  filterStage === 'all'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({queue.length})
              </button>
              <button
                onClick={() => setFilterStage('New Application')}
                className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap ${
                  filterStage === 'New Application'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                New
              </button>
              <button
                onClick={() => setFilterStage('For Screening')}
                className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap ${
                  filterStage === 'For Screening'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                For Screening
              </button>
              <button
                onClick={() => setFilterStage('For Clarification')}
                className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap ${
                  filterStage === 'For Clarification'
                    ? 'bg-navy-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Clarification
              </button>
            </div>
          </div>

          {/* Queue List Items */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs divide-y divide-slate-100 max-h-[700px] overflow-y-auto">
            {filteredQueue.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No applicants in screening queue.
              </div>
            ) : (
              filteredQueue.map((app) => {
                const isSelected = selectedApplicant?.id === app.id;
                const color = getStatusColor(app.current_recruitment_status);

                return (
                  <div
                    key={app.id}
                    onClick={() => handleSelectCandidate(app)}
                    className={`p-3.5 cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-navy-50/80 border-l-4 border-navy-900'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-[11px] font-bold text-navy-900">
                        {app.applicant_number}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${color.bg} ${color.text} ${color.border}`}
                      >
                        {app.current_recruitment_status}
                      </span>
                    </div>

                    <div className="font-bold text-xs text-slate-900">{app.full_name}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {app.current_profession} • {app.province_city}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                      <span>Applied: {formatDate(app.date_applied)}</span>
                      <span className="font-medium text-navy-700 flex items-center">
                        Select <ChevronRight className="w-3 h-3 ml-0.5" />
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Screening Evaluation Card */}
        <div className="lg:col-span-7">
          {selectedApplicant ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              {/* Card Header */}
              <div className="bg-navy-900 text-white p-5 border-b-2 border-gold-500">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-gold-400 font-bold">
                      Evaluating Candidate
                    </div>
                    <h3 className="text-lg font-bold text-white mt-0.5">
                      {selectedApplicant.full_name}
                    </h3>
                    <div className="text-xs text-slate-300 mt-1 flex flex-wrap gap-x-3">
                      <span>ID: {selectedApplicant.applicant_number}</span>
                      <span>Profession: {selectedApplicant.current_profession}</span>
                      <span>Location: {selectedApplicant.province_city}</span>
                    </div>
                  </div>

                  <Link
                    href={`/applicants/${selectedApplicant.id}`}
                    target="_blank"
                    className="inline-flex items-center text-[11px] font-semibold text-gold-400 hover:text-white bg-navy-800 px-2.5 py-1 rounded border border-gold-500/30 transition-colors"
                  >
                    Full Dossier <ExternalLink className="w-3 h-3 ml-1" />
                  </Link>
                </div>
              </div>

              {/* Feedback Alert */}
              {feedback && (
                <div
                  className={`m-5 p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    feedback.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {feedback.success ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              <form onSubmit={handleSubmitEvaluation} className="p-5 space-y-6">
                {/* 1. Statutory Eligibility Checklist */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-navy-900 mb-2 flex items-center justify-between">
                    <span>1. Statutory Eligibility Verification</span>
                    <span className="text-[10px] font-normal text-slate-400">
                      Check each item verified
                    </span>
                  </h4>

                  <div className="space-y-2">
                    {criteria.map((crit) => {
                      const isChecked = Boolean(checklist[crit.id]);
                      return (
                        <label
                          key={crit.id}
                          className={`flex items-start gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-slate-50/70 border-slate-300'
                              : 'bg-red-50/40 border-red-200 text-red-900'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleCriteria(crit.id)}
                            className="mt-0.5 rounded text-navy-900 focus:ring-navy-900"
                          />
                          <div>
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              {crit.title}
                              {crit.is_mandatory && (
                                <span className="text-[9px] uppercase tracking-wider text-red-600 font-bold bg-red-50 px-1.5 py-0.2 rounded border border-red-200">
                                  Mandatory
                                </span>
                              )}
                            </div>
                            {crit.description && (
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {crit.description}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Priority Selection */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                      Applicant Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as any)}
                      className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2"
                    >
                      <option value="High">High Priority (High-demand naval skill)</option>
                      <option value="Medium">Medium Priority (Standard qualifications)</option>
                      <option value="Low">Low Priority</option>
                    </select>
                  </div>

                  {/* 3. Recommendation */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                      Screener Recommendation <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={recommendation}
                      onChange={(e) => setRecommendation(e.target.value as any)}
                      className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 font-bold text-navy-900"
                    >
                      <option value="Proceed">Proceed → For Interview Scheduling</option>
                      <option value="Clarify">Clarify → For Clarification</option>
                      <option value="Hold">Hold → Place On Hold (Reason Required)</option>
                      <option value="Reject">Reject → Not Proceeding (Reason Required)</option>
                    </select>
                  </div>
                </div>

                {/* Conditional Reason for Hold or Reject */}
                {(recommendation === 'Hold' || recommendation === 'Reject') && (
                  <div className="p-3.5 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
                    <div className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      Documented Reason Required for {recommendation}
                    </div>
                    <textarea
                      required
                      rows={2}
                      placeholder={`State reason why candidate is recommended for ${recommendation}...`}
                      value={holdOrRejectReason}
                      onChange={(e) => setHoldOrRejectReason(e.target.value)}
                      className="w-full p-2 text-xs rounded-lg border border-amber-300 bg-white"
                    />
                  </div>
                )}

                {/* Remarks */}
                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Screening Notes & Remarks
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter screening observations, verified certifications, or recommended reserve battalion assignment..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full p-2.5 text-xs rounded-lg border border-slate-300"
                  />
                </div>

                {/* Submit Action */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <div className="text-[11px] text-slate-400">
                    Logged by current reviewer under military screening protocol.
                  </div>

                  {canEvaluate ? (
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-6 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? 'Recording Decision...' : 'Submit Screening Decision'}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400 italic">
                      Viewer role: read-only access
                    </span>
                  )}
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 text-xs">
              Select an applicant from the left queue to begin screening.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { INITIAL_LOOKUP_STATUSES } from '@/lib/mock-data';
import { updateApplicantStatus } from '@/app/(dashboard)/applicants/actions';
import { getStatusColor } from '@/lib/utils';

interface StatusChangeModalProps {
  applicantId: string;
  applicantNumber: string;
  applicantName: string;
  currentStatus: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function StatusChangeModal({
  applicantId,
  applicantNumber,
  applicantName,
  currentStatus,
  isOpen,
  onClose,
  onSuccess,
}: StatusChangeModalProps) {
  const [selectedStatus, setSelectedStatus] = useState(currentStatus);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const targetLookup = INITIAL_LOOKUP_STATUSES.find((s) => s.label === selectedStatus);
  const requiresReason = targetLookup?.requires_reason || false;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStatus === currentStatus) {
      onClose();
      return;
    }

    if (requiresReason && !reason.trim()) {
      setError(`A documented reason is mandatory when setting status to "${selectedStatus}".`);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await updateApplicantStatus({
        applicantId,
        toStatus: selectedStatus,
        reason: reason.trim() || undefined,
      });

      if (res.error) {
        setError(res.error);
      } else {
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch {
      setError('An error occurred while updating status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
        {/* Modal Header */}
        <div className="bg-navy-900 text-white px-5 py-4 flex items-center justify-between border-b-2 border-gold-500">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-gold-400 font-bold">
              Recruitment Workflow Action
            </div>
            <h3 className="text-base font-bold text-white">Update Recruitment Status</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
            <div>
              Applicant: <strong className="text-navy-950">{applicantName}</strong>
            </div>
            <div>
              ID: <span className="font-mono text-navy-800 font-bold">{applicantNumber}</span>
            </div>
            <div>
              Current Status: <strong className="text-slate-800">{currentStatus}</strong>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Select New Status <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value);
                setError(null);
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-900"
            >
              {INITIAL_LOOKUP_STATUSES.map((status) => (
                <option key={status.id} value={status.label}>
                  {status.stage_order}. {status.label}
                  {status.requires_reason ? ' (Requires Reason)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Conditional Reason Prompt (Required for On Hold, Not Proceeding, Withdrawn) */}
          {requiresReason && (
            <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                Documented Reason Required
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                For transparency, audit compliance, and applicant communication, please document the specific justification for this action.
              </p>
              <textarea
                required
                rows={3}
                placeholder={`Provide reason why this applicant is placed on ${selectedStatus}...`}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full px-3 py-2 text-xs rounded-lg border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
              />
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Recording Change...' : 'Confirm Status Change'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Shield, ArrowLeft, CheckCircle2, AlertCircle, Clock, Award, FileText } from 'lucide-react';
import { trackApplicationAction, TrackingResult } from './actions';
import { formatDate, getStatusColor } from '@/lib/utils';
import BrandLogo from '@/components/BrandLogo';

function TrackContent() {
  const searchParams = useSearchParams();
  const [refNum, setRefNum] = useState(searchParams.get('ref') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [result, setResult] = useState<TrackingResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    const qRef = searchParams.get('ref');
    const qEmail = searchParams.get('email');
    if (qRef && qEmail) {
      setRefNum(qRef);
      setEmail(qEmail);
      handleSearch(qRef, qEmail);
    }
  }, [searchParams]);

  const handleSearch = async (targetRef?: string, targetEmail?: string) => {
    const r = targetRef || refNum;
    const e = targetEmail || email;
    if (!r.trim() || !e.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await trackApplicationAction(r.trim(), e.trim());
      setResult(res);
    } catch {
      setResult({ found: false, message: 'Could not connect to tracking server.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto my-4 sm:my-8 px-3 sm:px-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden mb-6">
        <div className="bg-navy-900 border-b-2 border-gold-500 text-white p-4 sm:p-8">
          <div className="text-xs uppercase tracking-widest text-gold-400 font-bold flex items-center gap-1.5 mb-1">
            <Shield className="w-3.5 h-3.5 text-gold-400" />
            Applicant Status Verification
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Track Navy Reserve Application
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Enter your official Reference Number and registered Email Address to view your high-level progress.
          </p>
        </div>

        <div className="p-4 sm:p-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Reference Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="OAN-2027-0001"
                  value={refNum}
                  onChange={(e) => setRefNum(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm uppercase rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy-900 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Registered Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="your.email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition-colors disabled:opacity-50"
            >
              <Search className="w-4 h-4 mr-1.5" />
              {loading ? 'Searching Registry...' : 'Check Status'}
            </button>
          </form>

          {/* Search Result */}
          {searched && !loading && (
            <div className="mt-8 pt-6 border-t border-slate-200">
              {result?.found ? (
                <div className="space-y-6">
                  {/* Status Banner */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500 uppercase tracking-wider">
                          Applicant Reference
                        </div>
                        <div className="text-xl font-mono font-bold text-navy-950">
                          {result.applicantNumber}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          Applicant: <strong className="text-slate-800">{result.applicantName}</strong> • Applied: {formatDate(result.dateApplied)}
                        </div>
                      </div>

                      <div>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
                            getStatusColor(result.currentStatus || '').bg
                          } ${getStatusColor(result.currentStatus || '').text} ${
                            getStatusColor(result.currentStatus || '').border
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full mr-1.5 ${
                              getStatusColor(result.currentStatus || '').dot
                            }`}
                          />
                          {result.currentStatus}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 4-Step Milestone Progress */}
                  <div>
                    <div className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-3">
                      Recruitment Pathway Progress
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                      <div
                        className={`p-3 rounded-lg border ${
                          ['submitted', 'screening', 'interviews', 'endorsement'].includes(result.stagePhase || '')
                            ? 'bg-blue-50 border-navy-700 font-bold text-navy-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] uppercase text-slate-500 mb-1">Stage 1</div>
                        <div>Application Received</div>
                      </div>

                      <div
                        className={`p-3 rounded-lg border ${
                          ['screening', 'interviews', 'endorsement'].includes(result.stagePhase || '')
                            ? 'bg-blue-50 border-navy-700 font-bold text-navy-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] uppercase text-slate-500 mb-1">Stage 2</div>
                        <div>Initial Screening</div>
                      </div>

                      <div
                        className={`p-3 rounded-lg border ${
                          ['interviews', 'endorsement'].includes(result.stagePhase || '')
                            ? 'bg-blue-50 border-navy-700 font-bold text-navy-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] uppercase text-slate-500 mb-1">Stage 3</div>
                        <div>Interviews & Tests</div>
                      </div>

                      <div
                        className={`p-3 rounded-lg border ${
                          result.stagePhase === 'endorsement'
                            ? 'bg-emerald-50 border-emerald-600 font-bold text-emerald-900'
                            : 'bg-slate-50 border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] uppercase text-slate-500 mb-1">Stage 4</div>
                        <div>Endorsement</div>
                      </div>
                    </div>
                  </div>

                  {/* High Level Stage Description */}
                  <div className="p-4 bg-navy-50 rounded-xl border border-navy-100 text-xs text-navy-900 leading-relaxed">
                    <strong>Next Communication:</strong> Our recruitment team communicates via SMS and your registered email address when an action, schedule, or clarification is requested. Please monitor your inbox regularly.
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>{result?.message}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TrackPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-navy-900 border-b-2 border-gold-500 text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 sm:h-20 py-2 sm:py-0 flex items-center justify-between gap-2">
          <Link href="/" className="flex min-w-0 items-center space-x-2 sm:space-x-3 group">
            <BrandLogo className="h-9 w-9 sm:h-10 sm:w-10 flex-shrink-0 rounded-full border-2 border-gold-400 bg-white shadow-inner" />
            <div>
              <div className="text-[10px] uppercase tracking-widest text-gold-400 font-semibold">
                122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE
              </div>
              <h1 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Application Tracking
              </h1>
            </div>
          </Link>

          <div className="flex flex-shrink-0 items-center space-x-1 sm:space-x-3">
            <Link
              href="/apply"
              className="hidden sm:inline-flex text-xs font-semibold text-gold-400 hover:text-white px-3 py-1.5 rounded border border-gold-500/40 hover:bg-navy-800 transition-colors"
            >
              New Application
            </Link>
            <Link
              href="/"
              className="inline-flex items-center text-xs text-slate-300 hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Suspense fallback={<div className="p-12 text-center text-xs text-slate-500">Loading tracker...</div>}>
          <TrackContent />
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="bg-slate-100 border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-500">
        <p>Republic of the Philippines • Armed Forces of the Philippines • 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE</p>
        <p className="mt-1 text-[11px] text-slate-400">
          Compliant with Republic Act No. 10173 (Data Privacy Act of 2012).
        </p>
      </footer>
    </div>
  );
}

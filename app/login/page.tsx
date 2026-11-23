'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Anchor, Shield, AlertCircle, ArrowRight } from 'lucide-react';
import { loginStaff, setDemoRole } from './actions';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await loginStaff({ email, password, redirectTo });
      if (res.error) {
        setError(res.error);
      } else if (res.url) {
        router.push(res.url);
      }
    } catch {
      setError('An unexpected login error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async (role: 'admin' | 'recruiter' | 'panel_member' | 'viewer') => {
    setIsLoading(true);
    setError(null);
    try {
      await setDemoRole(role);
      router.push(redirectTo);
    } catch {
      setError('Failed to switch demo role.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white py-8 px-6 shadow-md rounded-xl border border-slate-200 sm:px-10">
      {error && (
        <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Official Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@navyreserve.mil.ph"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 focus:border-navy-900"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-navy-900 focus:border-navy-900"
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-navy-900 hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-navy-900 transition-colors disabled:opacity-50"
        >
          {isLoading ? 'Verifying Credentials...' : 'Sign In with Supabase Auth'}
        </button>
      </form>

      {/* Quick Demo Access Bar */}
      <div className="mt-6 pt-6 border-t border-slate-200">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-gold-600" /> Demo & Review Role Access
          </span>
          <span className="text-[10px] bg-gold-100 text-gold-900 px-1.5 py-0.5 rounded font-semibold">
            Instant Sign-in
          </span>
        </div>
        <p className="text-[11px] text-slate-500 mb-3">
          Quickly test the portal under different role-based permissions:
        </p>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => handleDemoLogin('admin')}
            className="p-2 text-left rounded border border-navy-200 bg-navy-50/70 hover:bg-navy-100 hover:border-navy-300 transition-colors"
          >
            <div className="font-bold text-navy-900 flex items-center justify-between">
              Admin <ArrowRight className="w-3 h-3 text-navy-700" />
            </div>
            <div className="text-[10px] text-slate-500">Full Settings & Audit</div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoLogin('recruiter')}
            className="p-2 text-left rounded border border-blue-200 bg-blue-50/70 hover:bg-blue-100 hover:border-blue-300 transition-colors"
          >
            <div className="font-bold text-blue-950 flex items-center justify-between">
              Recruiter <ArrowRight className="w-3 h-3 text-blue-700" />
            </div>
            <div className="text-[10px] text-slate-500">Screening & Pipeline</div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoLogin('panel_member')}
            className="p-2 text-left rounded border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100 hover:border-emerald-300 transition-colors"
          >
            <div className="font-bold text-emerald-950 flex items-center justify-between">
              Panel Member <ArrowRight className="w-3 h-3 text-emerald-700" />
            </div>
            <div className="text-[10px] text-slate-500">Interviews & Tests</div>
          </button>

          <button
            type="button"
            onClick={() => handleDemoLogin('viewer')}
            className="p-2 text-left rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
          >
            <div className="font-bold text-slate-800 flex items-center justify-between">
              Viewer <ArrowRight className="w-3 h-3 text-slate-600" />
            </div>
            <div className="text-[10px] text-slate-500">Read-Only Dashboard</div>
          </button>
        </div>
      </div>

      <div className="mt-6 text-center text-xs text-slate-500">
        <Link href="/" className="font-medium text-navy-800 hover:underline">
          ← Return to Navy Reserve Public Portal
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-slate-100">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center space-x-2.5 mb-3 group">
          <div className="w-12 h-12 rounded-full bg-navy-900 border-2 border-gold-500 flex items-center justify-center shadow">
            <Anchor className="w-6 h-6 text-gold-400 group-hover:rotate-12 transition-transform" />
          </div>
        </Link>
        <div className="text-xs uppercase tracking-widest text-navy-800 font-bold">
          Armed Forces of the Philippines
        </div>
        <h2 className="text-2xl font-black text-navy-900 tracking-tight">
          Navy Reserve Recruitment Tracker
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Authorized Military Personnel & Recruitment Board Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <Suspense fallback={<div className="bg-white p-8 rounded-xl shadow text-center text-sm text-slate-500">Loading portal...</div>}>
          <LoginFormContent />
        </Suspense>
      </div>
    </div>
  );
}

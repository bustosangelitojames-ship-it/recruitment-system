'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import BrandLogo from '@/components/BrandLogo';

type ResetStatus = 'checking' | 'ready' | 'invalid' | 'updated';

export default function ResetPasswordForm() {
  const router = useRouter();
  const [status, setStatus] = useState<ResetStatus>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setStatus('ready');
    });

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      setStatus(sessionError || !data.session ? 'invalid' : 'ready');
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Use at least 8 characters for your new password.');
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(updateError.message);
        return;
      }

      setStatus('updated');
      router.replace('/dashboard');
      router.refresh();
    } catch {
      setError('Unable to update your password. Request a new reset link and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-md sm:px-10">
      <div className="mb-6 text-center">
        <BrandLogo className="mx-auto mb-3 h-12 w-12 rounded-full border-2 border-gold-500 bg-white" />
        <h1 className="text-xl font-black text-navy-900">Set a new password</h1>
        <p className="mt-1 text-xs text-slate-600">Navy Reserve Recruitment Tracker</p>
      </div>

      {status === 'checking' && (
        <p className="text-center text-sm text-slate-600">Verifying your reset link…</p>
      )}

      {status === 'invalid' && (
        <div className="space-y-4 text-center">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>This reset link is invalid, expired, or already used. Request a fresh link from the staff login page.</span>
          </div>
          <Link href="/login" className="inline-flex text-sm font-semibold text-navy-800 hover:underline">
            Return to staff login
          </Link>
        </div>
      )}

      {status === 'ready' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div>
            <label htmlFor="new-password" className="mb-1 block text-xs font-semibold uppercase text-slate-700">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-1 block text-xs font-semibold uppercase text-slate-700">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy-900"
            />
          </div>
          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-navy-800 disabled:opacity-50"
          >
            {isSaving ? 'Updating password…' : 'Update password'}
          </button>
        </form>
      )}

      {status === 'updated' && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Password updated. Opening the staff portal…</span>
        </div>
      )}
    </section>
  );
}
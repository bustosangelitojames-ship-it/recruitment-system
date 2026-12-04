'use server';

import { cookies } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { UserRole } from '@/types';

export async function loginStaff({
  email,
  password,
  redirectTo,
}: {
  email: string;
  password: string;
  redirectTo?: string;
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  // If no Supabase URL configured yet, check demo account or guide
  if (!supabaseUrl || supabaseUrl.includes('placeholder')) {
    if (process.env.NODE_ENV === 'production') {
      return { error: 'Supabase is not configured for staff authentication.' };
    }

    if (email.includes('admin') || email.includes('oic')) {
      cookies().set('nrr_demo_role', 'admin', { path: '/', httpOnly: true });
      return { url: redirectTo || '/dashboard' };
    }
    if (email.includes('screener') || email.includes('recruiter')) {
      cookies().set('nrr_demo_role', 'recruiter', { path: '/', httpOnly: true });
      return { url: redirectTo || '/dashboard' };
    }
    if (email.includes('panel')) {
      cookies().set('nrr_demo_role', 'panel_member', { path: '/', httpOnly: true });
      return { url: redirectTo || '/dashboard' };
    }
    // Default to admin for evaluation
    cookies().set('nrr_demo_role', 'admin', { path: '/', httpOnly: true });
    return { url: redirectTo || '/dashboard' };
  }

  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseAnonKey || supabaseAnonKey.includes('placeholder')) {
    return { error: 'Supabase Auth is not configured. Contact the system administrator.' };
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  if (data?.user) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (
      profileError ||
      !profile ||
      !['admin', 'recruiter', 'panel_member', 'viewer'].includes(profile.role)
    ) {
      await supabase.auth.signOut();
      return { error: 'This account does not have an authorized staff profile.' };
    }

    cookies().delete('nrr_demo_role');
  }

  return { url: redirectTo || '/dashboard' };
}

export async function sendPasswordRecovery(email: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (
    !supabaseUrl ||
    supabaseUrl.includes('placeholder') ||
    !supabaseAnonKey ||
    supabaseAnonKey.includes('placeholder')
  ) {
    return { error: 'Supabase Auth is not configured.' };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { error: 'Enter a valid email address first.' };
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const redirectTo = new URL('/auth/reset-password', appUrl).toString();
  const { error } = await createClient().auth.resetPasswordForEmail(normalizedEmail, {
    redirectTo,
  });

  if (error) return { error: error.message };
  return { success: true };
}

export async function setDemoRole(role: UserRole) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (
    process.env.NODE_ENV === 'production' ||
    (supabaseUrl && !supabaseUrl.includes('placeholder'))
  ) {
    return { error: 'Demo role switching is disabled when Supabase is configured.' };
  }

  if (!['admin', 'recruiter', 'panel_member', 'viewer'].includes(role)) {
    return { error: 'Invalid demo role.' };
  }

  cookies().set('nrr_demo_role', role, {
    path: '/',
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
  return { success: true };
}

export async function logoutStaff() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl && !supabaseUrl.includes('placeholder')) {
    const supabase = createClient();
    await supabase.auth.signOut();
  }
  cookies().delete('nrr_demo_role');
  return { success: true };
}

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

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  if (data?.user) {
    // Fetch profile role and set cookie for SSR ease
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .single();

    if (profile?.role) {
      cookies().set('nrr_demo_role', profile.role, { path: '/', httpOnly: true });
    }
  }

  return { url: redirectTo || '/dashboard' };
}

export async function setDemoRole(role: UserRole) {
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

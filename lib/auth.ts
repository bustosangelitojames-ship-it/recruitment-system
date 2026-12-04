import 'server-only';

import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { createClient } from '@/lib/supabase/server';

const userRoles: UserRole[] = ['admin', 'recruiter', 'panel_member', 'viewer'];

function isUserRole(role: unknown): role is UserRole {
  return typeof role === 'string' && userRoles.includes(role as UserRole);
}

export async function getCurrentStaffRole(): Promise<UserRole | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!supabaseUrl || supabaseUrl.includes('placeholder')) {
    if (process.env.NODE_ENV === 'production') return null;

    const demoRole = cookies().get('nrr_demo_role')?.value;
    return isUserRole(demoRole) ? demoRole : null;
  }

  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseAnonKey || supabaseAnonKey.includes('placeholder')) return null;

  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (profileError || !isUserRole(profile?.role)) return null;
  return profile.role;
}
'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  isSupabaseConfigured,
  getMemoryStore,
  getRecruitmentSettings,
  updateRecruitmentSettings,
} from '@/lib/db';
import {
  RecruitmentSettings,
  LookupProvince,
  LookupSkill,
  LookupPersonnel,
  LookupScreeningCriteria,
  Profile,
  UserRole,
} from '@/types';
import {
  INITIAL_PROVINCES,
  INITIAL_SKILLS,
  INITIAL_PERSONNEL,
  INITIAL_CRITERIA,
  INITIAL_PROFILES,
} from '@/lib/mock-data';
import { generateQrCodeDataUrl } from '@/lib/qrcode';

// Persistent in-memory lookups store
const memoryCustomProvinces = [...INITIAL_PROVINCES];
const memoryCustomSkills = [...INITIAL_SKILLS];
const memoryCustomPersonnel = [...INITIAL_PERSONNEL];
const memoryCustomCriteria = [...INITIAL_CRITERIA];
const memoryProfiles = [...INITIAL_PROFILES];

export async function fetchSettingsData() {
  const settings = await getRecruitmentSettings();

  // Determine App URL for QR Code
  const headerList = headers();
  const host = headerList.get('host') || 'localhost:3000';
  const protocol = host.includes('localhost') ? 'http' : 'https';
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || `${protocol}://${host}`;
  const applyUrl = `${appUrl}/apply`;

  const qrCodeDataUrl = await generateQrCodeDataUrl(applyUrl);

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const [provRes, skillRes, personRes, critRes, profRes] = await Promise.all([
        supabase.from('lookup_provinces').select('*').order('name'),
        supabase.from('lookup_skills').select('*').order('name'),
        supabase.from('lookup_personnel').select('*').order('name'),
        supabase.from('lookup_screening_criteria').select('*').order('sort_order'),
        supabase.from('profiles').select('*').order('full_name'),
      ]);

      return {
        settings,
        applyUrl,
        qrCodeDataUrl,
        provinces: (provRes.data || INITIAL_PROVINCES) as LookupProvince[],
        skills: (skillRes.data || INITIAL_SKILLS) as LookupSkill[],
        personnel: (personRes.data || INITIAL_PERSONNEL) as LookupPersonnel[],
        criteria: (critRes.data || INITIAL_CRITERIA) as LookupScreeningCriteria[],
        profiles: (profRes.data || INITIAL_PROFILES) as Profile[],
      };
    } catch {
      // Fallback
    }
  }

  return {
    settings,
    applyUrl,
    qrCodeDataUrl,
    provinces: memoryCustomProvinces,
    skills: memoryCustomSkills,
    personnel: memoryCustomPersonnel,
    criteria: memoryCustomCriteria,
    profiles: memoryProfiles,
  };
}

export async function updateRecruitmentCycleAction({
  isOpen,
  closesAt,
  announcement,
}: {
  isOpen: boolean;
  closesAt?: string | null;
  announcement: string;
}) {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  if (currentRole !== 'admin') {
    return { error: 'Access denied: Only Admins can modify recruitment cycle settings.' };
  }

  try {
    await updateRecruitmentSettings({
      is_open: isOpen,
      closes_at: closesAt || null,
      announcement: announcement.trim(),
    });

    revalidatePath('/apply');
    revalidatePath('/settings');
    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    return { error: err.message };
  }
}

export async function addLookupItemAction({
  type,
  data,
}: {
  type: 'province' | 'skill' | 'personnel' | 'criteria';
  data: any;
}) {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  if (currentRole !== 'admin') {
    return { error: 'Access denied: Admin required.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const tableName =
        type === 'province'
          ? 'lookup_provinces'
          : type === 'skill'
          ? 'lookup_skills'
          : type === 'personnel'
          ? 'lookup_personnel'
          : 'lookup_screening_criteria';

      const { error } = await supabase.from(tableName).insert(data);
      if (error) return { error: error.message };

      revalidatePath('/settings');
      revalidatePath('/apply');
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  // Memory fallback
  if (type === 'province') {
    memoryCustomProvinces.push(data);
  } else if (type === 'skill') {
    memoryCustomSkills.push(data);
  } else if (type === 'personnel') {
    memoryCustomPersonnel.push({ ...data, id: `p-${Date.now()}` });
  } else if (type === 'criteria') {
    memoryCustomCriteria.push(data);
  }

  revalidatePath('/settings');
  revalidatePath('/apply');
  return { success: true };
}

export async function updateProfileRoleAction(userId: string, newRole: UserRole) {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

  if (currentRole !== 'admin') {
    return { error: 'Access denied: Only Admins can reassign user roles.' };
  }

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .eq('id', userId);

      if (error) return { error: error.message };

      revalidatePath('/settings');
      return { success: true };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  const p = memoryProfiles.find((x) => x.id === userId);
  if (p) p.role = newRole;

  revalidatePath('/settings');
  return { success: true };
}

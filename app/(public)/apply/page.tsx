import Link from 'next/link';
import { Shield, ArrowLeft } from 'lucide-react';
import { getRecruitmentSettings, isSupabaseConfigured } from '@/lib/db';
import { createAdminClient } from '@/lib/supabase/admin';
import { INITIAL_PROVINCES, INITIAL_SKILLS } from '@/lib/mock-data';
import ApplicationForm from './ApplicationForm';
import { LookupProvince, LookupSkill } from '@/types';
import BrandLogo from '@/components/BrandLogo';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Apply Online | Navy Reserve Recruitment System',
  description: 'Submit your online application for the 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE.',
};

export default async function ApplyPage() {
  const settings = await getRecruitmentSettings();

  let provinces: LookupProvince[] = INITIAL_PROVINCES;
  let skills: LookupSkill[] = INITIAL_SKILLS;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const [provRes, skillRes] = await Promise.all([
        supabase.from('lookup_provinces').select('*').order('name'),
        supabase.from('lookup_skills').select('*').order('name'),
      ]);
      if (provRes.data && provRes.data.length > 0) provinces = provRes.data;
      if (skillRes.data && skillRes.data.length > 0) skills = skillRes.data;
    } catch {
      // Fallback to initial constants
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <header className="bg-navy-900 border-b-2 border-gold-500 text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 sm:h-20 py-2 sm:py-0 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-3">
            <Link href="/" className="flex min-w-0 items-center space-x-2 sm:space-x-3 group">
              <BrandLogo className="h-9 w-9 sm:h-12 sm:w-12 flex-shrink-0 rounded-full border-2 border-gold-400 bg-white shadow-inner" />
              <div className="min-w-0">
                <div className="text-[8px] sm:text-xs uppercase leading-tight tracking-wide sm:tracking-widest text-gold-400 font-semibold line-clamp-2">
                  122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE
                </div>
                <h1 className="text-sm sm:text-lg font-bold text-white tracking-tight">
                  Online Recruitment Portal
                </h1>
              </div>
            </Link>
          </div>

          <div className="flex flex-shrink-0 items-center space-x-1 sm:space-x-4">
            <Link
              href="/track"
              className="hidden sm:inline-flex text-xs text-slate-200 hover:text-white px-3 py-1.5 rounded border border-navy-700 hover:border-gold-400/50 transition-colors"
            >
              Track Application
            </Link>
            <Link
              href="/"
              className="inline-flex flex-shrink-0 items-center text-[10px] sm:text-xs text-gold-400 hover:text-gold-300 font-medium px-1 sm:px-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Home
            </Link>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
        <ApplicationForm
          provinces={provinces}
          skills={skills}
          isOpen={settings.is_open}
          announcement={settings.announcement}
        />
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

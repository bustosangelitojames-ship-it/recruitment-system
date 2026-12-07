import Link from 'next/link';
import { Anchor, Shield, FileCheck, Users, Award, ArrowRight, CheckCircle2, ChevronRight, Lock } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Official Navy Header Bar */}
      <header className="bg-navy-900 border-b-2 border-gold-500 text-white sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 min-h-16 sm:min-h-20 py-2 sm:py-3 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center space-x-2 sm:space-x-3.5">
            <BrandLogo className="h-10 w-10 sm:h-12 sm:w-12 flex-shrink-0 rounded-full border-2 border-gold-400 bg-white shadow-inner" />
            <div className="min-w-0">
              <div className="text-[9px] sm:text-xs uppercase leading-tight tracking-wider sm:tracking-widest text-gold-400 font-semibold line-clamp-2">
                122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE
              </div>
              <h1 className="text-sm sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                12TH NGR, NFR-NL
              </h1>
              <p className="hidden sm:block text-xs text-slate-300">Recruitment & Selection System</p>
            </div>
          </div>

          <div className="flex flex-shrink-0 items-center space-x-1 sm:space-x-3">
            <Link
              href="/track"
              className="hidden sm:inline-flex items-center text-xs font-medium text-slate-200 hover:text-white px-3 py-1.5 rounded border border-navy-700 hover:border-gold-400/50 transition-colors"
            >
              Track Application
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center text-[10px] sm:text-xs font-semibold text-gold-400 hover:text-white px-2.5 sm:px-3.5 py-1.5 rounded bg-navy-800 hover:bg-navy-700 border border-gold-500/40 transition-colors shadow-sm"
            >
              <Lock className="w-3.5 h-3.5 mr-1.5 text-gold-400" />
              Staff Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-navy-900 via-navy-950 to-slate-900 text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C9A227_1px,transparent_1px)] [background-size:24px_24px]"></div>
        
        <div className="relative max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-navy-800/80 border border-gold-500/40 text-gold-300 text-xs font-semibold mb-6 uppercase tracking-wider">
            <Shield className="w-4 h-4 text-gold-400" />
            Recruitment Cycle 2027 Active
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Serve • Support • Strengthen
          </h2>
          <p className="mt-4 text-base sm:text-xl text-slate-300 max-w-2xl mx-auto font-light leading-relaxed">
            Do you have the heart of a volunteer? The 122nd Naval Combat Support Squadron Reserve welcomes professionals, specialists, students, and other individuals ready to serve our communities and strengthen the nation.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/apply"
              className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-navy-950 font-bold text-sm shadow-lg hover:shadow-gold-500/20 transition-all transform hover:-translate-y-0.5"
            >
              Apply Online Now
              <ArrowRight className="w-4 h-4 ml-2" />
            </Link>
            <Link
              href="/track"
              className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-lg bg-navy-800/90 hover:bg-navy-800 text-slate-100 font-semibold text-sm border border-slate-700 hover:border-gold-400 transition-colors"
            >
              Check Existing Application
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-gold-400" /> RA 10173 Privacy Protected
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-gold-400" /> 100% Free Online Processing
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-gold-400" /> Merit-Based Evaluation
            </span>
          </div>
        </div>
      </section>

      {/* Official 6-Step Recruitment Process Flowchart */}
      <section className="py-10 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs uppercase tracking-widest text-navy-700 font-bold">Standard Operating Procedure</div>
          <h3 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1">
            Official Recruitment Pathway
          </h3>
          <p className="text-slate-600 text-sm mt-2">
            Every application is evaluated with full transparency, integrity, and strict adherence to military standards.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            {
              step: '01',
              title: 'Announcement',
              desc: 'Official posting via command channels and QR access.',
              icon: Shield,
            },
            {
              step: '02',
              title: 'Online Application',
              desc: 'Submit personal, skill, and document details online.',
              icon: FileCheck,
            },
            {
              step: '03',
              title: 'Initial Screening',
              desc: 'Verify eligibility, requirements, and background.',
              icon: CheckCircle2,
            },
            {
              step: '04',
              title: 'Initial Interview',
              desc: 'Board interview on motivation and service readiness.',
              icon: Users,
            },
            {
              step: '05',
              title: 'Final Screening',
              desc: 'Psych, Physical Fitness, Health & Background checks.',
              icon: Award,
            },
            {
              step: '06',
              title: 'Endorsement',
              desc: 'Official commission & integration into the Reserve Force.',
              icon: Anchor,
            },
          ].map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-gold-600 bg-gold-50 px-2 py-0.5 rounded border border-gold-200">
                      STEP {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-navy-700" />
                  </div>
                  <h4 className="font-bold text-navy-900 text-sm mb-1.5">{item.title}</h4>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center text-[11px] text-navy-800 font-medium">
                  Fair & Transparent
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recruitment Team Portal Callout */}
      <section className="bg-slate-100 border-y border-slate-200 py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-800 uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-gold-600" />
              Recruitment Personnel & Board Members
            </div>
            <h4 className="text-lg sm:text-xl font-bold text-navy-900">
              Recruitment & Selection Tracker
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
              Authorized personnel can access the master applicant registry, conduct screenings, schedule interview boards, record fitness evaluations, and monitor pipeline health.
            </p>
          </div>
          <Link
            href="/login"
            className="w-full sm:w-auto justify-center inline-flex items-center px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-sm shadow transition-colors"
          >
            Access Tracker
            <ChevronRight className="w-4 h-4 ml-1.5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-navy-950 text-slate-400 border-t border-navy-900 py-8 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Anchor className="w-4 h-4 text-gold-400" />
            <span className="text-slate-200 font-semibold">122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE</span>
            <span>• Naval Reserve Command</span>
          </div>
          <div>
            Data privacy compliant under Republic Act 10173 (Data Privacy Act of 2012).
          </div>
        </div>
      </footer>
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users,
  UserPlus,
  CheckSquare,
  Calendar,
  Award,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  TrendingUp,
  MapPin,
  ChevronRight,
  Shield,
  Activity,
} from 'lucide-react';
import { DashboardMetrics } from './actions';
import { UserRole } from '@/types';
import { formatDate } from '@/lib/utils';

interface DashboardClientProps {
  metrics: DashboardMetrics;
  currentRole: UserRole;
}

export default function DashboardClient({ metrics, currentRole }: DashboardClientProps) {
  const statCards = [
    {
      title: 'Total Applicants',
      value: metrics.totalApplicants,
      subtitle: 'Registered in system',
      icon: Users,
      color: 'text-navy-900',
      bg: 'bg-navy-50',
      border: 'border-navy-200',
    },
    {
      title: 'New This Week',
      value: metrics.newThisWeek,
      subtitle: 'Last 7 days intake',
      icon: UserPlus,
      color: 'text-blue-700',
      bg: 'bg-blue-50',
      border: 'border-blue-200',
    },
    {
      title: 'For Screening',
      value: metrics.forScreening,
      subtitle: 'Pending eligibility check',
      icon: CheckSquare,
      color: 'text-amber-700',
      bg: 'bg-amber-50',
      border: 'border-amber-200',
    },
    {
      title: 'Interviews Scheduled',
      value: metrics.interviewsScheduled,
      subtitle: 'In board review stages',
      icon: Calendar,
      color: 'text-indigo-700',
      bg: 'bg-indigo-50',
      border: 'border-indigo-200',
    },
    {
      title: 'Shortlisted Pool',
      value: metrics.shortlisted,
      subtitle: 'Qualified candidates',
      icon: Activity,
      color: 'text-sky-700',
      bg: 'bg-sky-50',
      border: 'border-sky-200',
    },
    {
      title: 'Endorsed / Completed',
      value: metrics.completed,
      subtitle: 'Reserve force ready',
      icon: Award,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50',
      border: 'border-emerald-200',
    },
  ];

  const maxPipelineCount = Math.max(...metrics.pipelineStats.map((p) => p.count), 1);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] uppercase font-bold tracking-widest text-gold-600 mb-0.5">
            Armed Forces of the Philippines • Naval Reserve Command
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
            Recruitment Command Dashboard
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pipeline health, applicant distribution, and bottlenecks overview.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            href="/applicants"
            className="px-3.5 py-1.5 rounded-lg bg-navy-900 text-white font-bold text-xs shadow-2xs hover:bg-navy-800 transition-colors"
          >
            View Master List
          </Link>
        </div>
      </div>

      {/* 1. Stat Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`p-4 rounded-xl border bg-white shadow-2xs hover:shadow-xs transition-shadow flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {card.title}
                </span>
                <div className={`p-1.5 rounded-lg ${card.bg} ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {card.value}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">{card.subtitle}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Middle Row: Pipeline Funnel + Regional Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recruitment Pipeline Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-gold-600" />
                Recruitment Status Pipeline
              </h3>
              <p className="text-[11px] text-slate-500">
                Candidate progression across all 13 standard workflow states.
              </p>
            </div>
            <Link
              href="/applicants"
              className="text-xs font-semibold text-navy-800 hover:underline"
            >
              Filter Applicants →
            </Link>
          </div>

          <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
            {metrics.pipelineStats.map((item, idx) => {
              const widthPct = Math.round((item.count / maxPipelineCount) * 100);

              return (
                <div key={idx} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium truncate max-w-[220px]">{item.label}</span>
                    <span className="font-mono font-bold text-slate-900">{item.count}</span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.category === 'hold'
                          ? 'bg-amber-400'
                          : item.category === 'negative'
                          ? 'bg-rose-400'
                          : item.category === 'completed'
                          ? 'bg-emerald-500'
                          : 'bg-navy-900'
                      }`}
                      style={{ width: `${Math.max(widthPct, item.count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Regional / Provincial Distribution Bar Chart */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-gold-600" />
                Top Provinces & Regions
              </h3>
              <p className="text-[11px] text-slate-500">
                Geographic concentration of applicants.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {metrics.provinceStats.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No province data available yet.
              </div>
            ) : (
              metrics.provinceStats.map((p, idx) => (
                <div key={idx} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-800 truncate max-w-[180px]">
                      {p.province}
                    </span>
                    <span className="font-mono text-slate-500 text-[11px]">
                      {p.count} ({p.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gold-500 rounded-full"
                      style={{ width: `${p.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 3. "Needs Attention" List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Recruitment Bottlenecks: Needs Attention
            </h3>
            <p className="text-[11px] text-slate-500">
              Applicants with overdue follow-ups, stagnant status over 7 days, or unscheduled interviews.
            </p>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
            {metrics.needsAttention.length} Pending Actions
          </span>
        </div>

        {metrics.needsAttention.length === 0 ? (
          <div className="p-6 text-center text-xs text-emerald-800 bg-emerald-50 rounded-xl border border-emerald-200 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>All recruitment actions and follow-ups are up to date! Great job team.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {metrics.needsAttention.map((item, idx) => {
              const app = item.applicant;

              return (
                <div
                  key={idx}
                  className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 hover:border-navy-900 transition-colors flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-navy-900">
                        {app.applicant_number}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                          item.type === 'overdue_followup'
                            ? 'bg-red-100 text-red-800'
                            : item.type === 'unscheduled_interview'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.type.replace('_', ' ')}
                      </span>
                    </div>

                    <h4 className="font-bold text-xs text-slate-900">{app.full_name}</h4>
                    <p className="text-[11px] text-slate-600 leading-tight">{item.reason}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                    <span className="text-[10px] text-slate-400">
                      Status: {app.current_recruitment_status}
                    </span>
                    <Link
                      href={`/applicants/${app.id}`}
                      className="font-bold text-navy-900 hover:underline flex items-center"
                    >
                      Take Action <ChevronRight className="w-3 h-3 ml-0.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

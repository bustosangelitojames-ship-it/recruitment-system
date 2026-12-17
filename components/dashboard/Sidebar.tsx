'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Calendar,
  MessageSquare,
  FileText,
  Settings,
  Shield,
  LogOut,
  X,
  ClipboardList,
} from 'lucide-react';
import { UserRole } from '@/types';
import { logoutStaff } from '@/app/login/actions';
import BrandLogo from '@/components/BrandLogo';

interface SidebarProps {
  currentRole: UserRole;
  newApplicationsCount: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({
  currentRole,
  newApplicationsCount,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    {
      label: 'Applicants',
      href: '/applicants',
      icon: Users,
      badge: newApplicationsCount > 0 ? newApplicationsCount : undefined,
    },
    { label: 'Screening', href: '/screening', icon: CheckSquare },
    { label: 'Interview Tracker', href: '/interviews', icon: Calendar },
    { label: 'Communication Log', href: '/communication', icon: MessageSquare },
    { label: 'Applications (Raw)', href: '/applications', icon: FileText },
    ...(currentRole === 'admin'
      ? [
          { label: 'Lists & Settings', href: '/settings', icon: Settings, adminOnly: true },
          { label: 'Audit Log Report', href: '/audit-log', icon: ClipboardList, adminOnly: true },
        ]
      : []),
  ];

  const handleLogout = async () => {
    await logoutStaff();
    window.location.href = '/login';
  };

  const navContent = (
    <div className="flex flex-col h-full bg-navy-950 text-slate-300 border-r border-navy-900 select-none">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-navy-800/80 bg-navy-900">
        <Link href="/dashboard" className="flex items-center space-x-3">
          <BrandLogo className="h-9 w-9 rounded-full border-2 border-gold-400 bg-white shadow" />
          <div>
            <div className="text-[10px] uppercase tracking-widest text-gold-400 font-bold leading-none">
              Navy Reserve
            </div>
            <div className="text-sm font-bold text-white tracking-tight leading-tight">
              Recruitment Tracker
            </div>
          </div>
        </Link>
        <button
          onClick={onCloseMobile}
          className="lg:hidden text-slate-400 hover:text-white p-1"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role Badge */}
      <div className="px-5 py-3 bg-navy-900/40 border-b border-navy-800/50 flex items-center justify-between">
        <div className="flex items-center space-x-2 text-xs">
          <Shield className="w-3.5 h-3.5 text-gold-400" />
          <span className="text-[11px] uppercase tracking-wider text-slate-400">Role:</span>
          <span className="font-bold text-gold-300 capitalize">{currentRole.replace('_', ' ')}</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/dashboard'
              ? pathname === '/dashboard'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-gold-500 text-navy-950 shadow font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-navy-900/80'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-navy-950' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                />
                <span>{item.label}</span>
              </div>

              {item.badge !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive
                      ? 'bg-navy-950 text-gold-400'
                      : 'bg-gold-500 text-navy-950'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User & Logout Bar */}
      <div className="p-4 border-t border-navy-800/80 bg-navy-900/60">
        <div className="text-[11px] text-slate-400 mb-2 truncate">
          122nd Naval Combat Support Squadron Reserve
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg bg-navy-800/80 hover:bg-rose-950/60 hover:text-rose-200 text-slate-300 text-xs font-semibold border border-navy-700/60 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed Left) */}
      <aside className="hidden lg:block w-64 h-screen fixed inset-y-0 left-0 z-30 shadow-lg">
        {navContent}
      </aside>

      {/* Mobile Backdrop & Drawer */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative w-72 max-w-xs h-full z-10 shadow-xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}

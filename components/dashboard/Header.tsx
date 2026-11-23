'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, Shield, QrCode, ExternalLink } from 'lucide-react';
import { UserRole } from '@/types';
import { setDemoRole } from '@/app/login/actions';

interface HeaderProps {
  currentRole: UserRole;
  onOpenMobile: () => void;
  title?: string;
}

export default function Header({ currentRole, onOpenMobile, title }: HeaderProps) {
  const handleRoleChange = async (newRole: UserRole) => {
    await setDemoRole(newRole);
    window.location.reload();
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between shadow-xs">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onOpenMobile}
          className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-navy-900 hover:bg-slate-100"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-2">
          <span className="text-xs uppercase font-bold tracking-wider text-slate-400 hidden sm:inline">
            Tracker
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <h1 className="text-sm sm:text-base font-extrabold text-navy-950">
            {title || 'Navy Reserve Portal'}
          </h1>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Quick Apply Link / QR */}
        <Link
          href="/apply"
          target="_blank"
          className="hidden sm:inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-gold-500 hover:text-navy-900 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-gold-600" />
          <span>Public /apply</span>
        </Link>

        {/* Demo Role Switcher */}
        <div className="flex items-center space-x-1.5 bg-slate-100 rounded-lg p-1 border border-slate-200">
          <Shield className="w-3.5 h-3.5 text-navy-800 ml-1.5 hidden sm:inline" />
          <span className="text-[10px] font-bold uppercase text-slate-500 hidden md:inline">
            Role:
          </span>
          <select
            value={currentRole}
            onChange={(e) => handleRoleChange(e.target.value as UserRole)}
            className="text-xs font-bold text-navy-900 bg-transparent border-0 focus:ring-0 cursor-pointer py-0.5 pl-1 pr-6"
          >
            <option value="admin">Admin</option>
            <option value="recruiter">Recruiter</option>
            <option value="panel_member">Panel Member</option>
            <option value="viewer">Viewer</option>
          </select>
        </div>
      </div>
    </header>
  );
}

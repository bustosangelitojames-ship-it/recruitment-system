'use client';

import React, { useEffect, useState } from 'react';
import { UserRole } from '@/types';
import Sidebar from '@/components/dashboard/Sidebar';
import Header from '@/components/dashboard/Header';
import { logoutStaff } from '@/app/login/actions';

export default function DashboardShell({
  currentRole,
  newCount,
  children,
}: {
  currentRole: UserRole;
  newCount: number;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const idleTimeoutMs = 10 * 60 * 1000;
    const storageKey = 'nrr_last_activity';

    const recordActivity = () => {
      localStorage.setItem(storageKey, Date.now().toString());
    };

    recordActivity();
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach((event) => window.addEventListener(event, recordActivity, { passive: true }));

    const timer = window.setInterval(async () => {
      const lastActivity = Number(localStorage.getItem(storageKey));
      if (
        Number.isFinite(lastActivity) &&
        Date.now() - lastActivity >= idleTimeoutMs
      ) {
        window.clearInterval(timer);
        await logoutStaff();
        window.location.href = '/login?reason=session_timeout';
      }
    }, 15 * 1000);

    const syncActivity = (event: StorageEvent) => {
      if (event.key === storageKey && event.newValue) {
        localStorage.setItem(storageKey, event.newValue);
      }
    };
    window.addEventListener('storage', syncActivity);

    return () => {
      window.clearInterval(timer);
      events.forEach((event) => window.removeEventListener(event, recordActivity));
      window.removeEventListener('storage', syncActivity);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        currentRole={currentRole}
        newApplicationsCount={newCount}
        isOpenMobile={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <Header
          currentRole={currentRole}
          onOpenMobile={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

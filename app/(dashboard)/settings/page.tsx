import { redirect } from 'next/navigation';
import { fetchSettingsData } from './actions';
import SettingsClient from './SettingsClient';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Settings & QR Code | Navy Reserve Recruitment Tracker',
};

export default async function SettingsPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  if (currentRole !== 'admin') {
    redirect('/dashboard');
  }

  const data = await fetchSettingsData();

  return (
    <SettingsClient
      initialSettings={data.settings}
      applyUrl={data.applyUrl}
      qrCodeDataUrl={data.qrCodeDataUrl}
      provinces={data.provinces}
      skills={data.skills}
      personnel={data.personnel}
      criteria={data.criteria}
      profiles={data.profiles}
      currentRole={currentRole}
    />
  );
}

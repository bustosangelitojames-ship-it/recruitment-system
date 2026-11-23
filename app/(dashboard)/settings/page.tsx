import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { UserRole } from '@/types';
import { fetchSettingsData } from './actions';
import SettingsClient from './SettingsClient';

export const metadata = {
  title: 'Settings & QR Code | Navy Reserve Recruitment Tracker',
};

export default async function SettingsPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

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

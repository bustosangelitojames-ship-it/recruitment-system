import { redirect } from 'next/navigation';
import { fetchInterviewsData } from './actions';
import InterviewsClient from './InterviewsClient';
import { getCurrentStaffRole } from '@/lib/auth';

export const metadata = {
  title: 'Interview Tracker | Navy Reserve Recruitment Tracker',
};

export default async function InterviewsPage() {
  const currentRole = await getCurrentStaffRole();
  if (!currentRole) redirect('/login');

  const { interviews, applicants, personnel } = await fetchInterviewsData();

  return (
    <InterviewsClient
      initialInterviews={interviews}
      applicants={applicants}
      personnel={personnel}
      currentRole={currentRole}
    />
  );
}

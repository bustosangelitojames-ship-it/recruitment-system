import { cookies } from 'next/headers';
import { UserRole } from '@/types';
import { fetchInterviewsData } from './actions';
import InterviewsClient from './InterviewsClient';

export const metadata = {
  title: 'Interview Tracker | Navy Reserve Recruitment Tracker',
};

export default async function InterviewsPage() {
  const cookieStore = cookies();
  const currentRole = (cookieStore.get('nrr_demo_role')?.value as UserRole) || 'admin';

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

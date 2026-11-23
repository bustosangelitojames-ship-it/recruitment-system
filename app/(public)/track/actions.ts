'use server';

import { getApplicantByReference } from '@/lib/db';

export interface TrackingResult {
  found: boolean;
  applicantNumber?: string;
  applicantName?: string;
  dateApplied?: string;
  currentStatus?: string;
  stagePhase?: 'submitted' | 'screening' | 'interviews' | 'endorsement' | 'hold' | 'ended';
  message?: string;
}

export async function trackApplicationAction(
  referenceNumber: string,
  email: string
): Promise<TrackingResult> {
  if (!referenceNumber || !email) {
    return {
      found: false,
      message: 'Please enter both your Reference Number and Email Address.',
    };
  }

  const applicant = await getApplicantByReference(referenceNumber, email);

  if (!applicant) {
    return {
      found: false,
      message: 'No application matching this Reference Number and Email was found in our registry. Please check your spelling.',
    };
  }

  // Determine High-Level Public Phase (Strictly safe, non-sensitive)
  const status = applicant.current_recruitment_status.toLowerCase();
  let stagePhase: TrackingResult['stagePhase'] = 'submitted';

  if (status.includes('on hold')) {
    stagePhase = 'hold';
  } else if (status.includes('not proceeding') || status.includes('withdrawn')) {
    stagePhase = 'ended';
  } else if (status.includes('endorsement') || status.includes('completed')) {
    stagePhase = 'endorsement';
  } else if (status.includes('interview') || status.includes('shortlisted')) {
    stagePhase = 'interviews';
  } else if (status.includes('screening') || status.includes('clarification')) {
    stagePhase = 'screening';
  }

  // Obfuscate full name slightly for public display privacy
  const nameParts = applicant.full_name.split(' ');
  const safeName =
    nameParts.length > 1
      ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0]}.`
      : applicant.full_name;

  return {
    found: true,
    applicantNumber: applicant.applicant_number,
    applicantName: safeName,
    dateApplied: applicant.date_applied,
    currentStatus: applicant.current_recruitment_status,
    stagePhase,
  };
}

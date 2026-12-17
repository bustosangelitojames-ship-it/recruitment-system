export type UserRole = 'admin' | 'recruiter' | 'panel_member' | 'viewer';

export interface AuthAuditLog {
  id: string;
  event: 'LOGIN' | 'LOGOUT';
  staff_id?: string | null;
  staff_email?: string | null;
  staff_name?: string | null;
  ip_address?: string | null;
  browser?: string | null;
  device?: string | null;
  location?: string | null;
  user_agent?: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export type RecruitmentStatusCategory =
  | 'initial'
  | 'in_progress'
  | 'positive'
  | 'hold'
  | 'negative'
  | 'completed';

export interface LookupStatus {
  id: string;
  label: string;
  stage_order: number;
  category: RecruitmentStatusCategory;
  badge_color: string;
  is_terminal: boolean;
  requires_reason: boolean;
}

export interface LookupProvince {
  id: string;
  name: string;
  region: string;
}

export interface LookupSkill {
  id: string;
  name: string;
  category: string;
}

export interface LookupPersonnel {
  id: string;
  name: string;
  rank_or_title?: string | null;
  role: string;
  email?: string | null;
  is_active: boolean;
}

export interface LookupScreeningCriteria {
  id: string;
  title: string;
  category: 'eligibility' | 'skills' | 'general';
  description?: string | null;
  is_mandatory: boolean;
  sort_order: number;
}

export interface RecruitmentSettings {
  id: number;
  is_open: boolean;
  closes_at?: string | null;
  announcement: string;
  updated_at: string;
}

export type AvailabilityOption = 'Weekdays' | 'Weekends' | 'Both' | 'Flexible';

export type EligibilityStatus =
  | 'Eligible'
  | 'Ineligible'
  | 'Pending Verification'
  | 'Conditional';

export interface Applicant {
  id: string;
  applicant_number: string;
  date_applied: string;
  full_name: string;
  contact_number: string;
  email: string;
  province_city: string;
  current_profession: string;
  skills_specialization: string[];
  relevant_experience: string;
  availability: AvailabilityOption;
  eligibility_status: EligibilityStatus;
  current_recruitment_status: string;
  next_action?: string | null;
  next_action_due_date?: string | null;
  assigned_reviewer_id?: string | null;
  last_updated: string;
  remarks?: string | null;
  is_active: boolean;
  assigned_reviewer?: {
    id: string;
    full_name: string;
    role: string;
  } | null;
}

export interface Application {
  id: string;
  submitted_at: string;
  raw_data: Record<string, any>;
  consent_given: boolean;
  consent_text_version: string;
  ip_hash: string;
  applicant_id: string;
  applicant?: Applicant;
  files?: ApplicationFile[];
}

export interface ApplicationFile {
  id: string;
  application_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string;
  signed_url?: string;
}

export interface Screening {
  id: string;
  applicant_id: string;
  reviewer_id?: string | null;
  eligibility_checklist: Record<string, boolean>;
  skills_assessment: Record<string, any>;
  priority: 'High' | 'Medium' | 'Low';
  recommendation?: 'Proceed' | 'Clarify' | 'Hold' | 'Reject' | null;
  remarks?: string | null;
  screened_at: string;
  created_at: string;
  updated_at: string;
  reviewer?: Profile | null;
}

export type InterviewStage =
  | 'Initial'
  | 'Second'
  | 'Final'
  | 'Psych Test'
  | 'Physical Fitness Test'
  | 'Basic Health Screening'
  | 'Background Investigation';

export type InterviewAttendance = 'Pending' | 'Attended' | 'No-show' | 'Rescheduled';
export type InterviewResult = 'Passed' | 'Failed' | 'Pending';

export interface Interview {
  id: string;
  applicant_id: string;
  stage: InterviewStage;
  is_final_screening_component: boolean;
  date_time?: string | null;
  venue_or_link?: string | null;
  attendance: InterviewAttendance;
  result: InterviewResult;
  notes?: string | null;
  next_step?: string | null;
  created_at: string;
  updated_at: string;
  panel_members?: {
    id: string;
    user_id: string;
    notes?: string | null;
    profile?: Profile | null;
  }[];
}

export interface CommunicationLog {
  id: string;
  applicant_id: string;
  date_time: string;
  channel: 'Call' | 'SMS' | 'Email' | 'Messenger';
  outcome: string;
  follow_up_date?: string | null;
  notes?: string | null;
  logged_by_id?: string | null;
  created_at: string;
  logged_by?: Profile | null;
}

export interface StatusHistory {
  id: string;
  applicant_id: string;
  from_status: string;
  to_status: string;
  reason?: string | null;
  changed_by_id?: string | null;
  created_at: string;
  changed_by?: Profile | null;
}

export interface AuditLog {
  id: string;
  table_name: string;
  record_id: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  changed_by_id?: string | null;
  old_data?: Record<string, any> | null;
  new_data?: Record<string, any> | null;
  created_at: string;
  changed_by?: Profile | null;
}

import { createAdminClient } from '@/lib/supabase/admin';
import {
  Applicant,
  Application,
  ApplicationFile,
  RecruitmentSettings,
  StatusHistory,
} from '@/types';
import {
  INITIAL_LOOKUP_STATUSES,
  INITIAL_PROVINCES,
  INITIAL_SKILLS,
  INITIAL_PERSONNEL,
  INITIAL_CRITERIA,
  INITIAL_SETTINGS,
  SEED_APPLICANTS,
} from '@/lib/mock-data';

// Persistent in-memory cache for local preview when Supabase envs are not configured
const memoryStore = {
  applicants: [...SEED_APPLICANTS] as Applicant[],
  applications: [] as Application[],
  applicationFiles: [] as ApplicationFile[],
  statusHistory: [] as StatusHistory[],
  settings: { ...INITIAL_SETTINGS } as RecruitmentSettings,
  counter: 8,
};

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return Boolean(url && key && !url.includes('placeholder') && !key.includes('placeholder'));
}

export async function getRecruitmentSettings(): Promise<RecruitmentSettings> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from('recruitment_settings')
        .select('*')
        .eq('id', 1)
        .single();
      if (!error && data) return data as RecruitmentSettings;
      if (process.env.NODE_ENV === 'production') {
        throw new Error(error?.message || 'Recruitment settings are unavailable.');
      }
    } catch {
      if (process.env.NODE_ENV === 'production') throw new Error('Unable to connect to Supabase.');
      // Fall through to memoryStore
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Supabase is not configured for production submissions.');
  }
  return memoryStore.settings;
}

export async function updateRecruitmentSettings(
  updates: Partial<RecruitmentSettings>
): Promise<RecruitmentSettings> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from('recruitment_settings')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', 1)
        .select()
        .single();
      if (!error && data) return data as RecruitmentSettings;
    } catch {
      // Fall through to memoryStore
    }
  }
  memoryStore.settings = {
    ...memoryStore.settings,
    ...updates,
    updated_at: new Date().toISOString(),
  };
  return memoryStore.settings;
}

export async function checkDuplicateApplicant(
  email: string,
  contactNumber: string
): Promise<Applicant | null> {
  const normEmail = email.trim().toLowerCase();
  const cleanedContact = contactNumber.replace(/[\s\-()]/g, '');

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data } = await supabase
        .from('applicants')
        .select('*')
        .or(`email.ilike.${normEmail},contact_number.eq.${cleanedContact}`)
        .not('current_recruitment_status', 'in', '("Not Proceeding","Withdrawn")')
        .limit(1)
        .maybeSingle();

      if (data) return data as Applicant;
      return null;
    } catch (error) {
      if (process.env.NODE_ENV === 'production') throw error;
      // Fall through to memory store
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Supabase is not configured for production submissions.');
  }

  const found = memoryStore.applicants.find(
    (a) =>
      (a.email.toLowerCase() === normEmail ||
        a.contact_number.replace(/[\s\-()]/g, '') === cleanedContact) &&
      a.current_recruitment_status !== 'Not Proceeding' &&
      a.current_recruitment_status !== 'Withdrawn'
  );
  return found || null;
}

export async function createApplicantRecord({
  applicantData,
  rawSubmission,
  files,
  ipHash,
}: {
  applicantData: Omit<Applicant, 'id' | 'applicant_number' | 'date_applied' | 'last_updated'>;
  rawSubmission: Record<string, any>;
  files?: Array<{ name: string; type: string; size: number; base64?: string }>;
  ipHash: string;
}): Promise<{ applicant: Applicant; referenceNumber: string }> {
  const currentYear = 2027;

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();

      // Call database procedure for concurrency-safe applicant number
      const { data: refNumData, error: refError } = await supabase.rpc(
        'generate_applicant_number'
      );
      if ((refError || !refNumData) && process.env.NODE_ENV === 'production') {
        throw new Error(refError?.message || 'Failed to generate an applicant number.');
      }
      const referenceNumber =
        refError || !refNumData
          ? `OAN-${currentYear}-${String(Math.floor(Math.random() * 9000) + 1000)}`
          : (refNumData as string).replace(/^NRR-\d{4}-/, `OAN-${currentYear}-`);

      // 1. Insert Applicant
      const { data: applicant, error: appError } = await supabase
        .from('applicants')
        .insert({
          ...applicantData,
          applicant_number: referenceNumber,
          date_applied: new Date().toISOString(),
          last_updated: new Date().toISOString(),
          current_recruitment_status: 'New Application',
          eligibility_status: 'Pending Verification',
          next_action: 'Initial Document & Eligibility Screening',
          is_active: true,
        })
        .select()
        .single();

      if (appError || !applicant) {
        throw new Error(appError?.message || 'Failed to create applicant');
      }

      // 2. Insert Application (Raw snapshot)
      const { data: appSnapshot, error: rawError } = await supabase
        .from('applications')
        .insert({
          applicant_id: applicant.id,
          raw_data: rawSubmission,
          consent_given: true,
          consent_text_version: 'RA-10173-v1',
          ip_hash: ipHash,
          submitted_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (rawError || !appSnapshot) {
        const { error: rollbackError } = await supabase
          .from('applicants')
          .delete()
          .eq('id', applicant.id);
        if (rollbackError) console.error('Failed to roll back applicant after snapshot error:', rollbackError.message);
        throw new Error(rawError?.message || 'Failed to save the application snapshot.');
      }

      // 3. Upload and save files if provided
      if (files && files.length > 0 && appSnapshot) {
        for (const file of files) {
          if (!file.base64) continue;
          const buffer = Buffer.from(file.base64, 'base64');
          const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storagePath = `applicants/${referenceNumber}/${Date.now()}_${cleanName}`;

          const { error: uploadError } = await supabase.storage
            .from('applicant-documents')
            .upload(storagePath, buffer, {
              contentType: file.type,
              upsert: false,
            });

          if (!uploadError) {
            await supabase.from('application_files').insert({
              application_id: appSnapshot.id,
              storage_path: storagePath,
              file_name: file.name,
              mime_type: file.type,
              file_size: file.size,
              uploaded_at: new Date().toISOString(),
            });
          }
        }
      }

      // 4. Initial Status History record
      await supabase.from('status_history').insert({
        applicant_id: applicant.id,
        from_status: 'Online Portal',
        to_status: 'New Application',
        reason: 'Online application submitted via public portal',
        created_at: new Date().toISOString(),
      });

      return { applicant: applicant as Applicant, referenceNumber };
    } catch (e: any) {
      if (process.env.NODE_ENV === 'production') throw e;
      console.warn('Supabase insert failed, falling back to local memory store:', e.message);
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Supabase is not configured for production submissions.');
  }

  // Memory store fallback
  memoryStore.counter += 1;
  const numStr = String(memoryStore.counter).padStart(4, '0');
  const referenceNumber = `OAN-${currentYear}-${numStr}`;

  const newApplicant: Applicant = {
    ...applicantData,
    id: `app-${Date.now()}`,
    applicant_number: referenceNumber,
    date_applied: new Date().toISOString(),
    last_updated: new Date().toISOString(),
    current_recruitment_status: 'New Application',
    eligibility_status: 'Pending Verification',
    next_action: 'Initial Document & Eligibility Screening',
    next_action_due_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    is_active: true,
  };

  memoryStore.applicants.unshift(newApplicant);

  const newAppSnapshot: Application = {
    id: `raw-${Date.now()}`,
    submitted_at: new Date().toISOString(),
    raw_data: rawSubmission,
    consent_given: true,
    consent_text_version: 'RA-10173-v1',
    ip_hash: ipHash,
    applicant_id: newApplicant.id,
    applicant: newApplicant,
  };

  if (files && files.length > 0) {
    newAppSnapshot.files = files.map((f, idx) => ({
      id: `file-${Date.now()}-${idx}`,
      application_id: newAppSnapshot.id,
      storage_path: `applicants/${referenceNumber}/${f.name}`,
      file_name: f.name,
      mime_type: f.type,
      file_size: f.size,
      uploaded_at: new Date().toISOString(),
    }));
  }

  memoryStore.applications.unshift(newAppSnapshot);

  memoryStore.statusHistory.unshift({
    id: `sh-${Date.now()}`,
    applicant_id: newApplicant.id,
    from_status: 'Online Portal',
    to_status: 'New Application',
    reason: 'Application submitted via public portal',
    created_at: new Date().toISOString(),
  });

  return { applicant: newApplicant, referenceNumber };
}

export async function getApplicantByReference(
  referenceNumber: string,
  email: string
): Promise<Applicant | null> {
  const normRef = referenceNumber.trim().toUpperCase();
  const normEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data } = await supabase
        .from('applicants')
        .select('*')
        .eq('applicant_number', normRef)
        .ilike('email', normEmail)
        .maybeSingle();

      if (data) return data as Applicant;
      return null;
    } catch {
      // Fall through
    }
  }

  return (
    memoryStore.applicants.find(
      (a) =>
        a.applicant_number.toUpperCase() === normRef &&
        a.email.toLowerCase() === normEmail
    ) || null
  );
}

export function getMemoryStore() {
  return memoryStore;
}

'use server';

import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured, getMemoryStore, checkDuplicateApplicant, createApplicantRecord } from '@/lib/db';
import { Application, AvailabilityOption } from '@/types';
import { getSignedFileUrl } from '@/lib/storage';
import { hashIp } from '@/lib/security';
import { getCurrentStaffRole } from '@/lib/auth';

export async function fetchRawApplications(): Promise<Application[]> {
  if (!(await getCurrentStaffRole())) throw new Error('Authentication required.');

  if (isSupabaseConfigured()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from('applications')
        .select('*, applicant:applicant_id(*), files:application_files(*)')
        .order('submitted_at', { ascending: false });

      if (!error && data) {
        // Resolve signed URLs for files
        const applications = await Promise.all(
          data.map(async (app: any) => {
            const filesWithUrls = await Promise.all(
              (app.files || []).map(async (f: any) => ({
                ...f,
                signed_url: await getSignedFileUrl(f.storage_path),
              }))
            );
            return {
              ...app,
              files: filesWithUrls,
            } as Application;
          })
        );
        return applications;
      }
    } catch {
      // Fall through
    }
  }

  // Memory store fallback
  const mem = getMemoryStore();
  const rawList = [...mem.applications];

  // If memory store had mock applicants without explicit raw snapshots, generate them
  if (rawList.length === 0 && mem.applicants.length > 0) {
    mem.applicants.forEach((a) => {
      mem.applications.push({
        id: `raw-${a.id}`,
        applicant_id: a.id,
        submitted_at: a.date_applied,
        raw_data: {
          fullName: a.full_name,
          contactNumber: a.contact_number,
          email: a.email,
          provinceCity: a.province_city,
          currentProfession: a.current_profession,
          skillsSpecialization: a.skills_specialization,
          relevantExperience: a.relevant_experience,
          availability: a.availability,
        },
        consent_given: true,
        consent_text_version: 'RA-10173-v1',
        ip_hash: '9f86d081884c7d659a2feaa0c55ad015',
        applicant: a,
        files: [],
      });
    });
  }

  return mem.applications.map((app) => ({
    ...app,
    applicant: mem.applicants.find((a) => a.id === app.applicant_id),
  }));
}

export async function importLegacyGoogleFormsCSV(csvString: string) {
  const currentRole = await getCurrentStaffRole();

  if (currentRole !== 'admin') {
    return { error: 'Access denied: Only Admins can import legacy applications.' };
  }

  try {
    const lines = csvString
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return { error: 'CSV file is empty or missing headers.' };
    }

    // Basic CSV parser accounting for quotes
    const parseCSVLine = (text: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (char === '"' && text[i + 1] === '"') {
          current += '"';
          i++;
        } else if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim());
      return result;
    };

    const header = parseCSVLine(lines[0]).map((h) => h.toLowerCase());
    let importedCount = 0;
    let skippedDuplicates = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = parseCSVLine(lines[i]);
      if (cols.length < 3) continue;

      // Extract values by column position or name
      const fullName = cols[1] || cols[0];
      const contactNumber = cols[2] || '09000000000';
      const email = cols[3] || `${fullName.toLowerCase().replace(/[^a-z]/g, '')}@example.ph`;
      const provinceCity = cols[4] || 'Metro Manila - Manila';
      const currentProfession = cols[5] || 'Civilian Professional';
      const skillsStr = cols[6] || 'Operations';
      const relevantExperience = cols[7] || 'Imported legacy record from Google Forms.';
      const availability = (cols[8] as AvailabilityOption) || 'Weekends';

      // Duplicate Check
      const existing = await checkDuplicateApplicant(email, contactNumber);
      if (existing) {
        skippedDuplicates++;
        continue;
      }

      const skillsList = skillsStr.split(';').map((s) => s.trim()).filter(Boolean);

      await createApplicantRecord({
        applicantData: {
          full_name: fullName,
          contact_number: contactNumber,
          email,
          province_city: provinceCity,
          current_profession: currentProfession,
          skills_specialization: skillsList.length > 0 ? skillsList : ['General Reserve Service'],
          relevant_experience: relevantExperience,
          availability: availability as AvailabilityOption,
          eligibility_status: 'Pending Verification',
          current_recruitment_status: 'New Application',
          next_action: 'Verify legacy Google Form submission',
          next_action_due_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
          assigned_reviewer_id: null,
          remarks: 'Imported from legacy Google Form dataset.',
          is_active: true,
        },
        rawSubmission: {
          fullName,
          contactNumber,
          email,
          provinceCity,
          currentProfession,
          skillsSpecialization: skillsList,
          relevantExperience,
          availability,
          importedFrom: 'Google Forms CSV',
          importedAt: new Date().toISOString(),
        },
        ipHash: hashIp('legacy-import'),
      });

      importedCount++;
    }

    revalidatePath('/applicants');
    revalidatePath('/applications');
    revalidatePath('/dashboard');

    return {
      success: true,
      importedCount,
      skippedDuplicates,
      message: `Successfully imported ${importedCount} applicant(s). Skipped ${skippedDuplicates} duplicate record(s).`,
    };
  } catch (err: any) {
    return { error: `Failed to process CSV file: ${err.message}` };
  }
}

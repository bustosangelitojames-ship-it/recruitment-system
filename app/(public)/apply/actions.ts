'use server';

import { headers } from 'next/headers';
import { applicationSchema } from '@/lib/validators/application';
import { hashIp, checkRateLimit, sanitizeText } from '@/lib/security';
import {
  getRecruitmentSettings,
  checkDuplicateApplicant,
  createApplicantRecord,
} from '@/lib/db';
import { AvailabilityOption } from '@/types';

export interface SubmitApplicationResult {
  success?: boolean;
  duplicate?: boolean;
  referenceNumber?: string;
  fullName?: string;
  email?: string;
  message?: string;
  errors?: Record<string, string>;
}

export async function submitApplicationAction(
  formData: FormData
): Promise<SubmitApplicationResult> {
  try {
    // 1. IP & Rate Limiting
    const headerList = headers();
    const forwardedFor = headerList.get('x-forwarded-for') || '';
    const rawIp = forwardedFor.split(',')[0].trim() || '127.0.0.1';
    const ipHash = hashIp(rawIp);

    const rateLimit = checkRateLimit(ipHash);
    if (!rateLimit.allowed) {
      return {
        message: `Too many submissions from your network. Please wait ${rateLimit.retryAfterSeconds} seconds before trying again.`,
      };
    }

    // 2. Recruitment Open/Closed Check
    const settings = await getRecruitmentSettings();
    if (!settings.is_open) {
      return {
        message:
          settings.announcement ||
          'Online applications for the 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE are currently closed.',
      };
    }

    // 3. Extract Fields
    const fullName = sanitizeText(formData.get('fullName') as string);
    const contactNumber = sanitizeText(formData.get('contactNumber') as string);
    const email = sanitizeText(formData.get('email') as string).toLowerCase();
    const provinceCity = sanitizeText(formData.get('provinceCity') as string);
    const currentProfession = sanitizeText(formData.get('currentProfession') as string);
    const relevantExperience = sanitizeText(formData.get('relevantExperience') as string);
    const availability = sanitizeText(formData.get('availability') as string);
    const otherSkillText = sanitizeText(formData.get('otherSkillText') as string);
    const privacyConsentRaw = formData.get('privacyConsent');
    const privacyConsent = privacyConsentRaw === 'true' || privacyConsentRaw === 'on';
    const website_hp = formData.get('website_hp') as string;

    // Multi-select skills
    const rawSkills = formData.getAll('skillsSpecialization') as string[];
    let skillsSpecialization = rawSkills.filter(Boolean);
    if (otherSkillText) {
      skillsSpecialization.push(`Other: ${otherSkillText}`);
    }

    // 4. Honeypot check
    if (website_hp && website_hp.length > 0) {
      // Spam silently rejected
      return {
        success: true,
        referenceNumber: 'OAN-2027-SPAM',
        message: 'Application received.',
      };
    }

    // 5. Zod Validation
    const validationResult = applicationSchema.safeParse({
      fullName,
      contactNumber,
      email,
      provinceCity,
      currentProfession,
      skillsSpecialization,
      otherSkillText,
      relevantExperience,
      availability,
      privacyConsent,
      website_hp,
    });

    if (!validationResult.success) {
      const fieldErrors: Record<string, string> = {};
      const issues = validationResult.error.issues || [];
      issues.forEach((err) => {
        const path = String(err.path[0] || 'form');
        if (!fieldErrors[path]) {
          fieldErrors[path] = err.message;
        }
      });
      return {
        message: 'Please review and correct the errors below.',
        errors: fieldErrors,
      };
    }

    // 6. Duplicate Protection Check
    const existing = await checkDuplicateApplicant(email, contactNumber);
    if (existing) {
      return {
        duplicate: true,
        referenceNumber: existing.applicant_number,
        fullName: existing.full_name,
        email: existing.email,
        message: `An active application (${existing.applicant_number}) under this contact details is already registered with current status "${existing.current_recruitment_status}". You do not need to submit another application.`,
      };
    }

    // 7. Optional File Processing (Resume or Valid ID)
    const filesToUpload: Array<{ name: string; type: string; size: number; base64?: string }> = [];
    const attachedFile = formData.get('documentFile') as File | null;

    if (attachedFile && attachedFile.size > 0) {
      // Max 5 MB check
      if (attachedFile.size > 5 * 1024 * 1024) {
        return {
          errors: {
            documentFile: 'Attached file exceeds the maximum allowed size of 5 MB.',
          },
        };
      }

      // MIME check (PDF, JPG, PNG)
      const allowedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/jpg',
        'image/png',
      ];
      if (!allowedTypes.includes(attachedFile.type)) {
        return {
          errors: {
            documentFile: 'Only PDF, JPG, and PNG files are accepted.',
          },
        };
      }

      const arrayBuffer = await attachedFile.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      filesToUpload.push({
        name: attachedFile.name,
        type: attachedFile.type,
        size: attachedFile.size,
        base64,
      });
    }

    // 8. Raw Submission snapshot payload
    const rawSubmission = {
      fullName,
      contactNumber,
      email,
      provinceCity,
      currentProfession,
      skillsSpecialization,
      relevantExperience,
      availability,
      submittedVia: 'Web Portal',
      clientUserAgent: headerList.get('user-agent') || 'Unknown',
      timestamp: new Date().toISOString(),
      filesCount: filesToUpload.length,
    };

    // 9. Create Applicant in Database
    const { applicant, referenceNumber } = await createApplicantRecord({
      applicantData: {
        full_name: fullName,
        contact_number: contactNumber,
        email,
        province_city: provinceCity,
        current_profession: currentProfession,
        skills_specialization: skillsSpecialization,
        relevant_experience: relevantExperience,
        availability: availability as AvailabilityOption,
        eligibility_status: 'Pending Verification',
        current_recruitment_status: 'New Application',
        next_action: 'Initial Document & Eligibility Screening',
        next_action_due_date: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
        assigned_reviewer_id: null,
        remarks: 'Submitted via public online portal.',
        is_active: true,
      },
      rawSubmission,
      files: filesToUpload,
      ipHash,
    });

    // 10. Optional Resend Email Confirmation
    if (process.env.RESEND_API_KEY) {
      try {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: process.env.RESEND_FROM_EMAIL || 'recruitment@navyreserve.mil.ph',
            to: email,
            subject: `[Navy Reserve] Application Received - ${referenceNumber}`,
            html: `
              <h2>122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE</h2>
              <p>Dear ${fullName},</p>
              <p>Your online application for the Philippine Navy Reserve has been successfully received.</p>
              <p><strong>Your Reference Number:</strong> ${referenceNumber}</p>
              <p>Next Steps: Initial Document Screening & Eligibility Verification.</p>
              <p>Serve • Support • Strengthen</p>
            `,
          }),
        });
      } catch (emailErr) {
        console.warn('Optional confirmation email failed:', emailErr);
      }
    }

    return {
      success: true,
      referenceNumber,
      fullName: applicant.full_name,
      email: applicant.email,
    };
  } catch (err: any) {
    console.error('Application submission error:', err);
    return {
      message: 'A technical error occurred while submitting your application. Please try again.',
    };
  }
}

import { z } from 'zod';

export const PH_PHONE_REGEX = /^(09\d{9}|\+639\d{9})$/;

export const applicationSchema = z.object({
  fullName: z
    .string()
    .min(3, 'Full Name must be at least 3 characters')
    .max(100, 'Full Name cannot exceed 100 characters')
    .trim(),
  contactNumber: z
    .string()
    .trim()
    .refine((val) => {
      const cleaned = val.replace(/[\s\-()]/g, '');
      return PH_PHONE_REGEX.test(cleaned);
    }, 'Please enter a valid Philippine mobile number (e.g., 09171234567 or +639171234567)'),
  email: z
    .string()
    .email('Please enter a valid email address')
    .max(120, 'Email cannot exceed 120 characters')
    .trim()
    .toLowerCase(),
  provinceCity: z
    .string()
    .min(2, 'Please select your Province or City')
    .trim(),
  currentProfession: z
    .string()
    .min(2, 'Current Profession is required')
    .max(100, 'Current Profession cannot exceed 100 characters')
    .trim(),
  skillsSpecialization: z
    .array(z.string())
    .min(1, 'Please select at least one skill or specialization'),
  otherSkillText: z.string().optional(),
  relevantExperience: z
    .string()
    .min(10, 'Please describe your relevant experience (at least 10 characters)')
    .max(1500, 'Experience description cannot exceed 1500 characters')
    .trim(),
  availability: z.enum(['Weekdays', 'Weekends', 'Both', 'Flexible'], {
    message: 'Please select your training and drill availability',
  }),
  privacyConsent: z.literal(true, {
    message: 'You must review and agree to the Data Privacy Notice to submit',
  }),
  // Honeypot field (must remain empty)
  website_hp: z.string().max(0, 'Spam detected').optional(),
});

export type ApplicationInput = z.infer<typeof applicationSchema>;

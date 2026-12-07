'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Anchor,
  Shield,
  CheckCircle2,
  AlertCircle,
  FileText,
  User,
  Briefcase,
  ArrowRight,
  ArrowLeft,
  Upload,
  Lock,
  Clock,
  Printer,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { LookupProvince, LookupSkill } from '@/types';
import { submitApplicationAction, SubmitApplicationResult } from './actions';

interface ApplicationFormProps {
  provinces: LookupProvince[];
  skills: LookupSkill[];
  isOpen: boolean;
  announcement?: string;
}

const STORAGE_KEY = 'nrr_application_draft_v1';

export default function ApplicationForm({
  provinces,
  skills,
  isOpen,
  announcement,
}: ApplicationFormProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Form Fields
  const [fullName, setFullName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [email, setEmail] = useState('');
  const [provinceCity, setProvinceCity] = useState('');
  const [currentProfession, setCurrentProfession] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [otherSkillText, setOtherSkillText] = useState('');
  const [hasOtherSkill, setHasOtherSkill] = useState(false);
  const [relevantExperience, setRelevantExperience] = useState('');
  const [availability, setAvailability] = useState<'Weekdays' | 'Weekends' | 'Both' | 'Flexible'>('Weekends');
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [websiteHp, setWebsiteHp] = useState(''); // Honeypot

  // State & Feedback
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitApplicationResult | null>(null);

  // 1. Recover Draft from LocalStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.fullName) setFullName(parsed.fullName);
        if (parsed.contactNumber) setContactNumber(parsed.contactNumber);
        if (parsed.email) setEmail(parsed.email);
        if (parsed.provinceCity) setProvinceCity(parsed.provinceCity);
        if (parsed.currentProfession) setCurrentProfession(parsed.currentProfession);
        if (parsed.selectedSkills) setSelectedSkills(parsed.selectedSkills);
        if (parsed.hasOtherSkill) setHasOtherSkill(parsed.hasOtherSkill);
        if (parsed.otherSkillText) setOtherSkillText(parsed.otherSkillText);
        if (parsed.relevantExperience) setRelevantExperience(parsed.relevantExperience);
        if (parsed.availability) setAvailability(parsed.availability);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // 2. Autosave to LocalStorage whenever inputs change
  useEffect(() => {
    if (submitResult?.success) return; // Do not save after successful submission
    const draft = {
      fullName,
      contactNumber,
      email,
      provinceCity,
      currentProfession,
      selectedSkills,
      hasOtherSkill,
      otherSkillText,
      relevantExperience,
      availability,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }, [
    fullName,
    contactNumber,
    email,
    provinceCity,
    currentProfession,
    selectedSkills,
    hasOtherSkill,
    otherSkillText,
    relevantExperience,
    availability,
    submitResult,
  ]);

  // If recruitment is closed by Admin
  if (!isOpen) {
    return (
      <div className="max-w-2xl mx-auto my-6 sm:my-12 bg-white rounded-2xl border border-slate-200 p-4 sm:p-12 shadow-sm text-center">
        <div className="w-16 h-16 rounded-full bg-amber-50 border-2 border-amber-300 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <Clock className="w-8 h-8" />
        </div>
        <div className="text-xs font-bold uppercase tracking-widest text-navy-800 mb-1">
          122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE
        </div>
        <h2 className="text-2xl font-black text-navy-950 mb-3">
          Applications are Currently Closed
        </h2>
        <p className="text-slate-600 text-sm leading-relaxed max-w-lg mx-auto mb-6">
          {announcement ||
            'The regular online application window is currently closed for this recruitment cycle. Please monitor our official command announcements for upcoming intake schedules.'}
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/track"
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-navy-900 text-white font-semibold text-xs shadow hover:bg-navy-800 transition-colors"
          >
            Check Existing Application Status
          </Link>
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
          >
            Return to Homepage
          </Link>
        </div>
      </div>
    );
  }

  // Handle Skill toggle
  const toggleSkill = (skillName: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillName) ? prev.filter((s) => s !== skillName) : [...prev, skillName]
    );
    if (errors.skillsSpecialization) {
      setErrors((prev) => ({ ...prev, skillsSpecialization: '' }));
    }
  };

  // Step 1 Validation
  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    if (!fullName.trim() || fullName.trim().length < 3) {
      newErrors.fullName = 'Please enter your complete legal name (at least 3 characters)';
    }
    const cleanPhone = contactNumber.replace(/[\s\-()]/g, '');
    if (!/^(09\d{9}|\+639\d{9})$/.test(cleanPhone)) {
      newErrors.contactNumber = 'Enter a valid Philippine mobile number (e.g. 09171234567 or +639171234567)';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Enter a valid email address';
    }
    if (!provinceCity.trim()) {
      newErrors.provinceCity = 'Please select your province or city of residence';
    }
    if (!currentProfession.trim() || currentProfession.trim().length < 2) {
      newErrors.currentProfession = 'Current profession or occupation is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Step 2 Validation
  const validateStep2 = () => {
    const newErrors: Record<string, string> = {};
    if (selectedSkills.length === 0 && (!hasOtherSkill || !otherSkillText.trim())) {
      newErrors.skillsSpecialization = 'Please select at least one skill or specialization';
    }
    if (hasOtherSkill && !otherSkillText.trim()) {
      newErrors.otherSkillText = 'Please specify your other skill or technical background';
    }
    if (!relevantExperience.trim() || relevantExperience.trim().length < 10) {
      newErrors.relevantExperience = 'Please provide a brief summary of your experience (at least 10 characters)';
    }
    if (documentFile && documentFile.size > 5 * 1024 * 1024) {
      newErrors.documentFile = 'Attached document exceeds 5 MB. Please upload a smaller file.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!privacyConsent) {
      setErrors({ privacyConsent: 'You must agree to the Data Privacy Notice to submit your application.' });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const formData = new FormData();
      formData.append('fullName', fullName);
      formData.append('contactNumber', contactNumber);
      formData.append('email', email);
      formData.append('provinceCity', provinceCity);
      formData.append('currentProfession', currentProfession);
      selectedSkills.forEach((s) => formData.append('skillsSpecialization', s));
      if (hasOtherSkill && otherSkillText.trim()) {
        formData.append('otherSkillText', otherSkillText.trim());
      }
      formData.append('relevantExperience', relevantExperience);
      formData.append('availability', availability);
      formData.append('privacyConsent', 'true');
      formData.append('website_hp', websiteHp);
      if (documentFile) {
        formData.append('documentFile', documentFile);
      }

      const res = await submitApplicationAction(formData);

      if (res.errors) {
        setErrors(res.errors);
        if (res.errors.fullName || res.errors.contactNumber || res.errors.email || res.errors.provinceCity) {
          setCurrentStep(1);
        } else if (res.errors.skillsSpecialization || res.errors.relevantExperience || res.errors.documentFile) {
          setCurrentStep(2);
        }
      } else {
        setSubmitResult(res);
        if (res.success) {
          localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      setErrors({ form: 'An unexpected connection error occurred. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // CONFIRMATION VIEW (AFTER SUBMIT)
  // -------------------------------------------------------------
  if (submitResult) {
    if (submitResult.duplicate) {
      return (
        <div className="max-w-2xl mx-auto my-8 bg-white rounded-2xl border border-amber-200 p-8 sm:p-10 shadow-sm">
          <div className="w-14 h-14 rounded-full bg-amber-50 border-2 border-amber-400 text-amber-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-100 px-3 py-1 rounded-full">
              Existing Application Found
            </span>
            <h2 className="text-2xl font-black text-navy-950 mt-3 mb-2">
              Application Already in Process
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed mb-6">
              {submitResult.message}
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 max-w-md mx-auto text-left mb-6 space-y-2">
              <div className="text-xs text-slate-500 uppercase tracking-wider font-semibold">
                Reference Number
              </div>
              <div className="text-xl font-mono font-bold text-navy-900 tracking-wider">
                {submitResult.referenceNumber}
              </div>
              <div className="text-xs text-slate-600">
                Registered to: <strong className="text-slate-800">{submitResult.fullName}</strong> ({submitResult.email})
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href={`/track?ref=${submitResult.referenceNumber}&email=${encodeURIComponent(submitResult.email || '')}`}
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-navy-900 text-white font-bold text-xs shadow hover:bg-navy-800 transition-colors"
              >
                Track This Application
              </Link>
              <Link
                href="/"
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors"
              >
                Back to Homepage
              </Link>
            </div>
          </div>
        </div>
      );
    }

    if (submitResult.success) {
      return (
        <div className="max-w-2xl mx-auto my-8 bg-white rounded-2xl border border-slate-200 shadow-md overflow-hidden">
          {/* Header */}
          <div className="bg-navy-900 border-b-2 border-gold-500 text-white p-6 sm:p-8 text-center relative">
            <div className="w-16 h-16 rounded-full bg-navy-800 border-2 border-gold-400 text-gold-400 flex items-center justify-center mx-auto mb-3 shadow">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="text-xs font-bold uppercase tracking-widest text-gold-400">
              122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
              Application Successfully Submitted
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-md mx-auto">
              Welcome aboard, applicant. Your preliminary record is now securely registered in our recruitment system.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Reference Number Banner */}
            <div className="bg-gold-50 border-2 border-gold-300 rounded-xl p-5 text-center">
              <div className="text-xs font-bold uppercase tracking-wider text-gold-800 mb-1">
                Official Reference Number
              </div>
              <div className="text-2xl sm:text-3xl font-mono font-black text-navy-950 tracking-widest py-1">
                {submitResult.referenceNumber}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                Please save or take a screenshot of this number for all inquiries and tracking.
              </div>
            </div>

            {/* What Happens Next Roadmap */}
            <div>
              <h3 className="text-sm font-bold text-navy-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <ChevronRight className="w-4 h-4 text-gold-500" /> What Happens Next
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="font-bold text-navy-900 mb-0.5">1. Initial Screening</div>
                  <p className="text-slate-600">Verification of age, citizenship, clearances, and professional qualifications.</p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="font-bold text-navy-900 mb-0.5">2. Initial Interview</div>
                  <p className="text-slate-600">Board discussion on your motivation, availability, and unit assignment.</p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="font-bold text-navy-900 mb-0.5">3. Final Screening</div>
                  <p className="text-slate-600">Psychological Test, Physical Fitness Test, Health Check & Background Check.</p>
                </div>
                <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="font-bold text-navy-900 mb-0.5">4. Endorsement</div>
                  <p className="text-slate-600">Special Order preparation and commissioning / enlistment into the Reserve Force.</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium text-xs hover:bg-slate-50 transition-colors"
              >
                <Printer className="w-4 h-4 mr-1.5" /> Print Confirmation
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Link
                  href={`/track?ref=${submitResult.referenceNumber}&email=${encodeURIComponent(submitResult.email || '')}`}
                  className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-navy-900 text-white font-bold text-xs shadow hover:bg-navy-800 transition-colors"
                >
                  Track Application Status <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // -------------------------------------------------------------
  // 3-STEP APPLICATION WIZARD
  // -------------------------------------------------------------
  return (
    <div className="max-w-2xl mx-auto my-4 sm:my-8">
      {/* Progress Indicator */}
      <div className="mb-6 bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-semibold">
          <div className={`flex items-center gap-2 ${currentStep >= 1 ? 'text-navy-900' : 'text-slate-400'}`}>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                currentStep > 1
                  ? 'bg-emerald-600 text-white'
                  : currentStep === 1
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {currentStep > 1 ? '✓' : '1'}
            </span>
            <span className="hidden sm:inline">Personal Details</span>
          </div>

          <div className="w-8 sm:w-16 h-0.5 bg-slate-200">
            <div className={`h-full bg-navy-900 transition-all ${currentStep >= 2 ? 'w-full' : 'w-0'}`} />
          </div>

          <div className={`flex items-center gap-2 ${currentStep >= 2 ? 'text-navy-900' : 'text-slate-400'}`}>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                currentStep > 2
                  ? 'bg-emerald-600 text-white'
                  : currentStep === 2
                  ? 'bg-navy-900 text-white'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {currentStep > 2 ? '✓' : '2'}
            </span>
            <span className="hidden sm:inline">Skills & Experience</span>
          </div>

          <div className="w-8 sm:w-16 h-0.5 bg-slate-200">
            <div className={`h-full bg-navy-900 transition-all ${currentStep >= 3 ? 'w-full' : 'w-0'}`} />
          </div>

          <div className={`flex items-center gap-2 ${currentStep >= 3 ? 'text-navy-900' : 'text-slate-400'}`}>
            <span
              className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                currentStep === 3 ? 'bg-navy-900 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              3
            </span>
            <span className="hidden sm:inline">Review & Submit</span>
          </div>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Banner */}
        <div className="bg-navy-900 text-white px-4 sm:px-6 py-4 sm:py-5 border-b-2 border-gold-500">
          <div className="text-xs uppercase tracking-widest text-gold-400 font-bold flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-gold-400" />
            Official Application Form
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mt-0.5">
            Join the 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            Fill out all required details accurately. Autosaved locally so your progress is never lost.
          </p>
        </div>

        {/* Global Error Banner */}
        {(errors.form || errors.message) && (
          <div className="m-6 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            <span>{errors.form || errors.message}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 sm:p-8 space-y-5 sm:space-y-6">
          {/* Honeypot Field (hidden) */}
          <div className="hidden" aria-hidden="true">
            <input
              type="text"
              name="website_hp"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHp}
              onChange={(e) => setWebsiteHp(e.target.value)}
            />
          </div>

          {/* ---------------- STEP 1: PERSONAL DETAILS ---------------- */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                  <User className="w-4 h-4 text-navy-700" /> Step 1: Personal Details
                </h3>
                <p className="text-xs text-slate-500">Enter your primary identification and contact information.</p>
              </div>

              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Juan Dela Cruz, Jr."
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                    errors.fullName ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-navy-900'
                  } focus:outline-none focus:ring-2`}
                />
                {errors.fullName ? (
                  <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-400">First Name, Middle Name, Last Name, and Suffix (if any)</p>
                )}
              </div>

              {/* Contact Number & Email Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Mobile Contact Number <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="09171234567"
                    value={contactNumber}
                    onChange={(e) => {
                      setContactNumber(e.target.value);
                      if (errors.contactNumber) setErrors((prev) => ({ ...prev, contactNumber: '' }));
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                      errors.contactNumber ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-navy-900'
                    } focus:outline-none focus:ring-2`}
                  />
                  {errors.contactNumber ? (
                    <p className="mt-1 text-xs text-red-600">{errors.contactNumber}</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-slate-400">Philippine mobile format (09XXXXXXXXX)</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="juan.delacruz@example.ph"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                      errors.email ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-navy-900'
                    } focus:outline-none focus:ring-2`}
                  />
                  {errors.email ? (
                    <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-slate-400">Used for status updates & interview invitations</p>
                  )}
                </div>
              </div>

              {/* Province / City Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Province / City of Residence <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={provinceCity}
                  onChange={(e) => {
                    setProvinceCity(e.target.value);
                    if (errors.provinceCity) setErrors((prev) => ({ ...prev, provinceCity: '' }));
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white ${
                    errors.provinceCity ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-navy-900'
                  } focus:outline-none focus:ring-2`}
                >
                  <option value="">-- Select Your Province or City --</option>
                  {provinces.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} ({p.region})
                    </option>
                  ))}
                </select>
                {errors.provinceCity && (
                  <p className="mt-1 text-xs text-red-600">{errors.provinceCity}</p>
                )}
              </div>

              {/* Current Profession */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Current Profession / Occupation <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mechanical Engineer, IT Analyst, Nurse, Pilot, Student"
                  value={currentProfession}
                  onChange={(e) => {
                    setCurrentProfession(e.target.value);
                    if (errors.currentProfession) setErrors((prev) => ({ ...prev, currentProfession: '' }));
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                    errors.currentProfession ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-navy-900'
                  } focus:outline-none focus:ring-2`}
                />
                {errors.currentProfession && (
                  <p className="mt-1 text-xs text-red-600">{errors.currentProfession}</p>
                )}
              </div>

              {/* Next Step Button */}
              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep1()) setCurrentStep(2);
                  }}
                  className="w-full sm:w-auto justify-center inline-flex items-center px-5 sm:px-6 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition-colors"
                >
                  <span className="text-center">Continue to Skills &amp; Experience</span>
                  <ArrowRight className="w-4 h-4 ml-1.5 flex-shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* ---------------- STEP 2: SKILLS & EXPERIENCE ---------------- */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-navy-700" /> Step 2: Skills & Experience
                </h3>
                <p className="text-xs text-slate-500">
                  Select your primary expertise and naval reserve duty availability.
                </p>
              </div>

              {/* Skills Multi-Select */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1.5">
                  Skills & Specialization <span className="text-red-500">*</span>
                </label>
                <p className="text-[11px] text-slate-500 mb-2.5">
                  Select all skills that apply to your civilian or military background:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50">
                  {skills.map((skill) => {
                    const isChecked = selectedSkills.includes(skill.name);
                    return (
                      <label
                        key={skill.id}
                        className={`flex items-start gap-2 p-2 rounded cursor-pointer text-xs border transition-colors ${
                          isChecked
                            ? 'bg-blue-50 border-navy-700 text-navy-950 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSkill(skill.name)}
                          className="mt-0.5 rounded text-navy-900 focus:ring-navy-900"
                        />
                        <span>{skill.name}</span>
                      </label>
                    );
                  })}
                </div>

                {/* "Other" Skill Checkbox & Input */}
                <div className="mt-2.5">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasOtherSkill}
                      onChange={(e) => setHasOtherSkill(e.target.checked)}
                      className="rounded text-navy-900 focus:ring-navy-900"
                    />
                    <span className="font-medium">Other Specialization or Skill</span>
                  </label>

                  {hasOtherSkill && (
                    <input
                      type="text"
                      placeholder="Specify your other skills..."
                      value={otherSkillText}
                      onChange={(e) => setOtherSkillText(e.target.value)}
                      className="mt-1.5 w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-navy-900"
                    />
                  )}
                </div>

                {errors.skillsSpecialization && (
                  <p className="mt-1 text-xs text-red-600">{errors.skillsSpecialization}</p>
                )}
                {errors.otherSkillText && (
                  <p className="mt-1 text-xs text-red-600">{errors.otherSkillText}</p>
                )}
              </div>

              {/* Relevant Experience */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Relevant Experience & Background <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Summarize your professional experience, leadership roles, technical projects, or prior volunteer/cadet background..."
                  value={relevantExperience}
                  onChange={(e) => {
                    setRelevantExperience(e.target.value);
                    if (errors.relevantExperience) setErrors((prev) => ({ ...prev, relevantExperience: '' }));
                  }}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                    errors.relevantExperience ? 'border-red-500 focus:ring-red-500' : 'border-slate-300 focus:ring-navy-900'
                  } focus:outline-none focus:ring-2`}
                />
                {errors.relevantExperience ? (
                  <p className="mt-1 text-xs text-red-600">{errors.relevantExperience}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-slate-400">Brief summary of your qualifications (10-1500 characters)</p>
                )}
              </div>

              {/* Availability Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 uppercase tracking-wider mb-1">
                  Availability for Drills & Training <span className="text-red-500">*</span>
                </label>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-900"
                >
                  <option value="Weekends">Weekends Only (Saturday / Sunday Drills)</option>
                  <option value="Weekdays">Weekdays (Selected scheduled duties)</option>
                  <option value="Both">Both (Weekdays and Weekends)</option>
                  <option value="Flexible">Flexible / On-Call Mobilization</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-400">
                  Most naval reserve assemblies and training drills occur on scheduled weekends.
                </p>
              </div>

              {/* Optional Document Upload */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                <label className="block text-xs font-semibold text-navy-950 uppercase tracking-wider mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-gold-600" />
                    Optional Document Upload (Resume / Valid ID)
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal">Max 5 MB (PDF/JPG/PNG)</span>
                </label>
                <p className="text-[11px] text-slate-500 mb-2">
                  Stored securely in a private, encrypted military storage vault accessible only to authorized screening officers.
                </p>
                <input
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/jpg"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setDocumentFile(file);
                    if (errors.documentFile) setErrors((prev) => ({ ...prev, documentFile: '' }));
                  }}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-navy-900 file:text-white hover:file:bg-navy-800 cursor-pointer"
                />
                {errors.documentFile && (
                  <p className="mt-1 text-xs text-red-600">{errors.documentFile}</p>
                )}
                {documentFile && (
                  <div className="mt-2 text-xs text-navy-900 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Attached: {documentFile.name} ({(documentFile.size / 1024 / 1024).toFixed(2)} MB)
                  </div>
                )}
              </div>

              {/* Step 2 Navigation Buttons */}
              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="w-full sm:w-auto justify-center inline-flex items-center px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium text-xs hover:bg-slate-50 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep2()) setCurrentStep(3);
                  }}
                  className="w-full sm:w-auto justify-center inline-flex items-center px-5 sm:px-6 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow transition-colors"
                >
                  <span className="text-center">Review Application</span>
                  <ArrowRight className="w-4 h-4 ml-1.5 flex-shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* ---------------- STEP 3: REVIEW & SUBMIT ---------------- */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div className="border-b border-slate-100 pb-2">
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-navy-700" /> Step 3: Review & Submit
                </h3>
                <p className="text-xs text-slate-500">
                  Carefully review your information before final transmission to the recruitment board.
                </p>
              </div>

              {/* Summary Review Card */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-bold text-navy-900 uppercase tracking-wider text-[11px]">
                    Application Summary
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="text-navy-700 hover:underline font-semibold text-[11px]"
                  >
                    Edit Details
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Full Name</span>
                    <strong className="text-slate-900">{fullName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Contact Number</span>
                    <strong className="text-slate-900">{contactNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Email</span>
                    <strong className="text-slate-900">{email}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Province / City</span>
                    <strong className="text-slate-900">{provinceCity}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Current Profession</span>
                    <strong className="text-slate-900">{currentProfession}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Availability</span>
                    <strong className="text-slate-900">{availability}</strong>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] uppercase mb-1">Skills & Specializations</span>
                  <div className="flex flex-wrap gap-1">
                    {selectedSkills.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-navy-100 text-navy-900 font-medium text-[11px]"
                      >
                        {s}
                      </span>
                    ))}
                    {hasOtherSkill && otherSkillText && (
                      <span className="px-2 py-0.5 rounded bg-gold-100 text-gold-900 font-medium text-[11px]">
                        Other: {otherSkillText}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 block text-[10px] uppercase">Experience Summary</span>
                  <p className="text-slate-800 line-clamp-2 mt-0.5">{relevantExperience}</p>
                </div>

                {documentFile && (
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Attached Document</span>
                    <span className="text-emerald-700 font-medium">✓ {documentFile.name}</span>
                  </div>
                )}
              </div>

              {/* Data Privacy Act Notice (RA 10173) */}
              <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-900 mb-1.5 uppercase tracking-wider text-[11px]">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  Data Privacy Consent (Republic Act No. 10173)
                </div>
                <p className="text-slate-600 text-[11px] leading-relaxed mb-3">
                  The 122ND NAVAL COMBAT SUPPORT SQUADRON RESERVE collects and processes your personal data exclusively for recruitment evaluation, background verification, and official reserve roster administration. Your information is held under strict military confidentiality and will not be disclosed to unauthorized third parties.
                </p>

                <label className="flex items-start gap-2.5 cursor-pointer pt-2 border-t border-amber-200/80">
                  <input
                    type="checkbox"
                    required
                    checked={privacyConsent}
                    onChange={(e) => {
                      setPrivacyConsent(e.target.checked);
                      if (errors.privacyConsent) {
                        setErrors((prev) => ({ ...prev, privacyConsent: '' }));
                      }
                    }}
                    className="mt-0.5 rounded text-navy-900 focus:ring-navy-900"
                  />
                  <span className="text-slate-800 font-semibold text-xs">
                    I have read and consent to the collection and processing of my personal data under RA 10173 for Navy Reserve recruitment purposes.
                  </span>
                </label>
                {errors.privacyConsent && (
                  <p className="mt-1 text-xs text-red-600">{errors.privacyConsent}</p>
                )}
              </div>

              {/* Navigation & Submit */}
              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-0">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  disabled={isSubmitting}
                  className="inline-flex items-center px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-medium text-xs hover:bg-slate-50 transition-colors disabled:opacity-50"
                >
                  <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !privacyConsent}
                  className="w-full sm:w-auto justify-center inline-flex items-center px-5 sm:px-8 py-3 rounded-lg bg-gold-500 hover:bg-gold-400 text-navy-950 font-bold text-sm shadow-md transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none"
                >
                  {isSubmitting ? 'Transmitting Application...' : 'Submit Application'}
                  <CheckCircle2 className="w-4 h-4 ml-2" />
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

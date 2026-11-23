'use client';

import React, { useState } from 'react';
import {
  Settings,
  QrCode,
  Download,
  Copy,
  Check,
  Power,
  Calendar,
  Users,
  Shield,
  Plus,
  AlertCircle,
  CheckCircle2,
  ListFilter,
  FileCheck,
} from 'lucide-react';
import {
  RecruitmentSettings,
  LookupProvince,
  LookupSkill,
  LookupPersonnel,
  LookupScreeningCriteria,
  Profile,
  UserRole,
} from '@/types';
import {
  updateRecruitmentCycleAction,
  addLookupItemAction,
  updateProfileRoleAction,
} from './actions';

interface SettingsClientProps {
  initialSettings: RecruitmentSettings;
  applyUrl: string;
  qrCodeDataUrl: string;
  provinces: LookupProvince[];
  skills: LookupSkill[];
  personnel: LookupPersonnel[];
  criteria: LookupScreeningCriteria[];
  profiles: Profile[];
  currentRole: UserRole;
}

export default function SettingsClient({
  initialSettings,
  applyUrl,
  qrCodeDataUrl,
  provinces,
  skills,
  personnel,
  criteria,
  profiles,
  currentRole,
}: SettingsClientProps) {
  // Recruitment Settings Form State
  const [isOpen, setIsOpen] = useState(initialSettings.is_open);
  const [closesAt, setClosesAt] = useState(
    initialSettings.closes_at ? initialSettings.closes_at.split('T')[0] : ''
  );
  const [announcement, setAnnouncement] = useState(initialSettings.announcement);
  const [isSavingCycle, setIsSavingCycle] = useState(false);
  const [cycleFeedback, setCycleFeedback] = useState<{ success?: boolean; message?: string } | null>(null);

  // QR Code Copied state
  const [copiedLink, setCopiedLink] = useState(false);

  // Active Lookup Tab
  const [lookupTab, setLookupTab] = useState<'provinces' | 'skills' | 'criteria' | 'personnel'>('provinces');

  // New Lookup Dialog State
  const [newItemName, setNewItemName] = useState('');
  const [newItemExtra, setNewItemExtra] = useState('');
  const [isAddingLookup, setIsAddingLookup] = useState(false);

  // Copy Link
  const handleCopyLink = () => {
    navigator.clipboard.writeText(applyUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Download QR Code PNG
  const handleDownloadQr = () => {
    const link = document.createElement('a');
    link.href = qrCodeDataUrl;
    link.download = `Navy_Reserve_Recruitment_QR_${new Date().getFullYear()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Save Recruitment Cycle Settings
  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingCycle(true);
    setCycleFeedback(null);

    try {
      const res = await updateRecruitmentCycleAction({
        isOpen,
        closesAt: closesAt ? new Date(closesAt).toISOString() : null,
        announcement,
      });

      if (res.error) {
        setCycleFeedback({ success: false, message: res.error });
      } else {
        setCycleFeedback({
          success: true,
          message: 'Recruitment settings updated. Public application status changed immediately.',
        });
      }
    } catch {
      setCycleFeedback({ success: false, message: 'Failed to update settings.' });
    } finally {
      setIsSavingCycle(false);
    }
  };

  // Handle Role Change
  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    try {
      await updateProfileRoleAction(userId, newRole);
      window.location.reload();
    } catch (err: any) {
      alert(`Error updating role: ${err.message}`);
    }
  };

  // Handle Add Lookup Item
  const handleAddLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    setIsAddingLookup(true);
    try {
      let payload: any = {};
      if (lookupTab === 'provinces') {
        const id = newItemName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        payload = { id, name: newItemName.trim(), region: newItemExtra.trim() || 'Custom Region' };
      } else if (lookupTab === 'skills') {
        const id = newItemName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        payload = { id, name: newItemName.trim(), category: newItemExtra.trim() || 'General' };
      } else if (lookupTab === 'criteria') {
        const id = 'crit_' + newItemName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        payload = {
          id,
          title: newItemName.trim(),
          category: 'eligibility',
          description: newItemExtra.trim() || null,
          is_mandatory: true,
          sort_order: criteria.length + 1,
        };
      } else if (lookupTab === 'personnel') {
        payload = {
          name: newItemName.trim(),
          role: 'recruiter',
          rank_or_title: newItemExtra.trim() || 'Evaluation Officer',
          email: `${newItemName.toLowerCase().replace(/[^a-z]/g, '')}@navyreserve.mil.ph`,
          is_active: true,
        };
      }

      const res = await addLookupItemAction({
        type:
          lookupTab === 'provinces'
            ? 'province'
            : lookupTab === 'skills'
            ? 'skill'
            : lookupTab === 'criteria'
            ? 'criteria'
            : 'personnel',
        data: payload,
      });

      if (res.success) {
        setNewItemName('');
        setNewItemExtra('');
        window.location.reload();
      }
    } finally {
      setIsAddingLookup(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Title */}
      <div>
        <h2 className="text-xl sm:text-2xl font-black text-navy-950 flex items-center gap-2">
          <Settings className="w-6 h-6 text-navy-800" />
          Lists & System Settings
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Recruitment cycle open/close switch, official QR code generator, staff roles, and dynamic lookup options.
        </p>
      </div>

      {/* 1. RECRUITMENT CYCLE CONTROL */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="bg-navy-900 text-white p-5 border-b-2 border-gold-500 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Power className="w-5 h-5 text-gold-400" />
            <h3 className="text-sm font-bold text-white">Recruitment Cycle Status</h3>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
              isOpen ? 'bg-emerald-500 text-navy-950' : 'bg-red-500 text-white'
            }`}
          >
            {isOpen ? '● Currently OPEN' : '○ Applications CLOSED'}
          </span>
        </div>

        {cycleFeedback && (
          <div
            className={`m-5 p-3 rounded-lg border text-xs flex items-start gap-2 ${
              cycleFeedback.success
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {cycleFeedback.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
            )}
            <span>{cycleFeedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSaveCycle} className="p-5 space-y-4 text-xs">
          {/* Switch */}
          <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div>
              <div className="font-bold text-slate-900 text-xs">
                Accept Online Submissions
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                When switched off, visiting /apply displays a friendly &quot;Applications are closed&quot; screen.
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={isOpen}
                onChange={(e) => setIsOpen(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-navy-900"></div>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Optional Target Closing Date
              </label>
              <input
                type="date"
                value={closesAt}
                onChange={(e) => setClosesAt(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Public Announcement Banner
              </label>
              <input
                type="text"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="Official recruitment advisory text..."
                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSavingCycle}
              className="px-5 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs shadow-2xs transition-colors disabled:opacity-50"
            >
              {isSavingCycle ? 'Saving Settings...' : 'Save Recruitment Cycle'}
            </button>
          </div>
        </form>
      </div>

      {/* 2. OFFICIAL QR CODE & SHARE LINK */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6">
        <div className="flex flex-col md:flex-row items-center gap-8">
          {/* QR Box */}
          <div className="p-4 bg-white rounded-2xl border-2 border-gold-400 shadow-sm flex flex-col items-center flex-shrink-0">
            {qrCodeDataUrl ? (
              <img
                src={qrCodeDataUrl}
                alt="Navy Reserve Application Form QR Code"
                className="w-48 h-48 object-contain"
              />
            ) : (
              <div className="w-48 h-48 bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                Generating QR...
              </div>
            )}
            <div className="mt-2 text-[10px] font-bold text-navy-950 uppercase tracking-widest text-center">
              Scan to Apply Online
            </div>
          </div>

          {/* Details & Actions */}
          <div className="space-y-4 flex-1">
            <div>
              <span className="text-[10px] uppercase font-bold text-gold-600 tracking-wider">
                Official Flowchart Requirement
              </span>
              <h3 className="text-lg font-bold text-navy-950 mt-0.5">
                Public Access QR Code & Portal Link
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-1">
                Download this high-resolution QR code (PNG) for printing on official posters, tarpaulins, recruitment brochures, or official social media channels. Applicants scanning this code on mobile phones land directly on the 3-step application form.
              </p>
            </div>

            {/* Direct URL Box */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-navy-900 truncate">{applyUrl}</span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 whitespace-nowrap shadow-2xs"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" /> Copy Link
                  </>
                )}
              </button>
            </div>

            {/* Download Button */}
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center px-5 py-2.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-navy-950 font-bold text-xs shadow-2xs transition-colors"
            >
              <Download className="w-4 h-4 mr-2" />
              Download QR Code (PNG)
            </button>
          </div>
        </div>
      </div>

      {/* 3. STAFF & USER ROLE MANAGEMENT */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
              <Users className="w-4 h-4 text-navy-800" />
              Staff Accounts & Role Assignment
            </h3>
            <p className="text-[11px] text-slate-500">
              Role permissions are strictly enforced at the Postgres Row Level Security (RLS) database layer.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Staff Officer / Member</th>
                <th className="px-4 py-2.5">Assigned Role</th>
                <th className="px-4 py-2.5">Access Privileges</th>
                <th className="px-4 py-2.5 text-right">Modify Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((prof) => (
                <tr key={prof.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{prof.full_name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-navy-100 text-navy-900 font-bold text-[10px] uppercase">
                      {prof.role.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-500 text-[11px]">
                    {prof.role === 'admin' && 'Full settings, audit, staff management & workflow'}
                    {prof.role === 'recruiter' && 'Manage screening, applicant pipeline, communications'}
                    {prof.role === 'panel_member' && 'View assigned applicants, record interview results'}
                    {prof.role === 'viewer' && 'Read-only dashboard, applicants list, and records'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={prof.role}
                      onChange={(e) => handleRoleChange(prof.id, e.target.value as UserRole)}
                      className="px-2 py-1 text-xs rounded border border-slate-300 bg-white font-semibold text-navy-900"
                    >
                      <option value="admin">Admin</option>
                      <option value="recruiter">Recruiter</option>
                      <option value="panel_member">Panel Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. EDITABLE LOOKUP TABLES (Nothing hardcoded!) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-navy-950 flex items-center gap-2">
              <ListFilter className="w-4 h-4 text-navy-800" />
              Dynamic Lookup Manager
            </h3>
            <p className="text-[11px] text-slate-500">
              Manage editable dropdown choices used throughout the application. Nothing is hardcoded.
            </p>
          </div>
        </div>

        {/* Tab Pills */}
        <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs font-semibold">
          <button
            onClick={() => setLookupTab('provinces')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              lookupTab === 'provinces' ? 'bg-navy-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Provinces ({provinces.length})
          </button>
          <button
            onClick={() => setLookupTab('skills')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              lookupTab === 'skills' ? 'bg-navy-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Skill Categories ({skills.length})
          </button>
          <button
            onClick={() => setLookupTab('criteria')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              lookupTab === 'criteria' ? 'bg-navy-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Screening Criteria ({criteria.length})
          </button>
          <button
            onClick={() => setLookupTab('personnel')}
            className={`px-3 py-1.5 rounded-lg transition-colors ${
              lookupTab === 'personnel' ? 'bg-navy-900 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Personnel & Panel ({personnel.length})
          </button>
        </div>

        {/* Add Item Form */}
        <form onSubmit={handleAddLookup} className="flex flex-col sm:flex-row gap-2 text-xs">
          <input
            type="text"
            required
            placeholder={
              lookupTab === 'provinces'
                ? 'New Province / City name...'
                : lookupTab === 'skills'
                ? 'New Skill title...'
                : lookupTab === 'criteria'
                ? 'New Screening Criteria title...'
                : 'Personnel Name...'
            }
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="flex-1 p-2 rounded-lg border border-slate-300"
          />

          <input
            type="text"
            placeholder={
              lookupTab === 'provinces'
                ? 'Region (e.g. Region III)'
                : lookupTab === 'skills'
                ? 'Category (e.g. Engineering)'
                : lookupTab === 'criteria'
                ? 'Description / verification rule'
                : 'Rank or Title'
            }
            value={newItemExtra}
            onChange={(e) => setNewItemExtra(e.target.value)}
            className="flex-1 p-2 rounded-lg border border-slate-300"
          />

          <button
            type="submit"
            disabled={isAddingLookup}
            className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white font-bold rounded-lg whitespace-nowrap shadow-2xs"
          >
            + Add Option
          </button>
        </form>

        {/* Items List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-56 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
          {lookupTab === 'provinces' &&
            provinces.map((p) => (
              <div key={p.id} className="p-2 bg-white rounded border border-slate-200 truncate">
                <span className="font-bold text-slate-900 block truncate">{p.name}</span>
                <span className="text-[10px] text-slate-400">{p.region}</span>
              </div>
            ))}

          {lookupTab === 'skills' &&
            skills.map((s) => (
              <div key={s.id} className="p-2 bg-white rounded border border-slate-200 truncate">
                <span className="font-bold text-slate-900 block truncate">{s.name}</span>
                <span className="text-[10px] text-slate-400">{s.category}</span>
              </div>
            ))}

          {lookupTab === 'criteria' &&
            criteria.map((c) => (
              <div key={c.id} className="p-2 bg-white rounded border border-slate-200 truncate">
                <span className="font-bold text-slate-900 block truncate">{c.title}</span>
                <span className="text-[10px] text-slate-400">{c.category}</span>
              </div>
            ))}

          {lookupTab === 'personnel' &&
            personnel.map((p) => (
              <div key={p.id} className="p-2 bg-white rounded border border-slate-200 truncate">
                <span className="font-bold text-slate-900 block truncate">{p.name}</span>
                <span className="text-[10px] text-slate-400">{p.rank_or_title}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

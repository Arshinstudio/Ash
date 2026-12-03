import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Download,
  FileText,
  Phone,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { LEGAL_DOCUMENTS } from '../data/legal';
import { loadBlockedProfiles, unblockUser } from '../services/adminAndSafety';
import {
  addEmergencyContact,
  exportUserAccountData,
  loadEmergencyContacts,
  removeEmergencyContact,
} from '../services/firestoreDating';
import type { EmergencyContact, UserProfile } from '../types/dating';

interface SafetyViewProps {
  onBack: () => void;
}

export const SafetyView: React.FC<SafetyViewProps> = ({ onBack }) => {
  const { user, firebaseUser, deleteAccount } = useAuth();
  const { isDark } = useTheme();
  const { t } = useLanguage();

  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('Friend');
  const [legalTab, setLegalTab] = useState<'guidelines' | 'privacy' | 'terms'>('guidelines');

  const [exporting, setExporting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    loadEmergencyContacts(user.id).then(setContacts).catch(() => {});
    loadBlockedProfiles(user.id).then(setBlockedUsers).catch(() => {});
  }, [user]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !user) return;
    const created = await addEmergencyContact(user.id, { name, phone, relation });
    setContacts((prev) => [...prev, created]);
    setName('');
    setPhone('');
  };

  const handleRemove = async (id: string) => {
    if (!user) return;
    await removeEmergencyContact(user.id, id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUnblock = async (targetUid: string) => {
    if (!user) return;
    await unblockUser(user.id, targetUid);
    setBlockedUsers((prev) => prev.filter((b) => b.id !== targetUid));
  };

  const handleExportData = async () => {
    if (!user) return;
    setExporting(true);
    setErrorMsg(null);
    try {
      const payload = await exportUserAccountData(user);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ash-account-data-${user.id.slice(0, 8)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to export data.');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteAccount(deletePassword || undefined);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete account.');
      setDeleting(false);
    }
  };

  const usesPasswordProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password')
  );

  const activeDoc = LEGAL_DOCUMENTS[legalTab];

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar">
      <div className="flex items-center gap-3 mb-5">
        <button
          type="button"
          onClick={onBack}
          className={`w-10 h-10 rounded-xl flex items-center justify-center border cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-white'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold">{t('safety.title')}</h1>
          <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
            Trusted contacts, blocked accounts, legal policies &amp; data controls
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 rounded-2xl bg-[#FF6B6B]/15 border border-[#FF6B6B]/40 text-[#FF6B6B] text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="space-y-4">
        {/* Emergency Contacts */}
        <div
          className={`rounded-3xl p-5 border space-y-4 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#4ECDC4]" />
            <h2 className="text-base font-extrabold">Trusted Emergency Contacts</h2>
          </div>

          <div className="space-y-2.5">
            {contacts.length === 0 ? (
              <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                No emergency contacts added yet.
              </p>
            ) : (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between ${
                    isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-bold">
                      {c.name}{' '}
                      <span className="text-xs font-normal text-[#6B7194]">({c.relation})</span>
                    </p>
                    <p className="text-xs text-[#6B7194]">{c.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemove(c.id)}
                    className="w-8 h-8 rounded-xl bg-[#FF6B6B]/15 text-[#FF6B6B] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddContact} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
            <input
              type="text"
              required
              maxLength={80}
              placeholder="Contact name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <input
              type="tel"
              required
              maxLength={30}
              placeholder="+91 98XXX XXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={`px-3 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-xl bg-[#4ECDC4] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Contact
            </button>
          </form>
        </div>

        {/* Blocked Users */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <Ban className="w-5 h-5 text-[#FF6B6B]" />
            <h2 className="text-base font-extrabold">Blocked Accounts</h2>
          </div>
          {blockedUsers.length === 0 ? (
            <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              You have not blocked any users. Blocking prevents profile discovery and messaging in both directions.
            </p>
          ) : (
            <div className="space-y-2">
              {blockedUsers.map((b) => (
                <div
                  key={b.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between ${
                    isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                  }`}
                >
                  <span className="text-xs font-bold">{b.name}</span>
                  <button
                    type="button"
                    onClick={() => void handleUnblock(b.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#6C63FF]/15 text-[#6C63FF] text-xs font-bold cursor-pointer"
                  >
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Safety Tips */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#6C63FF]" />
            <h2 className="text-base font-extrabold">First-Date Safety Guidelines</h2>
          </div>
          <ul className={`text-sm space-y-2 ${isDark ? 'text-[#9B9BC0]' : 'text-[#4A4E6A]'}`}>
            <li>• Keep early conversations inside ASH before sharing personal phone numbers.</li>
            <li>• Always meet in well-lit public places like coffee shops or busy restaurants.</li>
            <li>• Share your date location and time with a trusted friend from your contact list.</li>
            <li>• Never send money, OTPs, or financial information to someone you met online.</li>
          </ul>
        </div>

        {/* Legal & Community Guidelines */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#6C63FF]" />
            <h2 className="text-base font-extrabold">Policies &amp; Community Standards</h2>
          </div>

          <div className="flex gap-2 flex-wrap">
            {(
              [
                { id: 'guidelines', label: 'Community Guidelines' },
                { id: 'privacy', label: 'Privacy Policy' },
                { id: 'terms', label: 'Terms of Service' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLegalTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  legalTab === tab.id
                    ? 'bg-[#6C63FF] border-[#6C63FF] text-white'
                    : isDark
                      ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                      : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6B7194]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          >
            <div>
              <h3 className="text-sm font-extrabold">{activeDoc.title}</h3>
              <p className={`text-[11px] ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                {activeDoc.lastUpdated}
              </p>
              <p className={`text-[11px] mt-1 italic ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                {activeDoc.reviewNotice}
              </p>
            </div>
            {activeDoc.sections.map((sec) => (
              <div key={sec.heading}>
                <p className="text-xs font-bold">{sec.heading}</p>
                <p className={`text-xs mt-0.5 leading-relaxed ${isDark ? 'text-[#9B9BC0]' : 'text-[#4A4E6A]'}`}>
                  {sec.body}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Account Data & Deletion */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#FF6B6B]" />
            <h2 className="text-base font-extrabold">Your Data &amp; Account Controls</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportData()}
              className={`py-3 px-4 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-white'
                  : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF]'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>{exporting ? 'Preparing Export...' : 'Export My Account Data (JSON)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="py-3 px-4 rounded-2xl border border-[#FF6B6B]/40 bg-[#FF6B6B]/10 text-[#FF6B6B] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Account Permanently</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Account Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <form
            onSubmit={handleDeleteAccount}
            className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4 ${
              isDark ? 'bg-[#1A1A2E] text-white border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
            }`}
          >
            <h3 className="text-lg font-extrabold text-[#FF6B6B]">Delete ASH Account?</h3>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              This permanently removes your profile, uploaded photos, swipes, matches, and authentication login. This action cannot be undone.
            </p>

            {usesPasswordProvider && (
              <input
                type="password"
                required
                placeholder="Confirm your current password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none ${
                  isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                }`}
              />
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setDeletePassword('');
                }}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold border cursor-pointer ${
                  isDark ? 'border-[#3A3A5C]' : 'border-[#E8EAF6]'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="flex-1 py-2.5 rounded-xl bg-[#FF6B6B] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

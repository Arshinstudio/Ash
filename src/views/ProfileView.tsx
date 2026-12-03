import React, { useState } from 'react';
import {
  Award,
  Calendar,
  Camera,
  Check,
  Crown,
  LogOut,
  Plus,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../services/api';
import type { AuthUser } from '../types/dating';

interface ProfileViewProps {
  onOpenPreferences: () => void;
  onOpenEvents: () => void;
  onOpenPremium: () => void;
  onOpenSafety: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  onOpenPreferences,
  onOpenEvents,
  onOpenPremium,
  onOpenSafety,
}) => {
  const { user, setUser, logout } = useAuth();
  const { isDark } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [age, setAge] = useState(String(user?.age || 25));
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [locationName, setLocationName] = useState(user?.locationName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [interests, setInterests] = useState<string[]>(user?.interests || []);
  const [newInterest, setNewInterest] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          age: Number(age),
          occupation,
          locationName,
          bio,
          photoURL,
          interests,
        }),
      });
      setUser(res.user);
      setStatusMsg('Profile updated!');
      setTimeout(() => setStatusMsg(null), 2500);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifySelf = async () => {
    try {
      const res = await apiRequest<{ user: AuthUser }>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({ isVerified: true }),
      });
      setUser(res.user);
      setStatusMsg('Identity verified!');
      setTimeout(() => setStatusMsg(null), 2500);
    } catch {
      // ignore
    }
  };

  const addInterest = () => {
    const clean = newInterest.trim().toLowerCase();
    if (!clean || interests.includes(clean)) return;
    setInterests((prev) => [...prev, clean]);
    setNewInterest('');
  };

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar">
      {/* Header */}
      <div
        className="rounded-3xl p-6 text-white shadow-lg mb-5 flex items-center gap-4"
        style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
      >
        <div className="relative shrink-0">
          <img
            src={photoURL || user.photoURL}
            alt={user.name}
            className="w-20 h-20 rounded-2xl object-cover border-2 border-white/80 shadow-md"
          />
          <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#FF6B9D] text-white flex items-center justify-center border-2 border-white shadow">
            <Camera className="w-3.5 h-3.5" />
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold truncate">
              {user.name}, {user.age}
            </h1>
            {user.isVerified && (
              <span className="w-5 h-5 rounded-full bg-[#4ECDC4] flex items-center justify-center">
                <Check className="w-3 h-3 text-white stroke-[3]" />
              </span>
            )}
          </div>
          <p className="text-sm text-white/85 truncate">
            {user.occupation || 'ASH Member'} • {user.locationName || 'Nearby'}
          </p>
          {user.isPremium && (
            <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#FFD700] text-[#1A1A2E] text-[11px] font-extrabold">
              <Crown className="w-3 h-3" />
              PREMIUM
            </span>
          )}
        </div>
      </div>

      {/* Quick Navigation Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-5">
        <button
          type="button"
          onClick={onOpenPreferences}
          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
          }`}
        >
          <Settings className="w-5 h-5 text-[#6C63FF]" />
          <span className="text-xs font-bold">Preferences</span>
        </button>

        <button
          type="button"
          onClick={onOpenEvents}
          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
          }`}
        >
          <Calendar className="w-5 h-5 text-[#EC4899]" />
          <span className="text-xs font-bold">Events</span>
        </button>

        <button
          type="button"
          onClick={onOpenSafety}
          className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF] hover:bg-[#232342]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
          }`}
        >
          <Shield className="w-5 h-5 text-[#4ECDC4]" />
          <span className="text-xs font-bold">Safety</span>
        </button>

        <button
          type="button"
          onClick={onOpenPremium}
          className="p-3.5 rounded-2xl text-white flex flex-col items-center gap-1.5 shadow cursor-pointer hover:opacity-95"
          style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)' }}
        >
          <Crown className="w-5 h-5" />
          <span className="text-xs font-bold">{user.isPremium ? 'My Plan' : 'Go Premium'}</span>
        </button>
      </div>

      {/* Gamification Badge Showcase */}
      {user.badges && user.badges.length > 0 && (
        <div
          className={`rounded-3xl p-5 border mb-5 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#FFD700]" />
              <h2 className="text-sm font-extrabold uppercase tracking-wider">Badge Showcase</h2>
            </div>
            {!user.isVerified && (
              <button
                type="button"
                onClick={handleVerifySelf}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#4ECDC4] hover:underline cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Verify Profile Now
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {user.badges.map((b) => (
              <div
                key={b.id}
                className={`p-3 rounded-2xl border flex items-center gap-2.5 ${
                  isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                }`}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ background: b.color }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{b.name}</p>
                  <p className={`text-[11px] truncate ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                    {b.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profile Editor Form */}
      <form
        onSubmit={handleSave}
        className={`rounded-3xl p-5 border space-y-4 ${
          isDark
            ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
            : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold">Edit Profile</h2>
          {statusMsg && (
            <span className="text-xs font-bold text-[#10B981]">{statusMsg}</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">Age</label>
            <input
              type="number"
              min={18}
              max={100}
              required
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">Occupation</label>
            <input
              type="text"
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1 text-[#6B7194]">City (Punjab, India)</label>
            <input
              type="text"
              list="punjab-cities"
              placeholder="e.g. Chandigarh, Punjab"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <datalist id="punjab-cities">
              <option value="Chandigarh, Punjab" />
              <option value="Mohali, Punjab" />
              <option value="Ludhiana, Punjab" />
              <option value="Amritsar, Punjab" />
              <option value="Jalandhar, Punjab" />
              <option value="Patiala, Punjab" />
              <option value="Bathinda, Punjab" />
            </datalist>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1 text-[#6B7194]">Primary Photo URL</label>
          <input
            type="url"
            value={photoURL}
            onChange={(e) => setPhotoURL(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1 text-[#6B7194]">Bio</label>
          <textarea
            rows={3}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
              isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
            }`}
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1.5 text-[#6B7194]">Interests</label>
          <div className="flex flex-wrap gap-2 mb-2.5">
            {interests.map((tag) => (
              <span
                key={tag}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold capitalize border ${
                  isDark
                    ? 'bg-[#232342] border-[#3A3A5C] text-white'
                    : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF]'
                }`}
              >
                {tag}
                <button
                  type="button"
                  onClick={() => setInterests((prev) => prev.filter((t) => t !== tag))}
                  className="hover:text-[#FF6B6B] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Add an interest (e.g. tennis)"
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addInterest();
                }
              }}
              className={`flex-1 px-3.5 py-2 rounded-xl border text-xs outline-none ${
                isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
              }`}
            />
            <button
              type="button"
              onClick={addInterest}
              className="px-3.5 py-2 rounded-xl bg-[#6C63FF]/15 text-[#6C63FF] text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-2xl text-white font-bold shadow-lg cursor-pointer transition hover:opacity-95 disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
        >
          {saving ? 'Saving Changes...' : 'Save Profile'}
        </button>
      </form>

      {/* Sign Out */}
      <button
        type="button"
        onClick={logout}
        className="w-full mt-4 py-3.5 rounded-2xl border border-[#FF6B6B]/30 bg-[#FF6B6B]/10 text-[#FF6B6B] font-bold flex items-center justify-center gap-2 cursor-pointer hover:bg-[#FF6B6B]/15 transition"
      >
        <LogOut className="w-4 h-4" />
        <span>Log Out</span>
      </button>
    </div>
  );
};

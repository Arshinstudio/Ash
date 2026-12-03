import React, { useState } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LocationFields } from '../components/LocationFields';
import { updateUserPreferences } from '../services/firestoreDating';
import type { GenderPreference, UserPreferences } from '../types/dating';

interface PreferencesViewProps {
  onBack: () => void;
}

export const PreferencesView: React.FC<PreferencesViewProps> = ({ onBack }) => {
  const { user, setUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [prefs, setPrefs] = useState<UserPreferences>(
    user?.preferences || {
      ageRange: { min: 21, max: 38 },
      maxDistance: 20000,
      preferredCountry: '',
      preferredState: '',
      preferredCity: '',
      genderPreference: 'everyone',
      showMe: true,
      notifications: { matches: true, messages: true, likes: true, events: true },
      privacy: { showOnlineStatus: true, showDistance: true, incognitoMode: false },
    }
  );
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      const normalized = await updateUserPreferences(user, prefs);
      setPrefs(normalized);
      setUser((prev) => (prev ? { ...prev, preferences: normalized } : prev));
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2200);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full w-full max-w-2xl mx-auto px-4 pt-4 pb-8 overflow-y-auto no-scrollbar">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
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
            <h1 className="text-xl font-extrabold">Discovery &amp; App Preferences</h1>
            <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              Customize who you see and how the app looks
            </p>
          </div>
        </div>
        {savedToast && <span className="text-xs font-bold text-[#10B981]">Saved!</span>}
      </div>

      <div className="space-y-4">
        {/* Theme Switch */}
        <div
          className={`rounded-3xl p-5 border flex items-center justify-between ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#6C63FF]/15 text-[#6C63FF] flex items-center justify-center">
              {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </div>
            <div>
              <p className="font-bold text-sm">Dark Mode</p>
              <p className={`text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                Switch between light and midnight dark theme
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className={`w-12 h-7 rounded-full p-1 transition cursor-pointer ${
              isDark ? 'bg-[#6C63FF]' : 'bg-[#D5D8E8]'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                isDark ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Discovery Filters */}
        <div
          className={`rounded-3xl p-5 border space-y-5 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#6C63FF]">
            Discovery Filters
          </h2>

          <div>
            <div className="flex justify-between text-sm font-bold mb-2">
              <span>Show Me</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['women', 'men', 'everyone'] as GenderPreference[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, genderPreference: opt }))}
                  className={`py-2.5 rounded-xl text-xs font-bold capitalize border cursor-pointer transition ${
                    prefs.genderPreference === opt
                      ? 'bg-[#6C63FF] text-white border-[#6C63FF]'
                      : isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6B7194]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center text-sm font-bold mb-2">
              <span>Preferred Location</span>
              <span className="text-xs font-medium text-[#6B7194]">All India &amp; Global</span>
            </div>
            <LocationFields
              country={prefs.preferredCountry || ''}
              state={prefs.preferredState || ''}
              city={prefs.preferredCity || ''}
              allowAny
              onChange={(loc) =>
                setPrefs((p) => ({
                  ...p,
                  preferredCountry: loc.country,
                  preferredState: loc.state,
                  preferredCity: loc.city,
                }))
              }
            />
          </div>

          <div>
            <div className="flex justify-between items-center text-sm font-bold mb-2">
              <span>Maximum Distance (City-to-City)</span>
              <div className="flex items-center gap-2">
                <span className="text-[#6C63FF]">
                  {prefs.maxDistance >= 20000 ? 'Any Distance' : `${prefs.maxDistance} km`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({
                      ...p,
                      maxDistance: p.maxDistance >= 20000 ? 150 : 20000,
                    }))
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    prefs.maxDistance >= 20000
                      ? 'bg-[#6C63FF] text-white border-[#6C63FF]'
                      : isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6B7194]'
                  }`}
                >
                  Any
                </button>
              </div>
            </div>
            <input
              type="range"
              min={10}
              max={2000}
              step={10}
              disabled={prefs.maxDistance >= 20000}
              value={prefs.maxDistance >= 20000 ? 2000 : prefs.maxDistance}
              onChange={(e) => setPrefs((p) => ({ ...p, maxDistance: Number(e.target.value) }))}
              className="w-full accent-[#6C63FF] disabled:opacity-45"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1 text-[#6B7194]">Min Age</label>
              <input
                type="number"
                min={18}
                max={prefs.ageRange.max}
                value={prefs.ageRange.min}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    ageRange: { ...p.ageRange, min: Math.max(18, Number(e.target.value)) },
                  }))
                }
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                }`}
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1 text-[#6B7194]">Max Age</label>
              <input
                type="number"
                min={prefs.ageRange.min}
                max={100}
                value={prefs.ageRange.max}
                onChange={(e) =>
                  setPrefs((p) => ({
                    ...p,
                    ageRange: { ...p.ageRange, max: Math.min(100, Number(e.target.value)) },
                  }))
                }
                className={`w-full px-3 py-2 rounded-xl border text-sm ${
                  isDark ? 'bg-[#232342] border-[#3A3A5C] text-white' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Privacy & Notifications */}
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            isDark
              ? 'bg-[#1A1A2E] border-[#3A3A5C] text-[#F0F0FF]'
              : 'bg-white border-[#E8EAF6] text-[#1A1A2E]'
          }`}
        >
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#4ECDC4]">
            Privacy &amp; Notifications
          </h2>
          {(
            [
              {
                key: 'showOnlineStatus',
                label: 'Show Online Activity',
                checked: prefs.privacy.showOnlineStatus,
                onToggle: () =>
                  setPrefs((p) => ({
                    ...p,
                    privacy: { ...p.privacy, showOnlineStatus: !p.privacy.showOnlineStatus },
                  })),
              },
              {
                key: 'showDistance',
                label: 'Show Distance on Card',
                checked: prefs.privacy.showDistance,
                onToggle: () =>
                  setPrefs((p) => ({
                    ...p,
                    privacy: { ...p.privacy, showDistance: !p.privacy.showDistance },
                  })),
              },
              {
                key: 'notifMatches',
                label: 'New Match Alerts',
                checked: prefs.notifications.matches,
                onToggle: () =>
                  setPrefs((p) => ({
                    ...p,
                    notifications: { ...p.notifications, matches: !p.notifications.matches },
                  })),
              },
            ] as const
          ).map((item) => (
            <div key={item.key} className="flex items-center justify-between py-1">
              <span className="text-sm font-medium">{item.label}</span>
              <button
                type="button"
                onClick={item.onToggle}
                className={`w-11 h-6 rounded-full p-0.5 transition cursor-pointer ${
                  item.checked ? 'bg-[#4ECDC4]' : 'bg-[#D5D8E8]'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    item.checked ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving}
          className="w-full py-3.5 rounded-2xl text-white font-bold shadow-lg cursor-pointer"
          style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
        >
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>
    </div>
  );
};

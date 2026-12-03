import React, { useState } from 'react';
import { Eye, EyeOff, Flame, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { Gender } from '../types/dating';

export type LoginPromptReason = 'like' | 'superlike' | 'view' | 'limit' | 'banner' | 'matches';

interface LoginModalProps {
  open: boolean;
  reason?: LoginPromptReason;
  guestViewCount?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

const PROMPT_COPY: Record<LoginPromptReason, { title: string; subtitle: string }> = {
  like: {
    title: 'Like This Profile?',
    subtitle: 'Sign up free to start liking profiles and let people know you are interested!',
  },
  superlike: {
    title: 'Send a Super Like?',
    subtitle: 'Create an account to send Super Likes and stand out immediately!',
  },
  view: {
    title: 'Want to See More?',
    subtitle: 'Sign up free to view full profiles, interests, and photo galleries!',
  },
  limit: {
    title: "You're on Fire!",
    subtitle: 'Sign up free to unlock unlimited profile discovery and start matching.',
  },
  matches: {
    title: 'Unlock Matches & Chat',
    subtitle: 'Sign in to message your matches, see who liked you, and customize chat themes.',
  },
  banner: {
    title: 'Ready to Match?',
    subtitle: 'Join thousands of singles nearby and start meaningful conversations today.',
  },
};

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  reason = 'banner',
  guestViewCount = 0,
  onClose,
  onSuccess,
}) => {
  const { login, loginDemo, register } = useAuth();
  const { isDark } = useTheme();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('26');
  const [gender, setGender] = useState<Gender>('woman');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const copy = PROMPT_COPY[reason];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register({
          email,
          password,
          name,
          age: Number(age),
          gender,
        });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginDemo();
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className={`relative w-full max-w-md rounded-3xl shadow-2xl overflow-hidden transition-colors ${
          isDark ? 'bg-[#1A1A2E] text-[#F0F0FF] border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
        }`}
      >
        <div
          className="px-6 pt-6 pb-5 text-white relative"
          style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              {reason === 'limit' ? `${guestViewCount} profiles viewed` : 'ASH Dating'}
            </span>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">{copy.title}</h2>
          <p className="text-sm text-white/85 mt-1 leading-relaxed">{copy.subtitle}</p>
        </div>

        <div className="p-6 space-y-4">
          {/* Quick Demo Sign In */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleDemoLogin}
            className="w-full py-3.5 px-4 rounded-2xl font-bold text-white shadow-lg flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg, #FF6B9D 0%, #F43F5E 100%)' }}
          >
            <Sparkles className="w-4 h-4" />
            <span>Continue Instantly as Demo User (Arshpreet)</span>
          </button>

          <div className="flex items-center gap-3">
            <div className={`flex-1 h-px ${isDark ? 'bg-[#3A3A5C]' : 'bg-[#E8EAF6]'}`} />
            <span className={`text-xs font-semibold uppercase ${isDark ? 'text-[#9B9BC0]' : 'text-[#9CA3C0]'}`}>
              or {isLogin ? 'sign in with email' : 'create account'}
            </span>
            <div className={`flex-1 h-px ${isDark ? 'bg-[#3A3A5C]' : 'bg-[#E8EAF6]'}`} />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-[#FF6B6B]/15 border border-[#FF6B6B]/40 text-[#FF6B6B] text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {!isLogin && (
              <>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full px-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                    isDark
                      ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
                      : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                  }`}
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={18}
                    max={100}
                    required
                    placeholder="Age"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                      isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-white'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                    }`}
                  />
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as Gender)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                      isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-white'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                    }`}
                  >
                    <option value="woman">Woman</option>
                    <option value="man">Man</option>
                    <option value="non-binary">Non-binary</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </>
            )}

            <input
              type="email"
              required
              placeholder="Email address (demo@ashdating.app)"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full px-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
                  : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
              }`}
            />

            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="Password (password123 for demo)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-4 py-3 pr-11 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
                  isDark
                    ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
                    : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3C0] hover:text-[#6C63FF]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl font-bold text-white shadow-md transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
            >
              {submitting ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Free Account'}
            </button>
          </form>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => {
                setIsLogin((p) => !p);
                setError(null);
              }}
              className="text-sm font-semibold text-[#6C63FF] hover:underline cursor-pointer"
            >
              {isLogin ? "Don't have an account? Sign up free" : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

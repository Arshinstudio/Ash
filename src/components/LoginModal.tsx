import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Flame, KeyRound, MailCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { calculateAgeFromDob, getMaxAdultDob, isAdultDob } from '../utils/validation';
import { LocationFields } from './LocationFields';
import type { Gender, RelationshipIntention, SupportedLanguage } from '../types/dating';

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
    title: 'Welcome to ASH',
    subtitle: 'Connect with genuine Indian singles across India and the global Indian community.',
  },
};

const QUICK_INTERESTS = ['music', 'travel', 'chai', 'food', 'fitness', 'movies', 'books', 'art'];

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  reason = 'banner',
  guestViewCount = 0,
  onClose,
  onSuccess,
}) => {
  const {
    firebaseUser,
    needsVerification,
    needsOnboarding,
    loginWithEmail,
    loginWithGoogle,
    registerWithEmail,
    completeOnboarding,
    resendVerificationEmail,
    checkEmailVerified,
    sendPasswordReset,
    logout,
  } = useAuth();
  const { isDark } = useTheme();
  const { language, setLanguage } = useLanguage();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('1999-01-15');
  const [gender, setGender] = useState<Gender>('woman');
  const [relationshipIntention, setRelationshipIntention] = useState<RelationshipIntention>('long-term');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['chai', 'music', 'travel']);
  const [country, setCountry] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (needsOnboarding && firebaseUser) {
      setName(firebaseUser.displayName || '');
      setError(null);
      setInfoMsg(null);
    }
  }, [needsOnboarding, firebaseUser]);

  if (!open) return null;

  const copy = PROMPT_COPY[reason];
  const maxDob = getMaxAdultDob();
  const computedAge = calculateAgeFromDob(dateOfBirth);

  const toggleInterest = (tag: string) => {
    setSelectedInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : prev.length < 8 ? [...prev, tag] : prev
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await sendPasswordReset(email);
        setInfoMsg('Password reset link sent! Check your email inbox.');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to send reset link');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      if (!isAdultDob(dateOfBirth)) {
        setError('You must be at least 18 years old to create an ASH account.');
        return;
      }
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!country.trim() || !state.trim() || !city.trim()) {
        setError('Please select your country, state, and city.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        onSuccess?.();
        onClose();
      } else {
        const res = await registerWithEmail({
          email,
          password,
          name,
          dateOfBirth,
          gender,
          country: country.trim(),
          state: state.trim(),
          city: city.trim(),
          interests: selectedInterests,
          relationshipIntention,
          preferredLanguage: language,
        });
        if (res === 'signed_in') {
          onSuccess?.();
          onClose();
        } else {
          setInfoMsg('Verification email sent! Please check your inbox and verify your email.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const outcome = await loginWithGoogle();
      if (outcome === 'signed_in') {
        onSuccess?.();
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!isAdultDob(dateOfBirth)) {
      setError('You must be at least 18 years old to join ASH.');
      return;
    }
    if (!name.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (!country.trim() || !state.trim() || !city.trim()) {
      setError('Please select your country, state, and city.');
      return;
    }
    setSubmitting(true);
    try {
      await completeOnboarding({
        name: name.trim(),
        dateOfBirth,
        gender,
        country: country.trim(),
        state: state.trim(),
        city: city.trim(),
        interests: selectedInterests,
        relationshipIntention,
        preferredLanguage: language,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCheck = async () => {
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const res = await checkEmailVerified();
      if (res === 'verified_signed_in') {
        onSuccess?.();
        onClose();
      } else if (res === 'still_unverified') {
        setError('Your email is not verified yet. Please click the verification link sent to your inbox.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setInfoMsg('Verification email resent! Please check your inbox or spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification email');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError(null);
    setInfoMsg(null);
    await logout();
  };

  const inputClass = `w-full px-4 py-3 rounded-xl border text-sm outline-none focus:ring-2 focus:ring-[#6C63FF] ${
    isDark
      ? 'bg-[#232342] border-[#3A3A5C] text-white placeholder-[#9B9BC0]'
      : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
  }`;

  const renderRegistrationDetails = () => (
    <>
      <input
        type="text"
        required
        maxLength={80}
        placeholder="Full Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className={inputClass}
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold mb-1 text-[#9B9BC0]">
            Date of Birth {computedAge !== null ? `(${computedAge} yrs)` : ''}
          </label>
          <input
            type="date"
            required
            max={maxDob}
            min="1926-01-01"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold mb-1 text-[#9B9BC0]">Gender</label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as Gender)}
            className={inputClass}
          >
            <option value="woman">Woman</option>
            <option value="man">Man</option>
            <option value="non-binary">Non-binary</option>
            <option value="other">Other</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold mb-1 text-[#9B9BC0]">
          Looking For (Relationship Intention)
        </label>
        <select
          value={relationshipIntention}
          onChange={(e) => setRelationshipIntention(e.target.value as RelationshipIntention)}
          className={inputClass}
        >
          <option value="long-term">Long-term Partner</option>
          <option value="serious">Serious Relationship</option>
          <option value="marriage">Marriage-minded</option>
          <option value="casual">Casual Dating</option>
          <option value="friends">New Friends</option>
          <option value="figuring-out">Still Figuring It Out</option>
        </select>
      </div>

      <div>
        <label className="block text-[11px] font-bold mb-1.5 text-[#9B9BC0]">
          Interests ({selectedInterests.length}/8)
        </label>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_INTERESTS.map((tag) => {
            const active = selectedInterests.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleInterest(tag)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold border capitalize transition cursor-pointer ${
                  active
                    ? 'bg-[#6C63FF] border-[#6C63FF] text-white'
                    : isDark
                      ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                      : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6B7194]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      <LocationFields
        country={country}
        state={state}
        city={city}
        required
        compact
        allowGeolocation
        onChange={(loc) => {
          setCountry(loc.country);
          setState(loc.state);
          setCity(loc.city);
        }}
      />
    </>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div
        className={`relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl shadow-2xl transition-colors ${
          isDark ? 'bg-[#1A1A2E] text-[#F0F0FF] border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
        }`}
      >
        <div
          className="px-6 pt-6 pb-5 text-white relative"
          style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
        >
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <select
              aria-label="App language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="px-2 py-1 rounded-lg bg-white/20 text-white text-xs font-bold outline-none cursor-pointer"
            >
              <option value="en" className="text-[#1A1A2E]">EN</option>
              <option value="hi" className="text-[#1A1A2E]">हिंदी</option>
              <option value="pa" className="text-[#1A1A2E]">ਪੰਜਾਬੀ</option>
            </select>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">
              {reason === 'limit' ? `${guestViewCount} profiles viewed` : 'ASH Dating • 18+ Only'}
            </span>
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight">
            {needsVerification
              ? 'Verify Your Email'
              : needsOnboarding
                ? 'Complete Your Profile'
                : mode === 'reset'
                  ? 'Reset Password'
                  : copy.title}
          </h2>
          <p className="text-sm text-white/85 mt-1 leading-relaxed">
            {needsVerification
              ? `We sent a verification link to ${firebaseUser?.email || 'your email'}.`
              : needsOnboarding
                ? 'Confirm your date of birth (18+ required), gender, preferences, and city to finish your ASH account.'
                : mode === 'reset'
                  ? 'Enter your account email and we will send a password recovery link.'
                  : copy.subtitle}
          </p>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-[#FF6B6B]/15 border border-[#FF6B6B]/40 text-[#FF6B6B] text-sm font-medium">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 text-[#10B981] text-sm font-medium">
              {infoMsg}
            </div>
          )}

          {needsVerification ? (
            <div className="space-y-3">
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  isDark ? 'bg-[#232342] border-[#3A3A5C]' : 'bg-[#F5F6FF] border-[#E8EAF6]'
                }`}
              >
                <MailCheck className="w-5 h-5 text-[#4ECDC4] shrink-0 mt-0.5" />
                <p className={`text-xs leading-relaxed ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                  Open the verification email sent to <strong>{firebaseUser?.email}</strong>, click the link, and then tap &ldquo;I&apos;ve Verified&rdquo; below.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={handleVerifyCheck}
                className="w-full py-3.5 rounded-xl font-bold text-white shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Checking...' : "I've Verified — Continue"}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleResend}
                className={`w-full py-3 rounded-xl text-sm font-semibold border cursor-pointer ${
                  isDark ? 'border-[#3A3A5C] text-[#F0F0FF]' : 'border-[#E8EAF6] text-[#1A1A2E]'
                }`}
              >
                Resend Verification Email
              </button>
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="w-full text-xs font-semibold text-[#6C63FF] hover:underline cursor-pointer pt-1"
              >
                Sign out or use a different account
              </button>
            </div>
          ) : needsOnboarding ? (
            <form onSubmit={handleOnboardingSubmit} className="space-y-3">
              {renderRegistrationDetails()}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl font-bold text-white shadow-md cursor-pointer disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
              >
                {submitting ? 'Saving Profile...' : 'Complete Registration'}
              </button>
              <button
                type="button"
                onClick={handleSwitchAccount}
                className="w-full text-xs font-semibold text-[#6C63FF] hover:underline cursor-pointer pt-1"
              >
                Cancel &amp; Sign Out
              </button>
            </form>
          ) : mode === 'reset' ? (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <input
                  type="email"
                  required
                  maxLength={160}
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl font-bold text-white shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
              >
                <KeyRound className="w-4 h-4" />
                <span>{submitting ? 'Sending...' : 'Send Password Reset Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="w-full text-sm font-semibold text-[#6C63FF] hover:underline cursor-pointer pt-1"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className={`w-full py-3.5 px-4 rounded-2xl font-bold border shadow-sm flex items-center justify-center gap-2.5 transition active:scale-[0.99] cursor-pointer disabled:opacity-60 ${
                  isDark
                    ? 'bg-[#232342] border-[#3A3A5C] text-white hover:bg-[#2D2D52]'
                    : 'bg-white border-[#E8EAF6] text-[#1A1A2E] hover:bg-[#F5F6FF]'
                }`}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.77 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09A6.97 6.97 0 0 1 5.49 12c0-.73.13-1.43.35-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3">
                <div className={`flex-1 h-px ${isDark ? 'bg-[#3A3A5C]' : 'bg-[#E8EAF6]'}`} />
                <span
                  className={`text-xs font-semibold uppercase ${isDark ? 'text-[#9B9BC0]' : 'text-[#9CA3C0]'}`}
                >
                  or {mode === 'login' ? 'sign in with email' : 'create account'}
                </span>
                <div className={`flex-1 h-px ${isDark ? 'bg-[#3A3A5C]' : 'bg-[#E8EAF6]'}`} />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === 'register' && renderRegistrationDetails()}

                <input
                  type="email"
                  required
                  maxLength={160}
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputClass}
                />

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="Password (min. 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3C0] hover:text-[#6C63FF]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {mode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setError(null);
                        setInfoMsg(null);
                      }}
                      className="text-xs font-semibold text-[#6C63FF] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl font-bold text-white shadow-md transition active:scale-[0.99] cursor-pointer disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)' }}
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Free Account'}
                </button>

                {mode === 'register' && (
                  <p className={`text-[11px] text-center leading-relaxed ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
                    By creating an account, you confirm you are 18+ and agree to ASH&apos;s Community Guidelines, Terms of Service, and Privacy Policy.
                  </p>
                )}
              </form>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode((p) => (p === 'login' ? 'register' : 'login'));
                    setError(null);
                    setInfoMsg(null);
                  }}
                  className="text-sm font-semibold text-[#6C63FF] hover:underline cursor-pointer"
                >
                  {mode === 'login'
                    ? "Don't have an account? Sign up free"
                    : 'Already have an account? Sign in'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

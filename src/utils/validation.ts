import type { MembershipTier, UserProfile } from '../types/dating';

/**
 * Computes exact integer age from a YYYY-MM-DD date of birth string.
 * Returns null if the format or calendar date is invalid or in the future.
 */
export function calculateAgeFromDob(dob: string, referenceDate: Date = new Date()): number | null {
  if (typeof dob !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const birth = new Date(Date.UTC(year, month - 1, day));
  if (
    birth.getUTCFullYear() !== year ||
    birth.getUTCMonth() !== month - 1 ||
    birth.getUTCDate() !== day
  ) {
    return null;
  }

  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;
  const refDay = referenceDate.getUTCDate();

  let age = refYear - year;
  if (refMonth < month || (refMonth === month && refDay < day)) {
    age -= 1;
  }

  if (age < 0 || age > 120) return null;
  return age;
}

export function isAdultDob(dob: string, referenceDate: Date = new Date()): boolean {
  const age = calculateAgeFromDob(dob, referenceDate);
  return age !== null && age >= 18 && age <= 100;
}

export function getMaxAdultDob(referenceDate: Date = new Date()): string {
  const d = new Date(
    Date.UTC(
      referenceDate.getUTCFullYear() - 18,
      referenceDate.getUTCMonth(),
      referenceDate.getUTCDate()
    )
  );
  return d.toISOString().slice(0, 10);
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isSafeImageSource(src: unknown): boolean {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('asset:')) {
    return /^asset:[a-zA-Z0-9_-]{3,128}$/.test(trimmed);
  }
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 360_000;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.hostname === 'localhost';
  } catch {
    return false;
  }
}

export interface TierEntitlements {
  tier: MembershipTier;
  label: string;
  dailyLikes: number;
  dailySuperLikes: number;
  canUndo: boolean;
  canIncognito: boolean;
  canSeeLikes: boolean;
  canBoost: boolean;
  hasAdvancedFilters: boolean;
  hasAllChatThemes: boolean;
}

export function getTierEntitlements(tier: MembershipTier | undefined | null): TierEntitlements {
  switch (tier) {
    case 'premium':
      return {
        tier: 'premium',
        label: 'ASH Premium',
        dailyLikes: Number.POSITIVE_INFINITY,
        dailySuperLikes: 5,
        canUndo: true,
        canIncognito: true,
        canSeeLikes: true,
        canBoost: true,
        hasAdvancedFilters: true,
        hasAllChatThemes: true,
      };
    case 'plus':
      return {
        tier: 'plus',
        label: 'ASH Plus',
        dailyLikes: 150,
        dailySuperLikes: 2,
        canUndo: true,
        canIncognito: true,
        canSeeLikes: false,
        canBoost: false,
        hasAdvancedFilters: true,
        hasAllChatThemes: false,
      };
    default:
      return {
        tier: 'free',
        label: 'ASH Free',
        dailyLikes: 25,
        dailySuperLikes: 1,
        canUndo: false,
        canIncognito: false,
        canSeeLikes: false,
        canBoost: false,
        hasAdvancedFilters: false,
        hasAllChatThemes: false,
      };
  }
}

export function calculateProfileCompletion(profile: Partial<UserProfile>): {
  percent: number;
  missing: string[];
} {
  const checks: { label: string; done: boolean; weight: number }[] = [
    { label: 'Name & Age', done: Boolean(profile.name?.trim()) && (profile.age || 0) >= 18, weight: 10 },
    { label: 'Location', done: Boolean(profile.country && profile.state && profile.city), weight: 10 },
    {
      label: 'Profile Photo',
      done: Boolean(profile.photoURL && !profile.photoURL.includes('photo-1535713875002')),
      weight: 15,
    },
    { label: '2+ Photos', done: (profile.photos?.length || 0) >= 2, weight: 10 },
    { label: 'Biography (20+ chars)', done: (profile.bio?.trim().length || 0) >= 20, weight: 15 },
    { label: '3+ Interests', done: (profile.interests?.length || 0) >= 3, weight: 10 },
    { label: 'Occupation / Education', done: Boolean(profile.occupation?.trim() || profile.education?.trim()), weight: 10 },
    { label: 'Languages', done: (profile.languages?.length || 0) >= 1, weight: 10 },
    { label: 'Relationship Intention', done: Boolean(profile.relationshipIntention), weight: 10 },
  ];

  const percent = checks.reduce((acc, c) => (c.done ? acc + c.weight : acc), 0);
  const missing = checks.filter((c) => !c.done).map((c) => c.label);
  return { percent: Math.min(100, percent), missing };
}

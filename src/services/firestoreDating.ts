import { deleteUser, type User as FirebaseUser } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  calculateApproxCityDistanceKm,
  formatLocationName,
} from '../data/locations';
import {
  calculateAgeFromDob,
  getTierEntitlements,
  isAdultDob,
  isSafeImageSource,
  sanitizeText,
} from '../utils/validation';
import { primePhotoAssetCache } from '../components/SmartImage';
import type {
  AgeVerificationStatus,
  AuthUser,
  ChatMessage,
  EmergencyContact,
  Gender,
  GenderPreference,
  LifestyleInfo,
  MatchConversation,
  MembershipTier,
  ReceivedLike,
  RelationshipIntention,
  SocialEvent,
  SupportedLanguage,
  SwipeAction,
  SwipeResponse,
  UserBadge,
  UserPreferences,
  UserProfile,
} from '../types/dating';

const PRIMARY_ADMIN_EMAIL = 'arshhpreet2@gmail.com';
const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=700&q=80';
const DEFAULT_EVENT_IMAGE =
  'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=700&q=80';

const BADGE_CATALOG: Record<string, Omit<UserBadge, 'earnedAt'>> = {
  badge_early: {
    id: 'badge_early',
    name: 'Early Explorer',
    description: 'Joined the ASH community',
    icon: 'compass',
    color: '#4ECDC4',
  },
  badge_verified: {
    id: 'badge_verified',
    name: 'Verified Profile',
    description: 'Photo & age verified by moderators',
    icon: 'shield-check',
    color: '#6C63FF',
  },
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  ageRange: { min: 21, max: 38 },
  maxDistance: 20000,
  preferredCountry: '',
  preferredState: '',
  preferredCity: '',
  preferredIntention: '',
  preferredLanguage: 'en',
  genderPreference: 'everyone',
  showMe: true,
  notifications: {
    matches: true,
    messages: true,
    likes: true,
    events: true,
    security: true,
    verification: true,
    push: false,
  },
  privacy: {
    showOnlineStatus: true,
    showDistance: true,
    showReadReceipts: true,
    incognitoMode: false,
  },
};

interface StoredPreferencesMap {
  ageMin: number;
  ageMax: number;
  maxDistance: number;
  preferredCountry?: string;
  preferredState?: string;
  preferredCity?: string;
  preferredIntention?: string;
  preferredLanguage?: SupportedLanguage;
  genderPreference: GenderPreference;
  showMe: boolean;
  notifMatches: boolean;
  notifMessages: boolean;
  notifLikes: boolean;
  notifEvents: boolean;
  notifSecurity?: boolean;
  notifVerification?: boolean;
  notifPush?: boolean;
  showOnlineStatus: boolean;
  showDistance: boolean;
  showReadReceipts?: boolean;
  incognitoMode: boolean;
}

export function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value && typeof value === 'object' && 'toDate' in value) {
    const fn = (value as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? sanitizeText(val, maxLen) : fallback;
  return s.slice(0, maxLen);
}

export function makeRandomId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function getCanonicalMatchId(uid1: string, uid2: string): {
  matchId: string;
  uidA: string;
  uidB: string;
} {
  const [uidA, uidB] = uid1 < uid2 ? [uid1, uid2] : [uid2, uid1];
  return { matchId: `${uidA}_${uidB}`, uidA, uidB };
}

function prefsToStored(prefs: UserPreferences): StoredPreferencesMap {
  const min = Math.max(18, Math.min(100, Number(prefs.ageRange?.min) || 18));
  const max = Math.max(min, Math.min(100, Number(prefs.ageRange?.max) || 50));
  const lang: SupportedLanguage =
    prefs.preferredLanguage === 'hi' || prefs.preferredLanguage === 'pa'
      ? prefs.preferredLanguage
      : 'en';
  return {
    ageMin: min,
    ageMax: max,
    maxDistance: Math.max(1, Math.min(20000, Number(prefs.maxDistance) || 20000)),
    preferredCountry: clampStr(prefs.preferredCountry || '', 80),
    preferredState: clampStr(prefs.preferredState || '', 80),
    preferredCity: clampStr(prefs.preferredCity || '', 80),
    preferredIntention: clampStr(prefs.preferredIntention || '', 40),
    preferredLanguage: lang,
    genderPreference: ['women', 'men', 'everyone'].includes(prefs.genderPreference)
      ? prefs.genderPreference
      : 'everyone',
    showMe: prefs.showMe !== false,
    notifMatches: prefs.notifications?.matches !== false,
    notifMessages: prefs.notifications?.messages !== false,
    notifLikes: prefs.notifications?.likes !== false,
    notifEvents: prefs.notifications?.events !== false,
    notifSecurity: prefs.notifications?.security !== false,
    notifVerification: prefs.notifications?.verification !== false,
    notifPush: Boolean(prefs.notifications?.push),
    showOnlineStatus: prefs.privacy?.showOnlineStatus !== false,
    showDistance: prefs.privacy?.showDistance !== false,
    showReadReceipts: prefs.privacy?.showReadReceipts !== false,
    incognitoMode: Boolean(prefs.privacy?.incognitoMode),
  };
}

function storedToPrefs(raw?: Partial<StoredPreferencesMap> | null): UserPreferences {
  if (!raw) return structuredClone(DEFAULT_PREFERENCES);
  const lang: SupportedLanguage =
    raw.preferredLanguage === 'hi' || raw.preferredLanguage === 'pa'
      ? raw.preferredLanguage
      : 'en';
  return {
    ageRange: {
      min: Math.max(18, Number(raw.ageMin) || 21),
      max: Math.min(100, Number(raw.ageMax) || 38),
    },
    maxDistance: Number(raw.maxDistance) || 20000,
    preferredCountry: typeof raw.preferredCountry === 'string' ? raw.preferredCountry : '',
    preferredState: typeof raw.preferredState === 'string' ? raw.preferredState : '',
    preferredCity: typeof raw.preferredCity === 'string' ? raw.preferredCity : '',
    preferredIntention:
      typeof raw.preferredIntention === 'string'
        ? (raw.preferredIntention as RelationshipIntention)
        : '',
    preferredLanguage: lang,
    genderPreference: (raw.genderPreference as GenderPreference) || 'everyone',
    showMe: raw.showMe !== false,
    notifications: {
      matches: raw.notifMatches !== false,
      messages: raw.notifMessages !== false,
      likes: raw.notifLikes !== false,
      events: raw.notifEvents !== false,
      security: raw.notifSecurity !== false,
      verification: raw.notifVerification !== false,
      push: Boolean(raw.notifPush),
    },
    privacy: {
      showOnlineStatus: raw.showOnlineStatus !== false,
      showDistance: raw.showDistance !== false,
      showReadReceipts: raw.showReadReceipts !== false,
      incognitoMode: Boolean(raw.incognitoMode),
    },
  };
}

function extractLocationFields(data: Record<string, unknown>): {
  country: string;
  state: string;
  city: string;
  locationName: string;
} {
  let country = clampStr(data.country, 80);
  let state = clampStr(data.state, 80);
  let city = clampStr(data.city, 80);
  const rawLoc = clampStr(data.locationName, 160);

  if ((!city || !state || !country) && rawLoc) {
    const parts = rawLoc
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!city && parts[0]) city = parts[0];
    if (!state && parts.length >= 2) state = parts[1];
    if (!country && parts.length >= 3) country = parts[2];
  }

  const formatted = formatLocationName(city, state, country) || rawLoc || 'India';
  return { country, state, city, locationName: formatted };
}

export function mapPublicProfile(
  data: Record<string, unknown>,
  distanceOrigin?: { city?: string; state?: string; country?: string } | null,
  showDistance = true
): UserProfile {
  const createdAt = toIso(data.createdAt);
  const loc = extractLocationFields(data);
  const approxDistance =
    showDistance && distanceOrigin
      ? calculateApproxCityDistanceKm(distanceOrigin, loc)
      : null;

  const rawPhotoUrl = String(data.photoURL || DEFAULT_AVATAR);
  const safePhotoUrl = isSafeImageSource(rawPhotoUrl) ? rawPhotoUrl : DEFAULT_AVATAR;
  const rawPhotos = Array.isArray(data.photos)
    ? (data.photos as unknown[])
        .map((p) => String(p || ''))
        .filter((p) => isSafeImageSource(p))
    : [];

  const verifiedBool = Boolean(data.isVerified);
  const ageVerif: AgeVerificationStatus =
    data.ageVerificationStatus === 'verified' || data.ageVerificationStatus === 'pending'
      ? data.ageVerificationStatus
      : verifiedBool
        ? 'verified'
        : 'self_declared';

  return {
    id: String(data.id || ''),
    name: String(data.name || 'ASH Member'),
    age: Number(data.age) || 18,
    gender: (data.gender as Gender) || 'other',
    bio: String(data.bio || ''),
    photoURL: safePhotoUrl,
    photos: rawPhotos.length > 0 ? rawPhotos : [safePhotoUrl],
    interests: Array.isArray(data.interests) ? (data.interests as string[]) : [],
    distance: approxDistance,
    occupation: String(data.occupation || ''),
    education: typeof data.education === 'string' ? data.education : '',
    languages: Array.isArray(data.languages) ? (data.languages as string[]) : [],
    relationshipIntention:
      typeof data.relationshipIntention === 'string'
        ? (data.relationshipIntention as RelationshipIntention)
        : '',
    heightCm: typeof data.heightCm === 'number' ? data.heightCm : 0,
    lifestyle:
      data.lifestyle && typeof data.lifestyle === 'object'
        ? (data.lifestyle as LifestyleInfo)
        : {},
    personalityType: typeof data.personalityType === 'string' ? data.personalityType : '',
    country: loc.country,
    state: loc.state,
    city: loc.city,
    locationName: loc.locationName,
    isVerified: verifiedBool,
    ageVerificationStatus: ageVerif,
    isSuspended: Boolean(data.isSuspended),
    membershipTier:
      data.membershipTier === 'plus' || data.membershipTier === 'premium'
        ? data.membershipTier
        : 'free',
    boostedUntil: typeof data.boostedUntil === 'string' ? data.boostedUntil : '',
    isOnline: Boolean(data.isOnline),
    showMe: data.showMe !== false,
    createdAt,
    lastActive: toIso(data.lastActive),
  };
}

async function getBlockedUidSet(uid: string): Promise<Set<string>> {
  let asBlocker;
  let asBlocked;
  try {
    [asBlocker, asBlocked] = await Promise.all([
      getDocs(query(collection(db, 'blocks'), where('blockerUid', '==', uid))),
      getDocs(query(collection(db, 'blocks'), where('blockedUid', '==', uid))),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blocks');
  }
  const blocked = new Set<string>();
  for (const d of asBlocker.docs) {
    const target = d.data()?.blockedUid;
    if (typeof target === 'string' && target) blocked.add(target);
  }
  for (const d of asBlocked.docs) {
    const source = d.data()?.blockerUid;
    if (typeof source === 'string' && source) blocked.add(source);
  }
  return blocked;
}

async function isBlockedBetween(uid1: string, uid2: string): Promise<boolean> {
  try {
    const [b1, b2] = await Promise.all([
      getDoc(doc(db, 'blocks', `${uid1}_${uid2}`)),
      getDoc(doc(db, 'blocks', `${uid2}_${uid1}`)),
    ]);
    return b1.exists() || b2.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `blocks/${uid1}_${uid2}`);
  }
}

export async function logTechnicalError(
  uid: string,
  context: string,
  message: string
): Promise<void> {
  if (!uid) return;
  const logId = makeRandomId('err');
  try {
    await setDoc(doc(db, 'errorLogs', logId), {
      id: logId,
      uid,
      context: clampStr(context, 100),
      message: clampStr(message, 500),
      createdAt: serverTimestamp(),
    });
  } catch {
    // ignore recursive logging errors
  }
}

export async function bootstrapUserProfile(
  fbUser: FirebaseUser,
  input: {
    name: string;
    dateOfBirth: string;
    gender: Gender;
    country: string;
    state: string;
    city: string;
    interests?: string[];
    relationshipIntention?: RelationshipIntention;
    preferredLanguage?: SupportedLanguage;
  }
): Promise<AuthUser> {
  const cleanName = clampStr(input.name, 80);
  if (!cleanName) {
    throw new Error('Full name is required');
  }
  if (!isAdultDob(input.dateOfBirth)) {
    throw new Error('You must be at least 18 years old to join ASH');
  }
  const ageNum = calculateAgeFromDob(input.dateOfBirth) ?? 18;

  const cleanCountry = clampStr(input.country, 80);
  const cleanState = clampStr(input.state, 80);
  const cleanCity = clampStr(input.city, 80);
  if (!cleanCountry || !cleanState || !cleanCity) {
    throw new Error('Country, state, and city are required');
  }
  const locationName = clampStr(formatLocationName(cleanCity, cleanState, cleanCountry), 160);

  const genderVal: Gender = ['woman', 'man', 'non-binary', 'other'].includes(input.gender)
    ? input.gender
    : 'other';

  const cleanInterests = (
    Array.isArray(input.interests) && input.interests.length > 0
      ? input.interests
      : ['chai', 'travel', 'music']
  )
    .map((i) => clampStr(i, 40).toLowerCase())
    .filter(Boolean)
    .slice(0, 15);

  const intentionVal: RelationshipIntention = [
    '',
    'long-term',
    'serious',
    'marriage',
    'casual',
    'friends',
    'figuring-out',
  ].includes(input.relationshipIntention || '')
    ? (input.relationshipIntention as RelationshipIntention)
    : '';

  const langVal: SupportedLanguage =
    input.preferredLanguage === 'hi' || input.preferredLanguage === 'pa'
      ? input.preferredLanguage
      : 'en';

  const photo = clampStr(fbUser.photoURL || '', 500) || DEFAULT_AVATAR;
  const uid = fbUser.uid;
  const today = todayKey();
  const defaultPrefs: UserPreferences = {
    ...structuredClone(DEFAULT_PREFERENCES),
    preferredLanguage: langVal,
  };

  const batch = writeBatch(db);
  const publicRef = doc(db, 'publicProfiles', uid);
  const privateRef = doc(db, 'users', uid);

  batch.set(publicRef, {
    id: uid,
    name: cleanName,
    age: ageNum,
    gender: genderVal,
    bio: 'New to ASH! Excited to connect with genuine people.',
    photoURL: photo,
    photos: [photo],
    interests: cleanInterests,
    occupation: 'ASH Member',
    education: '',
    languages: [langVal === 'hi' ? 'Hindi' : langVal === 'pa' ? 'Punjabi' : 'English'],
    relationshipIntention: intentionVal,
    heightCm: 0,
    lifestyle: {},
    personalityType: '',
    country: cleanCountry,
    state: cleanState,
    city: cleanCity,
    locationName,
    isVerified: false,
    ageVerificationStatus: 'self_declared',
    isSuspended: false,
    membershipTier: 'free',
    boostedUntil: '',
    isOnline: true,
    showMe: true,
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
  });

  batch.set(privateRef, {
    uid,
    email: clampStr(fbUser.email || '', 160),
    dateOfBirth: input.dateOfBirth.trim(),
    membershipTier: 'free',
    isPremium: false,
    premiumPlan: 'none',
    preferredLanguage: langVal,
    swipesUsedToday: 0,
    superLikesUsedToday: 0,
    lastSwipeDate: today,
    badgeIds: ['badge_early'],
    preferences: prefsToStored(defaultPrefs),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const welcomeNotifId = makeRandomId('notif');
  batch.set(doc(db, 'notifications', welcomeNotifId), {
    id: welcomeNotifId,
    recipientUid: uid,
    senderUid: '',
    type: 'security',
    title: 'Welcome to ASH',
    body: 'Your account is active. Complete your profile and consider photo verification for added trust.',
    read: false,
    linkTab: 'profile',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${uid}`);
  }

  const created = await loadAuthUser(fbUser);
  if (!created) {
    throw new Error('Failed to load newly created user profile');
  }
  return created;
}

export async function loadAuthUser(fbUser: FirebaseUser): Promise<AuthUser | null> {
  const uid = fbUser.uid;
  let pubSnap;
  let privSnap;
  try {
    [pubSnap, privSnap] = await Promise.all([
      getDoc(doc(db, 'publicProfiles', uid)),
      getDoc(doc(db, 'users', uid)),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (!pubSnap.exists() || !privSnap.exists()) {
    return null;
  }

  const [adminSnap, suspSnap] = await Promise.all([
    getDoc(doc(db, 'admins', uid)).catch(() => null),
    getDoc(doc(db, 'suspensions', uid)).catch(() => null),
  ]);

  const isPrimaryAdmin =
    Boolean(fbUser.emailVerified) && fbUser.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL;
  const isAdmin = isPrimaryAdmin || Boolean(adminSnap?.exists());

  const suspension =
    suspSnap?.exists() && suspSnap.data()?.active
      ? {
          active: true,
          type: (suspSnap.data()?.type === 'banned' ? 'banned' : 'suspended') as
            | 'suspended'
            | 'banned',
          reason: String(suspSnap.data()?.reason || 'Account restricted by moderation.'),
        }
      : null;

  const pubData = pubSnap.data();
  const privData = privSnap.data();
  const createdAt = toIso(pubData.createdAt);
  const today = todayKey();
  const isNewDay = privData.lastSwipeDate !== today;

  if (!suspension?.active) {
    updateDoc(doc(db, 'publicProfiles', uid), {
      isOnline: true,
      lastActive: serverTimestamp(),
    }).catch(() => {});
  }

  const badgeIds: string[] = Array.isArray(privData.badgeIds)
    ? privData.badgeIds
    : ['badge_early'];
  const badges: UserBadge[] = badgeIds
    .map((id) => BADGE_CATALOG[id])
    .filter(Boolean)
    .map((b) => ({ ...b, earnedAt: createdAt }));

  const tierRaw = privData.membershipTier;
  const membershipTier: MembershipTier =
    tierRaw === 'premium' || tierRaw === 'plus'
      ? tierRaw
      : privData.isPremium
        ? 'premium'
        : 'free';

  const planRaw = privData.premiumPlan;
  const premiumPlan =
    planRaw === 'trial' || planRaw === 'monthly' || planRaw === 'yearly' ? planRaw : null;

  const langRaw = privData.preferredLanguage;
  const preferredLanguage: SupportedLanguage =
    langRaw === 'hi' || langRaw === 'pa' ? langRaw : 'en';

  const mappedPublic = mapPublicProfile(pubData);

  return {
    ...mappedPublic,
    email: String(privData.email || fbUser.email || ''),
    dateOfBirth: typeof privData.dateOfBirth === 'string' ? privData.dateOfBirth : undefined,
    badges,
    membershipTier,
    isPremium: membershipTier === 'premium' || Boolean(privData.isPremium),
    premiumPlan,
    preferredLanguage,
    swipesUsedToday: isNewDay ? 0 : Number(privData.swipesUsedToday) || 0,
    superLikesUsedToday: isNewDay ? 0 : Number(privData.superLikesUsedToday) || 0,
    preferences: storedToPrefs(privData.preferences as StoredPreferencesMap),
    isAdmin,
    isPrimaryAdmin,
    suspension,
  };
}

export async function getPublicProfileById(
  userId: string
): Promise<UserProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', userId));
    if (!snap.exists()) return null;
    return mapPublicProfile(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${userId}`);
  }
}

export async function getDiscoverableProfiles(
  currentUser: AuthUser | null,
  filters?: {
    minAge?: number;
    maxAge?: number;
    maxDistance?: number;
    gender?: string;
    country?: string;
    state?: string;
    city?: string;
    intention?: RelationshipIntention;
    sortBy?: string;
  }
): Promise<UserProfile[]> {
  if (!currentUser || currentUser.suspension?.active) {
    return [];
  }

  let profilesSnap;
  let swipesSnap;
  let blockedIds: Set<string>;
  try {
    [profilesSnap, swipesSnap, blockedIds] = await Promise.all([
      getDocs(
        query(
          collection(db, 'publicProfiles'),
          where('showMe', '==', true),
          where('age', '>=', 18)
        )
      ),
      getDocs(collection(db, 'users', currentUser.id, 'swipes')),
      getBlockedUidSet(currentUser.id),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }

  const swipedIds = new Set(swipesSnap.docs.map((d) => d.id));

  const minAge = filters?.minAge ?? currentUser.preferences.ageRange.min ?? 18;
  const maxAge = filters?.maxAge ?? currentUser.preferences.ageRange.max ?? 100;
  const maxDistance = filters?.maxDistance ?? currentUser.preferences.maxDistance ?? 20000;
  const genderPref = filters?.gender ?? currentUser.preferences.genderPreference ?? 'everyone';
  const intentionPref =
    filters?.intention !== undefined
      ? filters.intention
      : currentUser.preferences.preferredIntention || '';

  const rawCityFilter = filters?.city;
  const isExploreOverseas = rawCityFilter === 'Overseas';
  const prefCountry =
    filters?.country !== undefined
      ? filters.country.trim()
      : (currentUser.preferences.preferredCountry || '').trim();
  const prefState =
    filters?.state !== undefined
      ? filters.state.trim()
      : (currentUser.preferences.preferredState || '').trim();
  const prefCity =
    rawCityFilter !== undefined
      ? rawCityFilter === 'All Locations' || rawCityFilter === 'Overseas'
        ? ''
        : rawCityFilter.trim()
      : (currentUser.preferences.preferredCity || '').trim();

  const distanceOrigin = prefCity
    ? { city: prefCity, state: prefState, country: prefCountry }
    : {
        city: currentUser.city || (currentUser.locationName || '').split(',')[0]?.trim(),
        state: currentUser.state,
        country: currentUser.country,
      };
  const showDistance = currentUser.preferences.privacy?.showDistance !== false;

  const list = profilesSnap.docs
    .map((d) => mapPublicProfile(d.data(), distanceOrigin, showDistance))
    .filter((p) => {
      if (p.id === currentUser.id) return false;
      if (p.isSuspended) return false;
      if (swipedIds.has(p.id) || blockedIds.has(p.id)) return false;
      if (p.age < Math.max(18, minAge) || p.age > maxAge) return false;
      if (genderPref === 'women' && p.gender !== 'woman') return false;
      if (genderPref === 'men' && p.gender !== 'man') return false;
      if (intentionPref && p.relationshipIntention !== intentionPref) return false;

      if (isExploreOverseas) {
        const cLower = (p.country || '').trim().toLowerCase();
        if (!cLower || cLower === 'india') return false;
        return true;
      }

      if (prefCountry) {
        const matchesCountry =
          (p.country || '').toLowerCase() === prefCountry.toLowerCase() ||
          (p.locationName || '').toLowerCase().includes(prefCountry.toLowerCase());
        if (!matchesCountry) return false;
      }

      if (prefState) {
        const matchesState =
          (p.state || '').toLowerCase() === prefState.toLowerCase() ||
          (p.locationName || '').toLowerCase().includes(prefState.toLowerCase());
        if (!matchesState) return false;
      }

      if (prefCity) {
        if (maxDistance < 20000 && typeof p.distance === 'number') {
          if (p.distance > maxDistance) return false;
        } else {
          const matchesCity =
            (p.city || '').toLowerCase() === prefCity.toLowerCase() ||
            (p.locationName || '').toLowerCase().includes(prefCity.toLowerCase());
          if (!matchesCity) return false;
        }
      } else if (maxDistance < 20000) {
        if (typeof p.distance === 'number') {
          if (p.distance > maxDistance) return false;
        } else if (
          (p.city || '').toLowerCase() !== (distanceOrigin.city || '').toLowerCase()
        ) {
          return false;
        }
      }

      return true;
    });

  const nowMs = Date.now();
  const isBoosted = (p: UserProfile) =>
    Boolean(p.boostedUntil && new Date(p.boostedUntil).getTime() > nowMs);

  if (filters?.sortBy === 'distance') {
    return [...list].sort((a, b) => {
      const da = typeof a.distance === 'number' ? a.distance : Number.MAX_SAFE_INTEGER;
      const dbDist = typeof b.distance === 'number' ? b.distance : Number.MAX_SAFE_INTEGER;
      if (da !== dbDist) return da - dbDist;
      return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
    });
  }
  if (filters?.sortBy === 'newest') {
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  return [...list].sort((a, b) => {
    const boostDiff = Number(isBoosted(b)) - Number(isBoosted(a));
    if (boostDiff !== 0) return boostDiff;
    return new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime();
  });
}

export async function getTopPicks(currentUser: AuthUser): Promise<UserProfile[]> {
  const candidates = await getDiscoverableProfiles(currentUser, {
    minAge: 18,
    maxAge: 100,
    maxDistance: 20000,
    country: '',
    state: '',
    city: '',
    intention: '',
    gender: currentUser.preferences.genderPreference,
  });
  return [...candidates]
    .sort((a, b) => Number(b.isVerified) - Number(a.isVerified))
    .slice(0, 6);
}

/**
 * Uses a Firestore transaction to prevent duplicate matches and safely handle
 * simultaneous mutual likes.
 */
export async function recordSwipe(
  currentUser: AuthUser,
  targetProfile: UserProfile,
  action: SwipeAction
): Promise<SwipeResponse> {
  if (currentUser.suspension?.active) {
    throw new Error('Your account is currently suspended.');
  }

  const uid = currentUser.id;
  const targetId = targetProfile.id;
  if (uid === targetId) {
    throw new Error('Cannot swipe on your own profile');
  }

  const entitlements = getTierEntitlements(currentUser.membershipTier);
  if (action !== 'superlike' && currentUser.swipesUsedToday >= entitlements.dailyLikes) {
    throw new Error('Daily like limit reached. Upgrade to ASH Plus or Premium for more likes.');
  }
  if (action === 'superlike' && currentUser.superLikesUsedToday >= entitlements.dailySuperLikes) {
    throw new Error('Daily Super Like limit reached.');
  }

  const nextSwipes = currentUser.swipesUsedToday + 1;
  const nextSupers =
    action === 'superlike'
      ? currentUser.superLikesUsedToday + 1
      : currentUser.superLikesUsedToday;

  const incomingLikeRef = doc(db, 'likes', `${targetId}_${uid}`);
  const outgoingLikeRef = doc(db, 'likes', `${uid}_${targetId}`);
  const { matchId, uidA, uidB } = getCanonicalMatchId(uid, targetId);
  const matchRef = doc(db, 'matches', matchId);
  const block1Ref = doc(db, 'blocks', `${uid}_${targetId}`);
  const block2Ref = doc(db, 'blocks', `${targetId}_${uid}`);
  const swipeRef = doc(db, 'users', uid, 'swipes', targetId);
  const userRef = doc(db, 'users', uid);

  let createdMatch: MatchConversation | undefined;

  try {
    await runTransaction(db, async (tx) => {
      const [b1, b2, existingMatchSnap, incomingSnap] = await Promise.all([
        tx.get(block1Ref),
        tx.get(block2Ref),
        tx.get(matchRef),
        tx.get(incomingLikeRef),
      ]);

      if (b1.exists() || b2.exists()) {
        throw new Error('Cannot interact with a blocked user');
      }

      const isMutual =
        (action === 'like' || action === 'superlike') &&
        !existingMatchSnap.exists() &&
        incomingSnap.exists() &&
        incomingSnap.data()?.status === 'pending';

      tx.set(swipeRef, {
        ownerId: uid,
        targetId,
        action,
        createdAt: serverTimestamp(),
      });

      tx.update(userRef, {
        swipesUsedToday: nextSwipes,
        superLikesUsedToday: nextSupers,
        lastSwipeDate: todayKey(),
        updatedAt: serverTimestamp(),
      });

      if (isMutual) {
        tx.update(incomingLikeRef, {
          status: 'matched',
          updatedAt: serverTimestamp(),
        });
        tx.set(outgoingLikeRef, {
          id: `${uid}_${targetId}`,
          fromUid: uid,
          toUid: targetId,
          type: action,
          status: 'matched',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.set(matchRef, {
          id: matchId,
          uidA,
          uidB,
          chatThemeId: 'default',
          lastMessageText: '',
          lastMessageSenderId: '',
          lastMessageAt: serverTimestamp(),
          unreadA: 0,
          unreadB: 0,
          matchedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdMatch = {
          matchId,
          otherUser: targetProfile,
          latestMessage: null,
          unreadCount: 0,
          matchedAt: new Date().toISOString(),
          chatThemeId: 'default',
        };
      } else if ((action === 'like' || action === 'superlike') && !existingMatchSnap.exists()) {
        tx.set(outgoingLikeRef, {
          id: `${uid}_${targetId}`,
          fromUid: uid,
          toUid: targetId,
          type: action,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('blocked')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/swipes/${targetId}`);
  }

  if (createdMatch) {
    const notifId = makeRandomId('notif');
    setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientUid: targetId,
      senderUid: uid,
      type: 'match',
      title: `New Match with ${currentUser.name}!`,
      body: 'You liked each other. Say hello!',
      read: false,
      linkTab: 'matches',
      createdAt: serverTimestamp(),
    }).catch(() => {});
  }

  return {
    success: true,
    swipeId: targetId,
    isMatch: Boolean(createdMatch),
    match: createdMatch,
    swipesUsedToday: nextSwipes,
    superLikesUsedToday: nextSupers,
  };
}

export async function undoLastSwipe(
  currentUser: AuthUser,
  targetId: string,
  lastAction: SwipeAction
): Promise<{ swipesUsedToday: number; superLikesUsedToday: number }> {
  const entitlements = getTierEntitlements(currentUser.membershipTier);
  if (!entitlements.canUndo) {
    throw new Error('Undo swipe requires ASH Plus or ASH Premium.');
  }

  const uid = currentUser.id;
  const nextSwipes = Math.max(0, currentUser.swipesUsedToday - 1);
  const nextSupers =
    lastAction === 'superlike'
      ? Math.max(0, currentUser.superLikesUsedToday - 1)
      : currentUser.superLikesUsedToday;

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'swipes', targetId));
    batch.update(doc(db, 'users', uid), {
      swipesUsedToday: nextSwipes,
      superLikesUsedToday: nextSupers,
      lastSwipeDate: todayKey(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    const outLikeRef = doc(db, 'likes', `${uid}_${targetId}`);
    const outLikeSnap = await getDoc(outLikeRef);
    if (outLikeSnap.exists() && outLikeSnap.data()?.status === 'pending') {
      await deleteDoc(outLikeRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/swipes/${targetId}`);
  }

  return {
    swipesUsedToday: nextSwipes,
    superLikesUsedToday: nextSupers,
  };
}

export async function loadMatchesAndLikes(currentUser: AuthUser): Promise<{
  matches: MatchConversation[];
  receivedLikes: ReceivedLike[];
}> {
  const uid = currentUser.id;
  let snapA;
  let snapB;
  let likesSnap;
  let blockedIds: Set<string>;
  try {
    [snapA, snapB, likesSnap, blockedIds] = await Promise.all([
      getDocs(query(collection(db, 'matches'), where('uidA', '==', uid))),
      getDocs(query(collection(db, 'matches'), where('uidB', '==', uid))),
      getDocs(query(collection(db, 'likes'), where('toUid', '==', uid))),
      getBlockedUidSet(uid),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'matches');
  }

  const allMatchDocs = [...snapA.docs, ...snapB.docs].filter((d) => {
    const data = d.data();
    const otherUid = data.uidA === uid ? String(data.uidB) : String(data.uidA);
    return !blockedIds.has(otherUid);
  });
  const partnerUids = new Set<string>();

  for (const d of allMatchDocs) {
    const data = d.data();
    const otherUid = data.uidA === uid ? String(data.uidB) : String(data.uidA);
    partnerUids.add(otherUid);
  }

  const pendingLikes = likesSnap.docs.filter((d) => {
    const data = d.data();
    return data?.status === 'pending' && !blockedIds.has(String(data.fromUid));
  });
  for (const d of pendingLikes) {
    partnerUids.add(String(d.data().fromUid));
  }

  const profileMap = new Map<string, UserProfile>();
  await Promise.all(
    Array.from(partnerUids).map(async (pid) => {
      try {
        const snap = await getDoc(doc(db, 'publicProfiles', pid));
        if (snap.exists()) {
          profileMap.set(pid, mapPublicProfile(snap.data()));
        }
      } catch {
        // Skip deleted or inaccessible profiles
      }
    })
  );

  const matches: MatchConversation[] = [];
  for (const d of allMatchDocs) {
    const data = d.data();
    const isA = data.uidA === uid;
    const otherUid = isA ? String(data.uidB) : String(data.uidA);
    const otherUser = profileMap.get(otherUid);
    if (!otherUser) continue;

    const lastText = String(data.lastMessageText || '');
    const latestMessage: ChatMessage | null = lastText
      ? {
          id: 'latest',
          matchId: d.id,
          senderId: String(data.lastMessageSenderId || ''),
          content: lastText,
          type: 'text',
          timestamp: toIso(data.lastMessageAt),
          read: (isA ? Number(data.unreadA) : Number(data.unreadB)) === 0,
        }
      : null;

    matches.push({
      matchId: d.id,
      otherUser,
      latestMessage,
      unreadCount: isA ? Number(data.unreadA) || 0 : Number(data.unreadB) || 0,
      matchedAt: toIso(data.matchedAt),
      chatThemeId: String(data.chatThemeId || 'default'),
    });
  }

  matches.sort((a, b) => {
    const ta = new Date(a.latestMessage?.timestamp || a.matchedAt).getTime();
    const tb = new Date(b.latestMessage?.timestamp || b.matchedAt).getTime();
    return tb - ta;
  });

  const receivedLikes: ReceivedLike[] = [];
  for (const d of pendingLikes) {
    const data = d.data();
    const liker = profileMap.get(String(data.fromUid));
    if (!liker || liker.isSuspended) continue;
    receivedLikes.push({
      id: d.id,
      user: liker,
      timestamp: toIso(data.createdAt),
      type: data.type === 'superlike' ? 'superlike' : 'like',
    });
  }

  receivedLikes.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return { matches, receivedLikes };
}

export function subscribeMatchesRealtime(
  uid: string,
  onChange: () => void
): Unsubscribe {
  const qA = query(collection(db, 'matches'), where('uidA', '==', uid));
  const qB = query(collection(db, 'matches'), where('uidB', '==', uid));
  const qLikes = query(collection(db, 'likes'), where('toUid', '==', uid));

  const unsubA = onSnapshot(qA, () => onChange(), () => {});
  const unsubB = onSnapshot(qB, () => onChange(), () => {});
  const unsubLikes = onSnapshot(qLikes, () => onChange(), () => {});

  return () => {
    unsubA();
    unsubB();
    unsubLikes();
  };
}

export async function respondToLike(
  currentUser: AuthUser,
  likeId: string,
  otherUser: UserProfile,
  action: 'like' | 'pass'
): Promise<{ isMatch: boolean; match?: MatchConversation }> {
  const uid = currentUser.id;
  const likeRef = doc(db, 'likes', likeId);

  if (action === 'pass') {
    try {
      const batch = writeBatch(db);
      batch.update(likeRef, { status: 'passed', updatedAt: serverTimestamp() });
      batch.set(doc(db, 'users', uid, 'swipes', otherUser.id), {
        ownerId: uid,
        targetId: otherUser.id,
        action: 'pass',
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      return { isMatch: false };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `likes/${likeId}`);
    }
  }

  if (await isBlockedBetween(uid, otherUser.id)) {
    throw new Error('Cannot respond to a blocked user');
  }

  const { matchId, uidA, uidB } = getCanonicalMatchId(uid, otherUser.id);
  const matchRef = doc(db, 'matches', matchId);

  try {
    await runTransaction(db, async (tx) => {
      const [likeSnap, existingMatchSnap] = await Promise.all([
        tx.get(likeRef),
        tx.get(matchRef),
      ]);
      if (!likeSnap.exists() || likeSnap.data()?.status !== 'pending') {
        throw new Error('This like is no longer active');
      }
      if (existingMatchSnap.exists()) {
        return;
      }

      tx.update(likeRef, { status: 'matched', updatedAt: serverTimestamp() });
      tx.set(doc(db, 'users', uid, 'swipes', otherUser.id), {
        ownerId: uid,
        targetId: otherUser.id,
        action: 'like',
        createdAt: serverTimestamp(),
      });
      tx.set(doc(db, 'likes', `${uid}_${otherUser.id}`), {
        id: `${uid}_${otherUser.id}`,
        fromUid: uid,
        toUid: otherUser.id,
        type: 'like',
        status: 'matched',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.set(matchRef, {
        id: matchId,
        uidA,
        uidB,
        chatThemeId: 'default',
        lastMessageText: '',
        lastMessageSenderId: '',
        lastMessageAt: serverTimestamp(),
        unreadA: 0,
        unreadB: 0,
        matchedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}`);
  }

  const notifId = makeRandomId('notif');
  setDoc(doc(db, 'notifications', notifId), {
    id: notifId,
    recipientUid: otherUser.id,
    senderUid: uid,
    type: 'match',
    title: `New Match with ${currentUser.name}!`,
    body: 'You matched! Start a real-time conversation.',
    read: false,
    linkTab: 'matches',
    createdAt: serverTimestamp(),
  }).catch(() => {});

  return {
    isMatch: true,
    match: {
      matchId,
      otherUser,
      latestMessage: null,
      unreadCount: 0,
      matchedAt: new Date().toISOString(),
      chatThemeId: 'default',
    },
  };
}

export async function deleteMatch(matchId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'matches', matchId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `matches/${matchId}`);
  }
}

export function subscribeMatchMessages(
  matchId: string,
  onMessages: (messages: ChatMessage[]) => void,
  onError?: () => void
): Unsubscribe {
  const path = `matches/${matchId}/messages`;
  const q = query(collection(db, 'matches', matchId, 'messages'), orderBy('createdAt', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: ChatMessage[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          matchId: String(data.matchId || matchId),
          senderId: String(data.senderId || ''),
          content: String(data.content || ''),
          type: data.type === 'image' ? 'image' : 'text',
          imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
          scheduledFor: data.scheduledFor ? String(data.scheduledFor) : undefined,
          timestamp: toIso(data.createdAt),
          read: Boolean(data.read),
          reactions:
            data.reactions && typeof data.reactions === 'object'
              ? (data.reactions as Record<string, string[]>)
              : undefined,
        };
      });
      onMessages(msgs);
    },
    (error) => {
      if (onError) {
        onError();
        return;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function setTypingStatus(
  matchId: string,
  uid: string,
  isTyping: boolean
): Promise<void> {
  try {
    await setDoc(doc(db, 'matches', matchId, 'typing', uid), {
      uid,
      matchId,
      isTyping,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-critical if match was unmatched or closed
  }
}

export function subscribeTypingStatus(
  matchId: string,
  otherUid: string,
  onTyping: (typing: boolean) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'matches', matchId, 'typing', otherUid),
    (snap) => {
      if (!snap.exists()) {
        onTyping(false);
        return;
      }
      const data = snap.data();
      const updatedMs = new Date(toIso(data.updatedAt)).getTime();
      const isFresh = Date.now() - updatedMs < 15000;
      onTyping(Boolean(data.isTyping) && isFresh);
    },
    () => onTyping(false)
  );
}

export async function markMatchRead(
  matchId: string,
  uid: string,
  unreadPartnerMessageIds: string[] = [],
  sendReadReceipts = true
): Promise<void> {
  try {
    const matchRef = doc(db, 'matches', matchId);
    const snap = await getDoc(matchRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const isA = data.uidA === uid;
    const currentUnread = isA ? Number(data.unreadA) : Number(data.unreadB);
    const batch = writeBatch(db);
    let hasWrites = false;

    if (currentUnread > 0) {
      batch.update(matchRef, {
        ...(isA ? { unreadA: 0 } : { unreadB: 0 }),
        updatedAt: serverTimestamp(),
      });
      hasWrites = true;
    }

    if (sendReadReceipts && unreadPartnerMessageIds.length > 0) {
      for (const msgId of unreadPartnerMessageIds.slice(0, 25)) {
        batch.update(doc(db, 'matches', matchId, 'messages', msgId), {
          read: true,
        });
        hasWrites = true;
      }
    }

    if (hasWrites) {
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `matches/${matchId}`);
  }
}

export async function sendChatMessage(
  matchId: string,
  uid: string,
  otherUid: string,
  senderName: string,
  payload: { content: string; type?: 'text' | 'image'; imageUrl?: string; scheduledFor?: string }
): Promise<void> {
  const { uidA, uidB } = getCanonicalMatchId(uid, otherUid);
  const messageId = makeRandomId('msg');
  const cleanContent = clampStr(payload.content, 2000);
  const cleanImageUrl = typeof payload.imageUrl === 'string' ? payload.imageUrl.trim().slice(0, 90000) : '';
  const cleanScheduled = clampStr(payload.scheduledFor || '', 80);
  const msgType = payload.type === 'image' ? 'image' : 'text';

  if (msgType === 'image' && (!cleanImageUrl || !isSafeImageSource(cleanImageUrl))) {
    throw new Error('Invalid or unsafe image URL.');
  }
  if (!cleanContent && !cleanImageUrl) {
    throw new Error('Message content is required');
  }

  try {
    const matchRef = doc(db, 'matches', matchId);
    const matchSnap = await getDoc(matchRef);
    if (!matchSnap.exists()) throw new Error('Match no longer exists');
    const matchData = matchSnap.data();

    const isSenderA = uid === uidA;
    const nextUnreadA = isSenderA ? Number(matchData.unreadA || 0) : Number(matchData.unreadA || 0) + 1;
    const nextUnreadB = isSenderA ? Number(matchData.unreadB || 0) + 1 : Number(matchData.unreadB || 0);

    const batch = writeBatch(db);
    batch.set(doc(db, 'matches', matchId, 'messages', messageId), {
      id: messageId,
      matchId,
      uidA,
      uidB,
      senderId: uid,
      content: cleanContent,
      type: msgType,
      imageUrl: cleanImageUrl,
      scheduledFor: cleanScheduled,
      read: false,
      reactions: {},
      createdAt: serverTimestamp(),
    });

    batch.update(matchRef, {
      lastMessageText: clampStr(cleanContent || 'Sent a photo', 500),
      lastMessageSenderId: uid,
      lastMessageAt: serverTimestamp(),
      unreadA: nextUnreadA,
      unreadB: nextUnreadB,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'matches', matchId, 'typing', uid), {
      uid,
      matchId,
      isTyping: false,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();

    const notifId = makeRandomId('notif');
    setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientUid: otherUid,
      senderUid: uid,
      type: 'message',
      title: `Message from ${clampStr(senderName, 60)}`,
      body: clampStr(cleanContent || 'Sent you a photo', 200),
      read: false,
      linkTab: 'matches',
      createdAt: serverTimestamp(),
    }).catch(() => {});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}/messages/${messageId}`);
  }
}

export async function toggleMessageReaction(
  matchId: string,
  messageId: string,
  uid: string,
  emoji: string
): Promise<void> {
  const msgRef = doc(db, 'matches', matchId, 'messages', messageId);
  try {
    const snap = await getDoc(msgRef);
    if (!snap.exists()) return;
    const existingReactions = {
      ...((snap.data().reactions as Record<string, string[]>) || {}),
    };
    const list = existingReactions[emoji] || [];
    if (list.includes(uid)) {
      const filtered = list.filter((id) => id !== uid);
      if (filtered.length === 0) {
        delete existingReactions[emoji];
      } else {
        existingReactions[emoji] = filtered;
      }
    } else {
      existingReactions[emoji] = [...list, uid];
    }
    await updateDoc(msgRef, { reactions: existingReactions });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `matches/${matchId}/messages/${messageId}`);
  }
}

export async function updateChatTheme(matchId: string, themeId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'matches', matchId), {
      chatThemeId: clampStr(themeId, 40) || 'default',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `matches/${matchId}`);
  }
}

export async function saveUploadedPhotoAsset(
  uid: string,
  input: {
    galleryDataUrl: string;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    byteSize: number;
    sha256: string;
  }
): Promise<string> {
  const assetId = makeRandomId('img');
  try {
    await setDoc(doc(db, 'photoAssets', assetId), {
      id: assetId,
      ownerUid: uid,
      mimeType: input.mimeType,
      dataUrl: input.galleryDataUrl,
      byteSize: input.byteSize,
      sha256: input.sha256,
      createdAt: serverTimestamp(),
    });
    primePhotoAssetCache(assetId, input.galleryDataUrl);
    return `asset:${assetId}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `photoAssets/${assetId}`);
  }
}

export async function deleteUploadedPhotoAsset(assetRef: string): Promise<void> {
  if (!assetRef.startsWith('asset:')) return;
  const assetId = assetRef.slice('asset:'.length);
  try {
    await deleteDoc(doc(db, 'photoAssets', assetId));
  } catch {
    // ignore if already deleted
  }
}

export async function updateProfileDetails(
  currentUser: AuthUser,
  updates: {
    name?: string;
    age?: number;
    occupation?: string;
    education?: string;
    languages?: string[];
    relationshipIntention?: RelationshipIntention;
    heightCm?: number;
    lifestyle?: LifestyleInfo;
    personalityType?: string;
    country?: string;
    state?: string;
    city?: string;
    bio?: string;
    photoURL?: string;
    photos?: string[];
    interests?: string[];
  }
): Promise<AuthUser> {
  const uid = currentUser.id;
  const cleanName = clampStr(updates.name ?? currentUser.name, 80);
  if (!cleanName) throw new Error('Name cannot be empty');

  const ageNum = updates.age !== undefined ? Number(updates.age) : currentUser.age;
  if (Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
    throw new Error('Age must be between 18 and 100');
  }

  const nextCountry = clampStr(updates.country ?? currentUser.country ?? '', 80);
  const nextState = clampStr(updates.state ?? currentUser.state ?? '', 80);
  const nextCity = clampStr(updates.city ?? currentUser.city ?? '', 80);
  if (!nextCountry || !nextState || !nextCity) {
    throw new Error('Country, state, and city are required');
  }
  const nextLocationName = clampStr(
    formatLocationName(nextCity, nextState, nextCountry),
    160
  );

  const rawPhotos = Array.isArray(updates.photos) ? updates.photos : currentUser.photos;
  const cleanPhotos = rawPhotos
    .map((p) => (typeof p === 'string' ? p.trim().slice(0, 500) : ''))
    .filter((p) => Boolean(p) && isSafeImageSource(p))
    .slice(0, 6);

  const candidatePrimary =
    typeof updates.photoURL === 'string' && isSafeImageSource(updates.photoURL)
      ? updates.photoURL.trim().slice(0, 90000)
      : currentUser.photoURL;

  const nextPhotoURL = candidatePrimary || cleanPhotos[0] || DEFAULT_AVATAR;
  if (cleanPhotos.length === 0) {
    cleanPhotos.push(nextPhotoURL.slice(0, 500));
  }

  const cleanInterests = (Array.isArray(updates.interests) ? updates.interests : currentUser.interests)
    .map((i) => clampStr(i, 40).toLowerCase())
    .filter(Boolean)
    .slice(0, 15);

  const cleanLanguages = (Array.isArray(updates.languages) ? updates.languages : currentUser.languages || [])
    .map((l) => clampStr(l, 40))
    .filter(Boolean)
    .slice(0, 12);

  const nextHeight = Number(updates.heightCm ?? currentUser.heightCm ?? 0);
  const validHeight =
    nextHeight === 0 || (nextHeight >= 100 && nextHeight <= 250) ? nextHeight : 0;

  const life = updates.lifestyle ?? currentUser.lifestyle ?? {};
  const cleanLifestyle: LifestyleInfo = {
    smoking: clampStr(life.smoking || '', 40),
    drinking: clampStr(life.drinking || '', 40),
    diet: clampStr(life.diet || '', 40),
    workout: clampStr(life.workout || '', 40),
  };

  const payload = {
    name: cleanName,
    age: ageNum,
    occupation: clampStr(updates.occupation ?? currentUser.occupation ?? '', 80),
    education: clampStr(updates.education ?? currentUser.education ?? '', 100),
    languages: cleanLanguages,
    relationshipIntention: (updates.relationshipIntention ?? currentUser.relationshipIntention ?? '') as RelationshipIntention,
    heightCm: validHeight,
    lifestyle: cleanLifestyle,
    personalityType: clampStr(updates.personalityType ?? currentUser.personalityType ?? '', 40),
    country: nextCountry,
    state: nextState,
    city: nextCity,
    locationName: nextLocationName,
    bio: clampStr(updates.bio ?? currentUser.bio, 500),
    photoURL: nextPhotoURL,
    photos: cleanPhotos,
    interests: cleanInterests,
    lastActive: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'publicProfiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${uid}`);
  }

  return {
    ...currentUser,
    ...payload,
    lastActive: new Date().toISOString(),
  };
}

export async function updateUserPreferences(
  currentUser: AuthUser,
  preferences: UserPreferences
): Promise<UserPreferences> {
  const uid = currentUser.id;
  const entitlements = getTierEntitlements(currentUser.membershipTier);

  const safePrefs: UserPreferences = {
    ...preferences,
    privacy: {
      ...preferences.privacy,
      incognitoMode: entitlements.canIncognito ? preferences.privacy.incognitoMode : false,
    },
  };

  const stored = prefsToStored(safePrefs);
  const normalized = storedToPrefs(stored);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      preferences: stored,
      preferredLanguage: normalized.preferredLanguage || 'en',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'publicProfiles', uid), {
      showMe: stored.incognitoMode ? false : stored.showMe,
      isOnline: stored.showOnlineStatus,
      lastActive: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return normalized;
}

export async function exportUserAccountData(currentUser: AuthUser): Promise<Record<string, unknown>> {
  const uid = currentUser.id;
  const [pubSnap, privSnap, swipesSnap, contactsSnap, blocksSnap, likesOutSnap, notifsSnap, verifSnap] =
    await Promise.all([
      getDoc(doc(db, 'publicProfiles', uid)),
      getDoc(doc(db, 'users', uid)),
      getDocs(collection(db, 'users', uid, 'swipes')),
      getDocs(collection(db, 'users', uid, 'emergencyContacts')),
      getDocs(query(collection(db, 'blocks'), where('blockerUid', '==', uid))),
      getDocs(query(collection(db, 'likes'), where('fromUid', '==', uid))),
      getDocs(query(collection(db, 'notifications'), where('recipientUid', '==', uid))),
      getDoc(doc(db, 'verificationRequests', uid)).catch(() => null),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    uid,
    publicProfile: pubSnap.exists() ? pubSnap.data() : null,
    privateAccount: privSnap.exists() ? privSnap.data() : null,
    swipes: swipesSnap.docs.map((d) => d.data()),
    emergencyContacts: contactsSnap.docs.map((d) => d.data()),
    blockedUsers: blocksSnap.docs.map((d) => d.data()),
    outgoingLikes: likesOutSnap.docs.map((d) => d.data()),
    notifications: notifsSnap.docs.map((d) => d.data()),
    verificationRequest: verifSnap?.exists() ? verifSnap.data() : null,
  };
}

export async function deleteUserAccountAndData(fbUser: FirebaseUser): Promise<void> {
  const uid = fbUser.uid;
  const [swipesSnap, contactsSnap, assetsSnap, notifsSnap, blocksSnap, matchesASnap, matchesBSnap, pendingLikesSnap] =
    await Promise.all([
      getDocs(collection(db, 'users', uid, 'swipes')),
      getDocs(collection(db, 'users', uid, 'emergencyContacts')),
      getDocs(query(collection(db, 'photoAssets'), where('ownerUid', '==', uid))),
      getDocs(query(collection(db, 'notifications'), where('recipientUid', '==', uid))),
      getDocs(query(collection(db, 'blocks'), where('blockerUid', '==', uid))),
      getDocs(query(collection(db, 'matches'), where('uidA', '==', uid))),
      getDocs(query(collection(db, 'matches'), where('uidB', '==', uid))),
      getDocs(query(collection(db, 'likes'), where('fromUid', '==', uid))),
    ]);

  const batch = writeBatch(db);
  for (const d of swipesSnap.docs) batch.delete(d.ref);
  for (const d of contactsSnap.docs) batch.delete(d.ref);
  for (const d of assetsSnap.docs) batch.delete(d.ref);
  for (const d of notifsSnap.docs) batch.delete(d.ref);
  for (const d of blocksSnap.docs) batch.delete(d.ref);
  for (const d of matchesASnap.docs) batch.delete(d.ref);
  for (const d of matchesBSnap.docs) batch.delete(d.ref);
  for (const d of pendingLikesSnap.docs) {
    if (d.data()?.status === 'pending') batch.delete(d.ref);
  }
  batch.delete(doc(db, 'verificationRequests', uid));
  batch.delete(doc(db, 'publicProfiles', uid));
  batch.delete(doc(db, 'users', uid));

  await batch.commit();
  await deleteUser(fbUser);
}

export async function loadEvents(
  uid: string,
  category = 'all'
): Promise<{ events: SocialEvent[]; registeredIds: string[] }> {
  try {
    const snap = await getDocs(collection(db, 'events'));
    let events: SocialEvent[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        description: String(data.description || ''),
        category: (data.category as SocialEvent['category']) || 'social_party',
        location: String(data.location || ''),
        startTime: String(data.startTime || new Date().toISOString()),
        maxAttendees: Number(data.maxAttendees) || 30,
        attendeeIds: Array.isArray(data.attendeeIds) ? (data.attendeeIds as string[]) : [],
        hostName: String(data.hostName || 'ASH Member'),
        imageUrl: String(data.imageUrl || DEFAULT_EVENT_IMAGE),
      };
    });

    if (category && category !== 'all') {
      events = events.filter((e) => e.category === category);
    }
    events.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

    const registeredIds = events.filter((e) => e.attendeeIds.includes(uid)).map((e) => e.id);
    return { events, registeredIds };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'events');
  }
}

export async function createSocialEvent(
  currentUser: AuthUser,
  input: {
    title: string;
    location: string;
    description?: string;
    category?: SocialEvent['category'];
    maxAttendees?: number;
    startTime?: string;
  }
): Promise<SocialEvent> {
  const eventId = makeRandomId('event');
  const startTime =
    input.startTime || new Date(Date.now() + 86400000 * 4).toISOString();
  const maxAttendees = Math.max(2, Math.min(200, Number(input.maxAttendees) || 30));

  const docPayload = {
    id: eventId,
    creatorId: currentUser.id,
    title: clampStr(input.title, 120),
    description: clampStr(input.description || 'Join us for a local meetup!', 600),
    category: input.category || 'singles_mixer',
    location: clampStr(input.location, 150),
    startTime: clampStr(startTime, 40),
    maxAttendees,
    attendeeIds: [currentUser.id],
    hostName: clampStr(currentUser.name, 80),
    imageUrl: DEFAULT_EVENT_IMAGE,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'events', eventId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `events/${eventId}`);
  }

  return {
    id: eventId,
    title: docPayload.title,
    description: docPayload.description,
    category: docPayload.category,
    location: docPayload.location,
    startTime: docPayload.startTime,
    maxAttendees: docPayload.maxAttendees,
    attendeeIds: docPayload.attendeeIds,
    hostName: docPayload.hostName,
    imageUrl: docPayload.imageUrl,
  };
}

export async function toggleEventRegistration(
  eventId: string,
  uid: string
): Promise<{ registered: boolean; event: SocialEvent }> {
  const ref = doc(db, 'events', eventId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) throw new Error('Event not found');
    const data = snap.data();
    const attendeeIds: string[] = Array.isArray(data.attendeeIds)
      ? [...(data.attendeeIds as string[])]
      : [];
    const maxAttendees = Number(data.maxAttendees) || 30;
    const already = attendeeIds.includes(uid);

    let nextIds: string[];
    let registered: boolean;
    if (already) {
      nextIds = attendeeIds.filter((id) => id !== uid);
      registered = false;
    } else {
      if (attendeeIds.length >= maxAttendees) {
        throw new Error('Event is at full capacity');
      }
      nextIds = [...attendeeIds, uid];
      registered = true;
    }

    await updateDoc(ref, {
      attendeeIds: nextIds,
      updatedAt: serverTimestamp(),
    });

    return {
      registered,
      event: {
        id: snap.id,
        title: String(data.title || ''),
        description: String(data.description || ''),
        category: (data.category as SocialEvent['category']) || 'social_party',
        location: String(data.location || ''),
        startTime: String(data.startTime || ''),
        maxAttendees,
        attendeeIds: nextIds,
        hostName: String(data.hostName || ''),
        imageUrl: String(data.imageUrl || DEFAULT_EVENT_IMAGE),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `events/${eventId}`);
  }
}

export async function loadEmergencyContacts(uid: string): Promise<EmergencyContact[]> {
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'emergencyContacts'));
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        phone: String(data.phone || ''),
        relation: String(data.relation || 'Friend'),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `users/${uid}/emergencyContacts`);
  }
}

export async function addEmergencyContact(
  uid: string,
  input: { name: string; phone: string; relation: string }
): Promise<EmergencyContact> {
  const contactId = makeRandomId('ec');
  const cleanName = clampStr(input.name, 80);
  const cleanPhone = clampStr(input.phone, 30);
  const cleanRelation = clampStr(input.relation || 'Friend', 50);

  if (!cleanName || cleanPhone.length < 5) {
    throw new Error('Valid contact name and phone number are required');
  }

  try {
    await setDoc(doc(db, 'users', uid, 'emergencyContacts', contactId), {
      id: contactId,
      ownerId: uid,
      name: cleanName,
      phone: cleanPhone,
      relation: cleanRelation,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}/emergencyContacts/${contactId}`);
  }

  return {
    id: contactId,
    name: cleanName,
    phone: cleanPhone,
    relation: cleanRelation,
  };
}

export async function removeEmergencyContact(uid: string, contactId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'emergencyContacts', contactId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${uid}/emergencyContacts/${contactId}`);
  }
}

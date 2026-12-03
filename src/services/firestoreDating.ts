import type { User as FirebaseUser } from 'firebase/auth';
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
import type {
  AuthUser,
  ChatMessage,
  EmergencyContact,
  Gender,
  GenderPreference,
  MatchConversation,
  ReceivedLike,
  SocialEvent,
  SwipeAction,
  SwipeResponse,
  UserBadge,
  UserPreferences,
  UserProfile,
} from '../types/dating';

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
    description: 'Identity and photo verified',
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
  genderPreference: 'everyone',
  showMe: true,
  notifications: {
    matches: true,
    messages: true,
    likes: true,
    events: true,
  },
  privacy: {
    showOnlineStatus: true,
    showDistance: true,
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
  genderPreference: GenderPreference;
  showMe: boolean;
  notifMatches: boolean;
  notifMessages: boolean;
  notifLikes: boolean;
  notifEvents: boolean;
  showOnlineStatus: boolean;
  showDistance: boolean;
  incognitoMode: boolean;
}

function toIso(value: unknown): string {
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

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.slice(0, maxLen);
}

function makeRandomId(prefix: string): string {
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
  return {
    ageMin: min,
    ageMax: max,
    maxDistance: Math.max(1, Math.min(20000, Number(prefs.maxDistance) || 20000)),
    preferredCountry: clampStr(prefs.preferredCountry || '', 80),
    preferredState: clampStr(prefs.preferredState || '', 80),
    preferredCity: clampStr(prefs.preferredCity || '', 80),
    genderPreference: ['women', 'men', 'everyone'].includes(prefs.genderPreference)
      ? prefs.genderPreference
      : 'everyone',
    showMe: prefs.showMe !== false,
    notifMatches: prefs.notifications?.matches !== false,
    notifMessages: prefs.notifications?.messages !== false,
    notifLikes: prefs.notifications?.likes !== false,
    notifEvents: prefs.notifications?.events !== false,
    showOnlineStatus: prefs.privacy?.showOnlineStatus !== false,
    showDistance: prefs.privacy?.showDistance !== false,
    incognitoMode: Boolean(prefs.privacy?.incognitoMode),
  };
}

function storedToPrefs(raw?: Partial<StoredPreferencesMap> | null): UserPreferences {
  if (!raw) return structuredClone(DEFAULT_PREFERENCES);
  return {
    ageRange: {
      min: Number(raw.ageMin) || 21,
      max: Number(raw.ageMax) || 38,
    },
    maxDistance: Number(raw.maxDistance) || 20000,
    preferredCountry: typeof raw.preferredCountry === 'string' ? raw.preferredCountry : '',
    preferredState: typeof raw.preferredState === 'string' ? raw.preferredState : '',
    preferredCity: typeof raw.preferredCity === 'string' ? raw.preferredCity : '',
    genderPreference: (raw.genderPreference as GenderPreference) || 'everyone',
    showMe: raw.showMe !== false,
    notifications: {
      matches: raw.notifMatches !== false,
      messages: raw.notifMessages !== false,
      likes: raw.notifLikes !== false,
      events: raw.notifEvents !== false,
    },
    privacy: {
      showOnlineStatus: raw.showOnlineStatus !== false,
      showDistance: raw.showDistance !== false,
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

function mapPublicProfile(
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

  return {
    id: String(data.id || ''),
    name: String(data.name || 'ASH Member'),
    age: Number(data.age) || 18,
    gender: (data.gender as Gender) || 'other',
    bio: String(data.bio || ''),
    photoURL: String(data.photoURL || DEFAULT_AVATAR),
    photos: Array.isArray(data.photos) && data.photos.length > 0
      ? (data.photos as string[])
      : [String(data.photoURL || DEFAULT_AVATAR)],
    interests: Array.isArray(data.interests) ? (data.interests as string[]) : [],
    distance: approxDistance,
    occupation: String(data.occupation || ''),
    country: loc.country,
    state: loc.state,
    city: loc.city,
    locationName: loc.locationName,
    isVerified: Boolean(data.isVerified),
    isOnline: Boolean(data.isOnline),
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

export async function bootstrapUserProfile(
  fbUser: FirebaseUser,
  input: {
    name: string;
    age: number;
    gender: Gender;
    country: string;
    state: string;
    city: string;
  }
): Promise<AuthUser> {
  const cleanName = clampStr(input.name, 80);
  if (!cleanName) {
    throw new Error('Full name is required');
  }
  const ageNum = Number(input.age);
  if (Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
    throw new Error('You must be at least 18 years old to join ASH');
  }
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

  const photo = clampStr(fbUser.photoURL || '', 500) || DEFAULT_AVATAR;
  const uid = fbUser.uid;
  const today = todayKey();
  const defaultPrefs = structuredClone(DEFAULT_PREFERENCES);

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
    interests: ['chai', 'travel', 'music'],
    occupation: 'ASH Member',
    country: cleanCountry,
    state: cleanState,
    city: cleanCity,
    locationName,
    isVerified: false, // Server rules strictly forbid self-verification
    isOnline: true,
    showMe: true,
    createdAt: serverTimestamp(),
    lastActive: serverTimestamp(),
  });

  batch.set(privateRef, {
    uid,
    email: clampStr(fbUser.email || '', 160),
    isPremium: false,
    premiumPlan: 'none',
    swipesUsedToday: 0,
    superLikesUsedToday: 0,
    lastSwipeDate: today,
    badgeIds: ['badge_early'],
    preferences: prefsToStored(defaultPrefs),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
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

  const pubData = pubSnap.data();
  const privData = privSnap.data();
  const createdAt = toIso(pubData.createdAt);
  const today = todayKey();
  const isNewDay = privData.lastSwipeDate !== today;

  // Touch lastActive non-blockingly when loading session
  updateDoc(doc(db, 'publicProfiles', uid), {
    isOnline: true,
    lastActive: serverTimestamp(),
  }).catch(() => {});

  const badgeIds: string[] = Array.isArray(privData.badgeIds) ? privData.badgeIds : ['badge_early'];
  const badges: UserBadge[] = badgeIds
    .map((id) => BADGE_CATALOG[id])
    .filter(Boolean)
    .map((b) => ({ ...b, earnedAt: createdAt }));

  const planRaw = privData.premiumPlan;
  const premiumPlan =
    planRaw === 'trial' || planRaw === 'monthly' || planRaw === 'yearly' ? planRaw : null;

  const loc = extractLocationFields(pubData);

  return {
    id: uid,
    name: String(pubData.name || fbUser.displayName || 'ASH Member'),
    email: String(privData.email || fbUser.email || ''),
    age: Number(pubData.age) || 18,
    gender: (pubData.gender as Gender) || 'other',
    bio: String(pubData.bio || ''),
    photoURL: String(pubData.photoURL || DEFAULT_AVATAR),
    photos: Array.isArray(pubData.photos) ? (pubData.photos as string[]) : [DEFAULT_AVATAR],
    interests: Array.isArray(pubData.interests) ? (pubData.interests as string[]) : [],
    occupation: String(pubData.occupation || ''),
    country: loc.country,
    state: loc.state,
    city: loc.city,
    locationName: loc.locationName,
    isVerified: Boolean(pubData.isVerified),
    isOnline: Boolean(pubData.isOnline),
    createdAt,
    lastActive: toIso(pubData.lastActive),
    badges,
    isPremium: Boolean(privData.isPremium),
    premiumPlan,
    swipesUsedToday: isNewDay ? 0 : Number(privData.swipesUsedToday) || 0,
    superLikesUsedToday: isNewDay ? 0 : Number(privData.superLikesUsedToday) || 0,
    preferences: storedToPrefs(privData.preferences as StoredPreferencesMap),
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
    sortBy?: string;
  }
): Promise<UserProfile[]> {
  if (!currentUser) {
    // Sample profiles are removed; real user profiles require sign-in to protect privacy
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
      if (swipedIds.has(p.id) || blockedIds.has(p.id)) return false;
      if (p.age < Math.max(18, minAge) || p.age > maxAge) return false;
      if (genderPref === 'women' && p.gender !== 'woman') return false;
      if (genderPref === 'men' && p.gender !== 'man') return false;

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
  return [...list].sort(
    (a, b) => new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime()
  );
}

export async function getTopPicks(currentUser: AuthUser): Promise<UserProfile[]> {
  const candidates = await getDiscoverableProfiles(currentUser, {
    minAge: 18,
    maxAge: 100,
    maxDistance: 20000,
    country: '',
    state: '',
    city: '',
    gender: currentUser.preferences.genderPreference,
  });
  return [...candidates]
    .sort((a, b) => Number(b.isVerified) - Number(a.isVerified))
    .slice(0, 6);
}

export async function recordSwipe(
  currentUser: AuthUser,
  targetProfile: UserProfile,
  action: SwipeAction
): Promise<SwipeResponse> {
  const uid = currentUser.id;
  const targetId = targetProfile.id;
  if (uid === targetId) {
    throw new Error('Cannot swipe on your own profile');
  }

  const dailySwipeLimit = currentUser.isPremium ? Infinity : 50;
  const dailySuperLimit = currentUser.isPremium ? 5 : 1;

  if (action !== 'superlike' && currentUser.swipesUsedToday >= dailySwipeLimit) {
    throw new Error('Daily swipe limit reached. Upgrade to Premium for unlimited swipes!');
  }
  if (action === 'superlike' && currentUser.superLikesUsedToday >= dailySuperLimit) {
    throw new Error('Daily super like limit reached');
  }

  const nextSwipes = currentUser.swipesUsedToday + 1;
  const nextSupers =
    action === 'superlike' ? currentUser.superLikesUsedToday + 1 : currentUser.superLikesUsedToday;

  if (await isBlockedBetween(uid, targetId)) {
    throw new Error('Cannot interact with a blocked user');
  }

  const incomingLikeRef = doc(db, 'likes', `${targetId}_${uid}`);
  const outgoingLikeRef = doc(db, 'likes', `${uid}_${targetId}`);
  const { matchId, uidA, uidB } = getCanonicalMatchId(uid, targetId);
  const matchRef = doc(db, 'matches', matchId);

  let incomingSnap;
  let existingMatchSnap;
  try {
    [incomingSnap, existingMatchSnap] = await Promise.all([
      getDoc(incomingLikeRef),
      getDoc(matchRef),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `likes/${targetId}_${uid}`);
  }

  const isMutual =
    (action === 'like' || action === 'superlike') &&
    !existingMatchSnap.exists() &&
    incomingSnap.exists() &&
    incomingSnap.data()?.status === 'pending';

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', uid, 'swipes', targetId), {
    ownerId: uid,
    targetId,
    action,
    createdAt: serverTimestamp(),
  });

  batch.update(doc(db, 'users', uid), {
    swipesUsedToday: nextSwipes,
    superLikesUsedToday: nextSupers,
    lastSwipeDate: todayKey(),
    updatedAt: serverTimestamp(),
  });

  let createdMatch: MatchConversation | undefined;

  if (isMutual) {
    batch.update(incomingLikeRef, {
      status: 'matched',
      updatedAt: serverTimestamp(),
    });
    batch.set(outgoingLikeRef, {
      id: `${uid}_${targetId}`,
      fromUid: uid,
      toUid: targetId,
      type: action,
      status: 'matched',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(matchRef, {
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
    const likeId = `${uid}_${targetId}`;
    batch.set(outgoingLikeRef, {
      id: likeId,
      fromUid: uid,
      toUid: targetId,
      type: action,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/swipes/${targetId}`);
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

    // Remove pending outgoing like if it has not been acted on yet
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
    if (!liker) continue;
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
  try {
    const batch = writeBatch(db);
    batch.update(likeRef, { status: 'matched', updatedAt: serverTimestamp() });
    batch.set(doc(db, 'users', uid, 'swipes', otherUser.id), {
      ownerId: uid,
      targetId: otherUser.id,
      action: 'like',
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'likes', `${uid}_${otherUser.id}`), {
      id: `${uid}_${otherUser.id}`,
      fromUid: uid,
      toUid: otherUser.id,
      type: 'like',
      status: 'matched',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'matches', matchId), {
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
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `matches/${matchId}`);
  }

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
  onMessages: (messages: ChatMessage[]) => void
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
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function markMatchRead(matchId: string, uid: string): Promise<void> {
  try {
    const matchRef = doc(db, 'matches', matchId);
    const snap = await getDoc(matchRef);
    if (!snap.exists()) return;
    const data = snap.data();
    const isA = data.uidA === uid;
    const currentUnread = isA ? Number(data.unreadA) : Number(data.unreadB);
    if (currentUnread > 0) {
      await updateDoc(matchRef, {
        ...(isA ? { unreadA: 0 } : { unreadB: 0 }),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `matches/${matchId}`);
  }
}

export async function sendChatMessage(
  matchId: string,
  uid: string,
  otherUid: string,
  payload: { content: string; type?: 'text' | 'image'; imageUrl?: string; scheduledFor?: string }
): Promise<void> {
  const { uidA, uidB } = getCanonicalMatchId(uid, otherUid);
  const messageId = makeRandomId('msg');
  const cleanContent = clampStr(payload.content, 2000);
  const cleanImageUrl = clampStr(payload.imageUrl || '', 500);
  const cleanScheduled = clampStr(payload.scheduledFor || '', 80);
  const msgType = payload.type === 'image' ? 'image' : 'text';

  if (!cleanContent && !cleanImageUrl) {
    throw new Error('Message content is required');
  }

  try {
    const matchRef = doc(db, 'matches', matchId);
    const matchSnap = await getDoc(matchRef);
    if (!matchSnap.exists()) throw new Error('Match not found');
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

    await batch.commit();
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

export async function updateProfileDetails(
  currentUser: AuthUser,
  updates: {
    name?: string;
    age?: number;
    occupation?: string;
    country?: string;
    state?: string;
    city?: string;
    locationName?: string;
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

  const nextPhotoURL = clampStr(updates.photoURL ?? currentUser.photoURL, 500) || DEFAULT_AVATAR;
  const basePhotos = Array.isArray(updates.photos) ? updates.photos : currentUser.photos;
  const mergedPhotos = basePhotos.includes(nextPhotoURL)
    ? basePhotos
    : [nextPhotoURL, ...basePhotos];
  const cleanPhotos = mergedPhotos
    .map((p) => clampStr(p, 500))
    .filter(Boolean)
    .slice(0, 6);

  const cleanInterests = (Array.isArray(updates.interests) ? updates.interests : currentUser.interests)
    .map((i) => clampStr(i, 40))
    .filter(Boolean)
    .slice(0, 15);

  const payload = {
    name: cleanName,
    age: ageNum,
    occupation: clampStr(updates.occupation ?? currentUser.occupation ?? '', 80),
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
    // Notice: isVerified is intentionally NEVER sent or modifiable from client
    await updateDoc(doc(db, 'publicProfiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${uid}`);
  }

  return {
    ...currentUser,
    name: payload.name,
    age: payload.age,
    occupation: payload.occupation,
    country: payload.country,
    state: payload.state,
    city: payload.city,
    locationName: payload.locationName,
    bio: payload.bio,
    photoURL: payload.photoURL,
    photos: payload.photos,
    interests: payload.interests,
    lastActive: new Date().toISOString(),
  };
}

export async function updateUserPreferences(
  currentUser: AuthUser,
  preferences: UserPreferences
): Promise<UserPreferences> {
  const uid = currentUser.id;
  const stored = prefsToStored(preferences);
  const normalized = storedToPrefs(stored);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      preferences: stored,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'publicProfiles', uid), {
      showMe: stored.showMe,
      isOnline: stored.showOnlineStatus,
      lastActive: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return normalized;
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

export async function reportAndMaybeBlockUser(
  uid: string,
  targetUid: string,
  reason: string,
  blockUser: boolean
): Promise<void> {
  const reportId = makeRandomId('rep');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'reports', reportId), {
      id: reportId,
      reporterUid: uid,
      targetUid,
      reason: clampStr(reason || 'Inappropriate behavior', 200),
      createdAt: serverTimestamp(),
    });
    if (blockUser) {
      const blockId = `${uid}_${targetUid}`;
      batch.set(doc(db, 'blocks', blockId), {
        id: blockId,
        blockerUid: uid,
        blockedUid: targetUid,
        createdAt: serverTimestamp(),
      });
      const { matchId } = getCanonicalMatchId(uid, targetUid);
      const matchRef = doc(db, 'matches', matchId);
      const matchSnap = await getDoc(matchRef);
      if (matchSnap.exists()) {
        batch.delete(matchRef);
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `reports/${reportId}`);
  }
}

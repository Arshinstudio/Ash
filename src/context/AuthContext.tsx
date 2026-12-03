import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  bootstrapUserProfile,
  deleteUserAccountAndData,
  loadAuthUser,
} from '../services/firestoreDating';
import { isAdultDob } from '../utils/validation';
import type {
  AuthUser,
  Gender,
  RelationshipIntention,
  SupportedLanguage,
} from '../types/dating';

export interface OnboardingDraft {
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

interface AuthContextValue {
  user: AuthUser | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  needsVerification: boolean;
  needsOnboarding: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<'signed_in' | 'needs_onboarding'>;
  registerWithEmail: (data: {
    email: string;
    password: string;
    name: string;
    dateOfBirth: string;
    gender: Gender;
    country: string;
    state: string;
    city: string;
    interests?: string[];
    relationshipIntention?: RelationshipIntention;
    preferredLanguage?: SupportedLanguage;
  }) => Promise<'signed_in' | 'needs_verification'>;
  completeOnboarding: (data: OnboardingDraft) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  checkEmailVerified: () => Promise<'verified_signed_in' | 'needs_onboarding' | 'still_unverified'>;
  sendPasswordReset: (email: string) => Promise<void>;
  deleteAccount: (password?: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function draftKey(uid: string): string {
  return `ash_onboarding_${uid}`;
}

function saveDraft(uid: string, draft: OnboardingDraft): void {
  try {
    sessionStorage.setItem(draftKey(uid), JSON.stringify(draft));
  } catch {
    // ignore storage limits
  }
}

function readDraft(uid: string): OnboardingDraft | null {
  try {
    const raw = sessionStorage.getItem(draftKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OnboardingDraft;
    if (
      !parsed?.name ||
      !parsed?.dateOfBirth ||
      !isAdultDob(parsed.dateOfBirth) ||
      !parsed?.gender ||
      !parsed?.country ||
      !parsed?.state ||
      !parsed?.city
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function clearDraft(uid: string): void {
  try {
    sessionStorage.removeItem(draftKey(uid));
  } catch {
    // ignore
  }
}

function formatAuthError(err: unknown): Error {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: string }).code) : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error('Invalid email or password.');
    case 'auth/email-already-in-use':
      return new Error('An account with this email already exists.');
    case 'auth/weak-password':
      return new Error('Password must be at least 6 characters.');
    case 'auth/invalid-email':
      return new Error('Please enter a valid email address.');
    case 'auth/too-many-requests':
      return new Error('Too many attempts. Please wait a moment and try again.');
    case 'auth/popup-closed-by-user':
      return new Error('Google sign-in popup was closed before completing.');
    case 'auth/requires-recent-login':
      return new Error('For security, please confirm your credentials before deleting your account.');
    case 'auth/operation-not-allowed':
      return new Error(
        'Email/Password sign-in is not enabled yet in Firebase Console (Authentication → Sign-in method). You can enable it there or use Google Sign-In.'
      );
    default:
      return err instanceof Error ? err : new Error('Authentication failed.');
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const syncFirebaseUser = useCallback(async (fbUser: FirebaseUser | null) => {
    setFirebaseUser(fbUser);
    if (!fbUser) {
      setUser(null);
      setNeedsVerification(false);
      setNeedsOnboarding(false);
      setLoading(false);
      return;
    }

    if (!fbUser.emailVerified) {
      setUser(null);
      setNeedsVerification(true);
      setNeedsOnboarding(false);
      setLoading(false);
      return;
    }

    setNeedsVerification(false);
    try {
      await fbUser.getIdToken(true);
      let loaded = await loadAuthUser(fbUser);
      if (!loaded) {
        const draft = readDraft(fbUser.uid);
        if (draft) {
          loaded = await bootstrapUserProfile(fbUser, draft);
          clearDraft(fbUser.uid);
        }
      }
      if (loaded) {
        setUser(loaded);
        setNeedsOnboarding(false);
      } else {
        setUser(null);
        setNeedsOnboarding(true);
      }
    } catch (err) {
      console.error('Failed to sync user session:', err);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      void syncFirebaseUser(fbUser);
    });
    return () => unsub();
  }, [syncFirebaseUser]);

  const refreshUser = useCallback(async () => {
    const current = auth.currentUser;
    if (current) {
      await reload(current);
    }
    await syncFirebaseUser(auth.currentUser);
  }, [syncFirebaseUser]);

  const loginWithEmail = async (email: string, password: string): Promise<void> => {
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await syncFirebaseUser(cred.user);
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const loginWithGoogle = async (): Promise<'signed_in' | 'needs_onboarding'> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await cred.user.getIdToken(true);
      const existing = await loadAuthUser(cred.user);
      setFirebaseUser(cred.user);
      setNeedsVerification(false);
      if (existing) {
        setUser(existing);
        setNeedsOnboarding(false);
        return 'signed_in';
      }
      setUser(null);
      setNeedsOnboarding(true);
      return 'needs_onboarding';
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const registerWithEmail = async (data: {
    email: string;
    password: string;
    name: string;
    dateOfBirth: string;
    gender: Gender;
    country: string;
    state: string;
    city: string;
    interests?: string[];
    relationshipIntention?: RelationshipIntention;
    preferredLanguage?: SupportedLanguage;
  }): Promise<'signed_in' | 'needs_verification'> => {
    const cleanName = data.name.trim();
    const cleanCountry = data.country.trim();
    const cleanState = data.state.trim();
    const cleanCity = data.city.trim();

    if (!cleanName) {
      throw new Error('Full name is required.');
    }
    if (!isAdultDob(data.dateOfBirth)) {
      throw new Error('You must be at least 18 years old to register.');
    }
    if (!cleanCountry || !cleanState || !cleanCity) {
      throw new Error('Please select your country, state, and city.');
    }
    if (data.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    try {
      const cred = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
      await updateProfile(cred.user, { displayName: cleanName });
      saveDraft(cred.user.uid, {
        name: cleanName,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        country: cleanCountry,
        state: cleanState,
        city: cleanCity,
        interests: data.interests,
        relationshipIntention: data.relationshipIntention,
        preferredLanguage: data.preferredLanguage,
      });
      await sendEmailVerification(cred.user);
      setFirebaseUser(cred.user);
      setUser(null);
      setNeedsVerification(true);
      setNeedsOnboarding(false);
      return 'needs_verification';
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const completeOnboarding = async (data: OnboardingDraft): Promise<void> => {
    const current = auth.currentUser;
    if (!current) throw new Error('No authenticated session found.');
    if (!current.emailVerified) throw new Error('Please verify your email address first.');
    if (!isAdultDob(data.dateOfBirth)) {
      throw new Error('You must be at least 18 years old to join ASH.');
    }
    const cleanCountry = data.country.trim();
    const cleanState = data.state.trim();
    const cleanCity = data.city.trim();
    if (!cleanCountry || !cleanState || !cleanCity) {
      throw new Error('Please select your country, state, and city.');
    }
    await current.getIdToken(true);
    const created = await bootstrapUserProfile(current, {
      name: data.name.trim(),
      dateOfBirth: data.dateOfBirth,
      gender: data.gender,
      country: cleanCountry,
      state: cleanState,
      city: cleanCity,
      interests: data.interests,
      relationshipIntention: data.relationshipIntention,
      preferredLanguage: data.preferredLanguage,
    });
    clearDraft(current.uid);
    setUser(created);
    setNeedsOnboarding(false);
    setNeedsVerification(false);
  };

  const resendVerificationEmail = async (): Promise<void> => {
    const current = auth.currentUser;
    if (!current) throw new Error('No active sign-up session.');
    try {
      await sendEmailVerification(current);
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const checkEmailVerified = async (): Promise<
    'verified_signed_in' | 'needs_onboarding' | 'still_unverified'
  > => {
    const current = auth.currentUser;
    if (!current) return 'still_unverified';
    await reload(current);
    if (!current.emailVerified) {
      return 'still_unverified';
    }
    await current.getIdToken(true);
    setNeedsVerification(false);
    let loaded = await loadAuthUser(current);
    if (!loaded) {
      const draft = readDraft(current.uid);
      if (draft) {
        loaded = await bootstrapUserProfile(current, draft);
        clearDraft(current.uid);
      }
    }
    if (loaded) {
      setUser(loaded);
      setNeedsOnboarding(false);
      return 'verified_signed_in';
    }
    setUser(null);
    setNeedsOnboarding(true);
    return 'needs_onboarding';
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    const clean = email.trim();
    if (!clean) {
      throw new Error('Please enter your email address first.');
    }
    try {
      await sendPasswordResetEmail(auth, clean);
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const deleteAccount = async (password?: string): Promise<void> => {
    const current = auth.currentUser;
    if (!current) throw new Error('No authenticated user session.');
    try {
      const usesPassword = current.providerData.some((p) => p.providerId === 'password');
      if (usesPassword) {
        if (!password || !current.email) {
          throw new Error('Please enter your current password to confirm account deletion.');
        }
        const credential = EmailAuthProvider.credential(current.email, password);
        await reauthenticateWithCredential(current, credential);
      } else {
        await reauthenticateWithPopup(current, googleProvider);
      }
      await deleteUserAccountAndData(current);
      setFirebaseUser(null);
      setUser(null);
      setNeedsVerification(false);
      setNeedsOnboarding(false);
    } catch (err) {
      throw formatAuthError(err);
    }
  };

  const logout = async (): Promise<void> => {
    const current = auth.currentUser;
    if (current && current.emailVerified && user) {
      await updateDoc(doc(db, 'publicProfiles', current.uid), {
        isOnline: false,
        lastActive: serverTimestamp(),
      }).catch(() => {});
    }
    await signOut(auth);
    setFirebaseUser(null);
    setUser(null);
    setNeedsVerification(false);
    setNeedsOnboarding(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
        needsVerification,
        needsOnboarding,
        loginWithEmail,
        loginWithGoogle,
        registerWithEmail,
        completeOnboarding,
        resendVerificationEmail,
        checkEmailVerified,
        sendPasswordReset,
        deleteAccount,
        logout,
        setUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};

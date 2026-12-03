import {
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
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../lib/firebase';
import type {
  AppNotification,
  AuditLogEntry,
  AuthUser,
  ErrorLogEntry,
  MembershipTier,
  PaymentRecord,
  ReportCategory,
  SafetyReport,
  SubscriptionRecord,
  SuspensionRecord,
  UserProfile,
  VerificationRequest,
} from '../types/dating';
import { clampStr, getCanonicalMatchId, makeRandomId, mapPublicProfile, toIso } from './firestoreDating';

export async function checkServerRateLimit(
  action: 'photo_upload' | 'swipe' | 'chat_message' | 'report' | 'verification_submit' | 'account_export'
): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser) return;
  try {
    const token = await fbUser.getIdToken();
    const res = await fetch('/api/security/rate-check', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action }),
    });
    if (res.status === 429) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error || 'Rate limit exceeded. Please wait before trying again.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Rate limit')) {
      throw err;
    }
    // Non-blocking if rate-check endpoint is temporarily unreachable
  }
}

export async function createNotification(input: {
  recipientUid: string;
  senderUid?: string;
  type: AppNotification['type'];
  title: string;
  body: string;
  linkTab?: string;
}): Promise<void> {
  const notifId = makeRandomId('notif');
  try {
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      recipientUid: input.recipientUid,
      senderUid: clampStr(input.senderUid || '', 128),
      type: input.type,
      title: clampStr(input.title, 120) || 'ASH Update',
      body: clampStr(input.body, 400),
      read: false,
      linkTab: clampStr(input.linkTab || 'discover', 40),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-critical notification failures should not break core user actions
  }
}

export function subscribeNotifications(
  uid: string,
  onChange: (items: AppNotification[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'notifications'),
    where('recipientUid', '==', uid),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: AppNotification[] = snap.docs.slice(0, 50).map((d) => {
        const data = d.data();
        return {
          id: d.id,
          recipientUid: String(data.recipientUid || uid),
          senderUid: String(data.senderUid || ''),
          type: (data.type as AppNotification['type']) || 'system',
          title: String(data.title || ''),
          body: String(data.body || ''),
          read: Boolean(data.read),
          linkTab: String(data.linkTab || 'discover'),
          createdAt: toIso(data.createdAt),
        };
      });
      onChange(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    }
  );
}

export async function markNotificationRead(notifId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', notifId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
  }
}

export async function markAllNotificationsRead(notifications: AppNotification[]): Promise<void> {
  const unread = notifications.filter((n) => !n.read);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  for (const n of unread) {
    batch.update(doc(db, 'notifications', n.id), { read: true });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'notifications');
  }
}

export async function loadMyVerificationRequest(
  uid: string
): Promise<VerificationRequest | null> {
  try {
    const snap = await getDoc(doc(db, 'verificationRequests', uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uid: String(d.uid || uid),
      applicantName: String(d.applicantName || ''),
      declaredAge: Number(d.declaredAge) || 18,
      declaredDob: String(d.declaredDob || ''),
      selfieDataUrl: String(d.selfieDataUrl || ''),
      note: String(d.note || ''),
      status: (d.status as VerificationRequest['status']) || 'pending',
      reviewedBy: String(d.reviewedBy || ''),
      reviewNotes: String(d.reviewNotes || ''),
      createdAt: toIso(d.createdAt),
      updatedAt: toIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `verificationRequests/${uid}`);
  }
}

export async function submitVerificationRequest(
  user: AuthUser,
  selfieDataUrl: string,
  note: string
): Promise<VerificationRequest> {
  await checkServerRateLimit('verification_submit');

  const ref = doc(db, 'verificationRequests', user.id);
  const existing = await getDoc(ref);

  const payload = {
    uid: user.id,
    applicantName: clampStr(user.name, 80),
    declaredAge: Math.max(18, Math.min(100, user.age)),
    declaredDob: clampStr(user.dateOfBirth || '', 12),
    selfieDataUrl: clampStr(selfieDataUrl, 360000),
    note: clampStr(note, 300),
    status: 'pending' as const,
    reviewedBy: '',
    reviewNotes: '',
    createdAt: existing.exists()
      ? (existing.data().createdAt as Timestamp)
      : serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
    await createNotification({
      recipientUid: user.id,
      type: 'security',
      title: 'Verification Submitted',
      body: 'Your photo and age verification request has been queued for moderator review.',
      linkTab: 'profile',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `verificationRequests/${user.id}`);
  }

  return {
    uid: user.id,
    applicantName: payload.applicantName,
    declaredAge: payload.declaredAge,
    declaredDob: payload.declaredDob,
    selfieDataUrl: payload.selfieDataUrl,
    note: payload.note,
    status: 'pending',
    reviewedBy: '',
    reviewNotes: '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function reportAndMaybeBlockUser(
  uid: string,
  targetUid: string,
  category: ReportCategory,
  reason: string,
  details: string,
  blockUser: boolean
): Promise<void> {
  await checkServerRateLimit('report');

  const reportId = makeRandomId('rep');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'reports', reportId), {
      id: reportId,
      reporterUid: uid,
      targetUid,
      category,
      reason: clampStr(reason || 'Inappropriate behavior', 200),
      details: clampStr(details || '', 500),
      status: 'open',
      reviewedBy: '',
      resolutionNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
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

export async function unblockUser(uid: string, targetUid: string): Promise<void> {
  const blockId = `${uid}_${targetUid}`;
  try {
    await deleteDoc(doc(db, 'blocks', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blocks/${blockId}`);
  }
}

export async function loadBlockedProfiles(uid: string): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'blocks'), where('blockerUid', '==', uid)));
    const blockedUids = snap.docs
      .map((d) => String(d.data().blockedUid || ''))
      .filter(Boolean);
    return blockedUids.map((id) => ({
      id,
      name: `Blocked Member (${id.slice(0, 6)})`,
      age: 18,
      gender: 'other',
      bio: '',
      photoURL: '',
      photos: [],
      interests: [],
      isVerified: false,
      createdAt: '',
      lastActive: '',
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blocks');
  }
}

// ============================================================
// ADMINISTRATOR DASHBOARD FUNCTIONS
// Protected by isPrimaryAdmin() / isAdmin() in firestore.rules
// ============================================================

export interface AdminDashboardBundle {
  profiles: UserProfile[];
  reports: SafetyReport[];
  verifications: VerificationRequest[];
  suspensions: SuspensionRecord[];
  auditLogs: AuditLogEntry[];
  errorLogs: ErrorLogEntry[];
  subscriptions: SubscriptionRecord[];
  paymentRecords: PaymentRecord[];
}

export async function loadAdminDashboardBundle(): Promise<AdminDashboardBundle> {
  const safeGetDocs = async (path: string) => {
    try {
      return await getDocs(collection(db, path));
    } catch {
      return null;
    }
  };

  const [
    profilesSnap,
    reportsSnap,
    verifSnap,
    suspSnap,
    auditSnap,
    errSnap,
    subSnap,
    paySnap,
  ] = await Promise.all([
    safeGetDocs('publicProfiles'),
    safeGetDocs('reports'),
    safeGetDocs('verificationRequests'),
    safeGetDocs('suspensions'),
    safeGetDocs('auditLogs'),
    safeGetDocs('errorLogs'),
    safeGetDocs('subscriptions'),
    safeGetDocs('paymentRecords'),
  ]);

  const profiles = (profilesSnap?.docs || []).map((d) => mapPublicProfile(d.data()));
  const reports: SafetyReport[] = (reportsSnap?.docs || [])
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        reporterUid: String(data.reporterUid || ''),
        targetUid: String(data.targetUid || ''),
        category: (data.category as ReportCategory) || 'other',
        reason: String(data.reason || ''),
        details: String(data.details || ''),
        status: (data.status as SafetyReport['status']) || 'open',
        reviewedBy: String(data.reviewedBy || ''),
        resolutionNotes: String(data.resolutionNotes || ''),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const verifications: VerificationRequest[] = (verifSnap?.docs || [])
    .map((d) => {
      const data = d.data();
      return {
        uid: String(data.uid || d.id),
        applicantName: String(data.applicantName || ''),
        declaredAge: Number(data.declaredAge) || 18,
        declaredDob: String(data.declaredDob || ''),
        selfieDataUrl: String(data.selfieDataUrl || ''),
        note: String(data.note || ''),
        status: (data.status as VerificationRequest['status']) || 'pending',
        reviewedBy: String(data.reviewedBy || ''),
        reviewNotes: String(data.reviewNotes || ''),
        createdAt: toIso(data.createdAt),
        updatedAt: toIso(data.updatedAt),
      };
    })
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const suspensions: SuspensionRecord[] = (suspSnap?.docs || []).map((d) => {
    const data = d.data();
    return {
      uid: String(data.uid || d.id),
      active: Boolean(data.active),
      type: data.type === 'banned' ? 'banned' : 'suspended',
      reason: String(data.reason || ''),
      moderatorUid: String(data.moderatorUid || ''),
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
    };
  });

  const auditLogs: AuditLogEntry[] = (auditSnap?.docs || [])
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        actorUid: String(data.actorUid || ''),
        action: String(data.action || ''),
        targetUid: String(data.targetUid || ''),
        details: String(data.details || ''),
        createdAt: toIso(data.createdAt),
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const errorLogs: ErrorLogEntry[] = (errSnap?.docs || [])
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        uid: String(data.uid || ''),
        context: String(data.context || ''),
        message: String(data.message || ''),
        createdAt: toIso(data.createdAt),
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const subscriptions: SubscriptionRecord[] = (subSnap?.docs || []).map((d) => {
    const data = d.data();
    return {
      id: d.id,
      uid: String(data.uid || ''),
      tier: (data.tier as MembershipTier) || 'free',
      plan: (data.plan as SubscriptionRecord['plan']) || 'none',
      status: (data.status as SubscriptionRecord['status']) || 'active',
      provider: (data.provider as SubscriptionRecord['provider']) || 'none',
      paymentRecordId: String(data.paymentRecordId || ''),
      updatedBy: String(data.updatedBy || ''),
      createdAt: toIso(data.createdAt),
      updatedAt: toIso(data.updatedAt),
    };
  });

  const paymentRecords: PaymentRecord[] = (paySnap?.docs || []).map((d) => {
    const data = d.data();
    return {
      id: d.id,
      uid: String(data.uid || ''),
      amountInr: Number(data.amountInr) || 0,
      currency: 'INR',
      tier: (data.tier as MembershipTier) || 'free',
      plan: (data.plan as PaymentRecord['plan']) || 'none',
      provider: (data.provider as PaymentRecord['provider']) || 'manual_admin',
      referenceId: String(data.referenceId || ''),
      status: (data.status as PaymentRecord['status']) || 'authorized',
      recordedBy: String(data.recordedBy || ''),
      createdAt: toIso(data.createdAt),
    };
  });

  return {
    profiles,
    reports,
    verifications,
    suspensions,
    auditLogs,
    errorLogs,
    subscriptions,
    paymentRecords,
  };
}

export async function adminReviewVerification(
  adminUid: string,
  targetUid: string,
  decision: 'approved' | 'rejected',
  reviewNotes: string
): Promise<void> {
  const logId = makeRandomId('audit');
  const notifId = makeRandomId('notif');
  const cleanNotes = clampStr(reviewNotes, 300);

  const userSnap = await getDoc(doc(db, 'users', targetUid));
  const currentBadges: string[] = userSnap.exists() && Array.isArray(userSnap.data().badgeIds)
    ? [...(userSnap.data().badgeIds as string[])]
    : ['badge_early'];
  const nextBadges =
    decision === 'approved' && !currentBadges.includes('badge_verified')
      ? [...currentBadges, 'badge_verified']
      : currentBadges;

  const batch = writeBatch(db);
  batch.update(doc(db, 'verificationRequests', targetUid), {
    status: decision,
    reviewedBy: adminUid,
    reviewNotes: cleanNotes,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'publicProfiles', targetUid), {
    isVerified: decision === 'approved',
    ageVerificationStatus: decision === 'approved' ? 'verified' : 'self_declared',
    lastActive: serverTimestamp(),
  });
  if (userSnap.exists()) {
    batch.update(doc(db, 'users', targetUid), {
      badgeIds: nextBadges,
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorUid: adminUid,
    action: `verification_${decision}`,
    targetUid,
    details: cleanNotes || `Verification ${decision}`,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'notifications', notifId), {
    id: notifId,
    recipientUid: targetUid,
    senderUid: adminUid,
    type: 'verification',
    title: decision === 'approved' ? 'Profile Verified!' : 'Verification Not Approved',
    body:
      decision === 'approved'
        ? 'Your selfie and age verification passed moderator review.'
        : cleanNotes || 'Please submit a clearer selfie matching your profile.',
    read: false,
    linkTab: 'profile',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `verificationRequests/${targetUid}`);
  }
}

export async function adminModerateReport(
  adminUid: string,
  reportId: string,
  targetUid: string,
  status: 'reviewed' | 'actioned' | 'dismissed',
  resolutionNotes: string
): Promise<void> {
  const logId = makeRandomId('audit');
  const batch = writeBatch(db);
  batch.update(doc(db, 'reports', reportId), {
    status,
    reviewedBy: adminUid,
    resolutionNotes: clampStr(resolutionNotes, 300),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorUid: adminUid,
    action: `report_${status}`,
    targetUid,
    details: clampStr(resolutionNotes || `Marked report ${reportId} as ${status}`, 500),
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function adminSetSuspension(
  adminUid: string,
  targetUid: string,
  active: boolean,
  type: 'suspended' | 'banned',
  reason: string
): Promise<void> {
  const logId = makeRandomId('audit');
  const notifId = makeRandomId('notif');
  const cleanReason = clampStr(reason || 'Policy violation', 300);

  const suspRef = doc(db, 'suspensions', targetUid);
  const existingSusp = await getDoc(suspRef);

  const batch = writeBatch(db);
  batch.set(suspRef, {
    uid: targetUid,
    active,
    type,
    reason: cleanReason,
    moderatorUid: adminUid,
    createdAt: existingSusp.exists()
      ? (existingSusp.data().createdAt as Timestamp)
      : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'publicProfiles', targetUid), {
    isSuspended: active,
    showMe: !active,
    lastActive: serverTimestamp(),
  });
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorUid: adminUid,
    action: active ? `account_${type}` : 'account_reinstated',
    targetUid,
    details: cleanReason,
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'notifications', notifId), {
    id: notifId,
    recipientUid: targetUid,
    senderUid: adminUid,
    type: 'security',
    title: active ? `Account ${type === 'banned' ? 'Banned' : 'Suspended'}` : 'Account Reinstated',
    body: active ? cleanReason : 'Your account restrictions have been lifted by a moderator.',
    read: false,
    linkTab: 'safety',
    createdAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `suspensions/${targetUid}`);
  }
}

export async function adminModerateProfileContent(
  adminUid: string,
  targetUid: string,
  updates: { bio?: string; occupation?: string },
  reason: string
): Promise<void> {
  const logId = makeRandomId('audit');
  const batch = writeBatch(db);
  const payload: Record<string, unknown> = { lastActive: serverTimestamp() };
  if (updates.bio !== undefined) payload.bio = clampStr(updates.bio, 500);
  if (updates.occupation !== undefined) payload.occupation = clampStr(updates.occupation, 80);

  batch.update(doc(db, 'publicProfiles', targetUid), payload);
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorUid: adminUid,
    action: 'profile_content_moderated',
    targetUid,
    details: clampStr(reason || 'Removed violating profile text', 500),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `publicProfiles/${targetUid}`);
  }
}

export async function adminGrantMembership(
  adminUid: string,
  targetUid: string,
  tier: MembershipTier,
  plan: 'none' | 'trial' | 'monthly' | 'yearly',
  amountInr: number,
  referenceId: string
): Promise<void> {
  const payId = makeRandomId('pay');
  const subId = `sub_${targetUid}`;
  const logId = makeRandomId('audit');
  const notifId = makeRandomId('notif');
  const isPaid = tier !== 'free';

  const existingSub = await getDoc(doc(db, 'subscriptions', subId));
  const batch = writeBatch(db);

  batch.set(doc(db, 'paymentRecords', payId), {
    id: payId,
    uid: targetUid,
    amountInr: Math.max(0, Number(amountInr) || 0),
    currency: 'INR',
    tier,
    plan,
    provider: 'manual_admin',
    referenceId: clampStr(referenceId || payId, 128),
    status: 'authorized',
    recordedBy: adminUid,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'subscriptions', subId), {
    id: subId,
    uid: targetUid,
    tier,
    plan,
    status: isPaid ? 'active' : 'cancelled',
    provider: isPaid ? 'manual_admin' : 'none',
    paymentRecordId: payId,
    updatedBy: adminUid,
    createdAt: existingSub.exists()
      ? (existingSub.data().createdAt as Timestamp)
      : serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'users', targetUid), {
    membershipTier: tier,
    isPremium: isPaid,
    premiumPlan: plan,
    updatedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'publicProfiles', targetUid), {
    membershipTier: tier,
    lastActive: serverTimestamp(),
  });

  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    actorUid: adminUid,
    action: `membership_set_${tier}`,
    targetUid,
    details: `Authorized ${tier} (${plan}) via ref ${clampStr(referenceId || payId, 64)} (INR ${amountInr})`,
    createdAt: serverTimestamp(),
  });

  batch.set(doc(db, 'notifications', notifId), {
    id: notifId,
    recipientUid: targetUid,
    senderUid: adminUid,
    type: 'security',
    title: 'Membership Updated',
    body: `Your ASH membership tier is now ${tier.toUpperCase()}.`,
    read: false,
    linkTab: 'premium',
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subscriptions/${subId}`);
  }
}

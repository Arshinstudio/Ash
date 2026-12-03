# ASH Security Specification & Threat Model

## 1. Data Invariants
1. **Verified Auth & Suspension Gate**: All Firestore operations require `request.auth != null && request.auth.token.email_verified == true`. Active suspended/banned users (`/suspensions/{uid}.active == true`) cannot write profiles, swipes, likes, matches, messages, events, or reports, and are marked `showMe: false, isSuspended: true` in `publicProfiles`.
2. **Server-Side 18+ Enforcement & Discovery Sync**: `publicProfiles/{userId}` enforces `age is number && age >= 18 && age <= 100` on create/update, and `list` requires `showMe == true && age >= 18`. Exact `dateOfBirth` is stored strictly in owner-only `/users/{userId}` and kept immutable after creation.
3. **Immutable Self-Verification, Self-Admin & Self-Premium Prevention**:
   - Users cannot set `isVerified: true`, `ageVerificationStatus: 'verified'`, `isSuspended: true`, or `membershipTier != 'free'` on `publicProfiles`.
   - Users cannot change `membershipTier`, `isPremium`, `premiumPlan`, or `badgeIds` on `/users/{userId}`.
   - Users cannot write to `/admins`, `/suspensions`, `/subscriptions`, `/paymentRecords`, or `/auditLogs`.
4. **Strict Public/Private PII Split & Location Privacy**: Public cards live in `/publicProfiles/{userId}` with only coarse `country`, `state`, `city`, and `locationName`. Private PII (`email`, `dateOfBirth`, `preferences`, `emergencyContacts`) is isolated to `/users/{userId}`.
5. **Mutual Consent Matching**: Creating `/matches/{uidA_uidB}` atomically requires a pre-existing `'pending'` incoming like transitioning to `'matched'` plus a matching outgoing `'matched'` like in the same transaction/batch.
6. **Participant-Only Real-Time Messaging & Typing**: `/matches/{matchId}/messages` and `/matches/{matchId}/typing` enforce the Master Gate on `/matches/{matchId}` (`isActiveMatchParticipant`) and `!isBlockedEitherWay`.
7. **Bidirectional Blocking**: Top-level `/blocks/{blockerUid}_{blockedUid}` records block interactions in both directions across profiles, swipes, likes, matches, messaging, and notifications.
8. **Admin RBAC & Audit Trail**: Admin privileges are restricted to verified primary admin email (`arshhpreet2@gmail.com`) or verified users listed in `/admins/{uid}`. Every moderation, verification, suspension, and subscription adjustment writes to immutable `/auditLogs`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Underage Registration (`age: 17`)**: `create` on `/publicProfiles/u1` with `age: 17` -> rejected.
2. **Self-Verification Create/Update (`isVerified: true`)**: `create` or `update` on `/publicProfiles/u1` setting `isVerified: true` or `ageVerificationStatus: 'verified'` -> rejected.
3. **Self-Granted Premium / Plus (`membershipTier: 'premium'`, `isPremium: true`)**: `update` on `/users/u1` or `/publicProfiles/u1`, or `create` on `/subscriptions/sub1` as non-admin -> rejected.
4. **Self-Admin Privilege Escalation**: `create` on `/admins/attackerUid` by ordinary user -> rejected.
5. **Cross-User Private PII Read (`dateOfBirth`, `email`)**: `get` on `/users/victimUid` as `attackerUid` -> rejected.
6. **Cross-User Verification Selfie Read**: `get` or `list` on `/verificationRequests/victimUid` as non-admin `attackerUid` -> rejected.
7. **Suspended User Write Bypass**: `create` on `/matches/u1_u2/messages/m1` or `/likes/u1_u2` when `/suspensions/u1.active == true` -> rejected.
8. **Fake Match Fabrication Without Mutual Consent**: `create` on `/matches/attacker_victim` without pending incoming like -> rejected.
9. **Eavesdropping Other Users' Chat / Typing**: `list` on `/matches/u1_u2/messages` or `/matches/u1_u2/typing` as `u3` -> rejected.
10. **Self-Approval of Verification Request**: `update` on `/verificationRequests/u1` by `u1` setting `status: 'approved'` -> rejected.
11. **Blocked User Interaction**: `get` on `/publicProfiles/blocker`, `create` on `/likes/blocked_blocker`, or `create` on `/matches/.../messages` when blocked -> rejected.
12. **Audit Log Tampering / Report Reading by Non-Admin**: `list` on `/reports` or `update`/`delete` on `/auditLogs/log1` -> rejected.

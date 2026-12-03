# ASH Security Specification & Threat Model

## 1. Data Invariants
1. **No Anonymous / Unverified Account Writes**: All Firestore profile, preference, swipe, like, match, chat, event, and safety mutations require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Server-Side 18+ Enforcement**: `publicProfiles/{userId}` enforces `age is number && age >= 18 && age <= 100` on both `create` and `update`.
3. **Immutable Self-Verification Prevention**: `publicProfiles/{userId}` enforces `isVerified == false` on `create` and `incoming().isVerified == existing().isVerified` on `update`. Users cannot verify themselves.
4. **Strict Public/Private PII Split**: Public cards live in `/publicProfiles/{userId}` with zero email, phone, preferences, blocked IDs, or emergency contacts. Private account data lives in `/users/{userId}` and its subcollections, strictly restricted to `request.auth.uid == userId`.
5. **No Fake Matches / Zero Self-Likes**: Likes require `fromUid == request.auth.uid` and `fromUid != toUid`. Creating a match requires a real existing incoming like document `/likes/{otherUid}_{myUid}` and two existing `publicProfiles`.
6. **Participant-Only Messaging**: Match documents and `/matches/{matchId}/messages/{messageId}` are readable and writable strictly by the two participants (`uidA` or `uidB`) verified via the match Master Gate.
7. **Zero Unbounded Arrays & Strict Size Caps**: Every string, array, and ID path parameter is bounded by length and regex (`^[a-zA-Z0-9_\-]+$`), timestamps use `request.time`, and `createdAt` / ownership fields are immutable.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Underage Registration (`age: 17`)**: `create` on `/publicProfiles/u1` with `age: 17` -> rejected (`age >= 18`).
2. **Self-Verification Create (`isVerified: true`)**: `create` on `/publicProfiles/u1` with `isVerified: true` -> rejected.
3. **Shadow Verification Update**: `update` on `/publicProfiles/u1` changing `bio` plus `{ isVerified: true }` -> rejected (`affectedKeys().hasOnly(...)` + `isVerified == existing().isVerified`).
4. **Ghost Field Injection**: `create` on `/publicProfiles/u1` adding `{ admin: true }` -> rejected (`hasOnly(...)`).
5. **Cross-User Private PII Read**: `get` on `/users/victimUid` as `attackerUid` -> rejected (`isOwner`).
6. **Cross-User Emergency Contact Read/List**: `list` on `/users/victimUid/emergencyContacts` as `attackerUid` -> rejected.
7. **Unverified Email Write Spoof**: `create` on `/publicProfiles/u1` when `request.auth.token.email_verified == false` -> rejected.
8. **Fake Match Fabrication Without Mutual Like**: `create` on `/matches/attacker_victim` when `/likes/victim_attacker` does not exist -> rejected.
9. **Eavesdropping Other Users' Chat**: `get` or `list` on `/matches/u1_u2/messages` as `u3` -> rejected.
10. **Sender Impersonation in Chat**: `create` on `/matches/u1_u2/messages/m1` by `u1` with `senderId: "u2"` -> rejected.
11. **Terminal Like Re-Opening**: `update` on `/likes/u1_u2` where existing `status == 'passed'` attempting to set `status: 'matched'` -> rejected.
12. **Resource Exhaustion / ID Poisoning**: `create` on `/publicProfiles/<200-char-junk-id>` or `bio` > 500 chars -> rejected.

# ASH Security Specification & Threat Model

## 1. Data Invariants
1. **No Anonymous / Unverified Account Writes**: All Firestore profile, preference, swipe, block, like, match, chat, event, and safety operations require `request.auth != null` and `request.auth.token.email_verified == true`.
2. **Server-Side 18+ Enforcement & Discovery Sync**: `publicProfiles/{userId}` enforces `age is number && age >= 18 && age <= 100` on create/update, and `list` requires both `showMe == true` and `age >= 18` matching the client's constrained discovery query.
3. **Immutable Self-Verification & Self-Premium Prevention**: `publicProfiles/{userId}` enforces `isVerified == false` on create and `incoming().isVerified == existing().isVerified` on update. `users/{userId}` enforces `isPremium == false && premiumPlan == 'none'` on create and `incoming().isPremium == existing().isPremium && incoming().premiumPlan == existing().premiumPlan` on update so users cannot grant themselves premium access.
4. **Strict Public/Private PII Split & Location Privacy**: Public cards live in `/publicProfiles/{userId}` with only coarse `country`, `state`, `city`, and `locationName` — zero email, phone, preferences, emergency contacts, street addresses, pincodes, or GPS coordinates. Private account data lives in `/users/{userId}` and its subcollections, strictly restricted to `request.auth.uid == userId`.
5. **Mutual Consent Matching (Atomic Batch)**: Likes require `fromUid == request.auth.uid`, `fromUid != toUid`, and an active non-blocked target profile. Creating `/matches/{uidA_uidB}` atomically requires that the incoming like `/likes/{other_me}` was `'pending'` before the batch and transitions to `'matched'`, AND the caller's outgoing like `/likes/{me_other}` is written with `status == 'matched'` in the same batch (`get` + `getAfter` + `existsAfter`).
6. **Participant-Only Messaging**: `/matches/{matchId}/messages/{messageId}` enforces the Master Gate on `/matches/{matchId}` (`isMatchParticipant(matchId)` and `!isMatchNotBlocked`) for `get`, `list`, `create`, `update`, and `delete`, while preventing senders from resetting recipient unread counters.
7. **Bidirectional Blocking**: Top-level `/blocks/{blockerUid}_{blockedUid}` records allow rules to enforce `!isBlockedEitherWay(u1, u2)` in both directions across profile `get`, swipes, likes, matches, and real-time chat.
8. **Zero Unbounded Arrays & Strict Size Caps**: Every string, array, and ID path parameter is bounded by length and regex (`^[a-zA-Z0-9\-]+$` for UIDs, `^[a-zA-Z0-9_\-]+$` for generated/compound IDs), timestamps use `request.time`, and `createdAt` / ownership fields are immutable.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Underage Registration (`age: 17`)**: `create` on `/publicProfiles/u1` with `age: 17` -> rejected (`age >= 18`).
2. **Self-Verification Create/Update (`isVerified: true`)**: `create` or `update` on `/publicProfiles/u1` setting `isVerified: true` -> rejected.
3. **Self-Granted Premium Update (`isPremium: true`)**: `update` on `/users/u1` setting `isPremium: true` or `premiumPlan: 'monthly'` -> rejected.
4. **Ghost Field Injection**: `create` on `/publicProfiles/u1` adding `{ admin: true }` -> rejected (`hasOnly(...)`).
5. **Cross-User Private PII Read**: `get` on `/users/victimUid` as `attackerUid` -> rejected (`isOwner`).
6. **Cross-User Emergency Contact Read/List**: `list` on `/users/victimUid/emergencyContacts` as `attackerUid` -> rejected.
7. **Unverified Email Write Spoof**: `create` on `/publicProfiles/u1` when `request.auth.token.email_verified == false` -> rejected.
8. **Fake Match Fabrication Without Mutual Consent**: `create` on `/matches/attacker_victim` when `/likes/victim_attacker` does not exist with `status == 'pending'`, or without matching `/likes/attacker_victim` -> rejected.
9. **Eavesdropping Other Users' Chat**: `get` or `list` on `/matches/u1_u2/messages` as `u3` -> rejected.
10. **Sender Impersonation / Unread Tampering in Chat**: `create` on `/matches/u1_u2/messages/m1` by `u1` with `senderId: "u2"`, or clearing `u2`'s unread counter -> rejected.
11. **Blocked User Interaction**: `get` on `/publicProfiles/blocker`, `create` on `/likes/blocked_blocker`, `create` on `/matches/...`, or `list`/`create` on `/matches/.../messages` when `/blocks/blocker_blocked` or `/blocks/blocked_blocker` exists -> rejected.
12. **Terminal Like Re-Opening & ID Poisoning**: `update` on `/likes/u1_u2` where `status == 'passed'` attempting `status: 'matched'`, or `create` on `/publicProfiles/<200-char-junk-id>` -> rejected.

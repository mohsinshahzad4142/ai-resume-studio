# Firestore Security Specification — AI Resume Studio

## 1. Data Invariants
1. **Owner Binding**: Every `resumes/{resumeId}` document must have `ownerId == request.auth.uid`, and `ownerId` is immutable after creation.
2. **Version Master Gate**: Every `resumes/{resumeId}/versions/{versionId}` document requires parent `resumes/{resumeId}` to exist and belong to `request.auth.uid`.
3. **Zero Privilege Escalation**: Regular users cannot create `users/{userId}` with `role: 'admin'` or `plan: 'pro'`, nor modify `role` on updates.
4. **PII Isolation**: Public resume links (`/r/:slug`) read exclusively from `publicResumes/{slug}` when `isPublic == true`, never exposing `users/{userId}` emails or billing metadata.
5. **Temporal Integrity**: `createdAt` and `updatedAt` are strictly validated against `request.time` via Firestore `serverTimestamp()`.
6. **Path ID Hardening**: All document IDs (`userId`, `resumeId`, `versionId`, `slug`, `usageId`, `couponId`) must match `^[a-zA-Z0-9_-]+$` and stay within strict length bounds.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection on Resume Create**: Adding `isVerified: true` or `adminOverride: true` alongside valid fields (`keys().hasOnly(...)` rejects).
2. **Owner Spoofing on Resume Create**: Setting `ownerId` to another user's UID (`incoming().ownerId == request.auth.uid` rejects).
3. **Self-Assigned Admin Role on User Create**: Creating `users/{uid}` with `role: "admin"` as a non-admin user (rejects).
4. **Self-Assigned Pro Plan Bypass on User Create**: Creating `users/{uid}` with `plan: "pro"` and `credits: 999999` (rejects).
5. **Immutable Field Tampering on Resume Update**: Changing `ownerId` or `createdAt` on an existing resume (rejects).
6. **Orphaned Version Snapshot**: Creating `resumes/nonexistent/versions/v1` without an existing parent resume owned by caller (Master Gate `get()` rejects).
7. **ID Poisoning**: Creating a resume with a 500-character ID or slashes/dots (`isValidId()` rejects).
8. **Blanket User Enumeration**: Listing `/users` as a regular signed-in user (rejects; `list` restricted to `isAdmin()`).
9. **Unauthorized Public Resume Overwrite**: Overwriting someone else's `publicResumes/{slug}` (checks `existing().ownerId == request.auth.uid` and `incoming().ownerId == request.auth.uid`).
10. **Client-Spoofed Timestamp**: Creating a resume with `createdAt: "2020-01-01"` instead of `request.time` (rejects).
11. **Unverified Admin Email Spoof**: Request with admin email claim where `email_verified == false` (rejects).
12. **Non-Admin Coupon Creation**: Regular user attempting to create a 100% discount coupon in `/coupons` (rejects).

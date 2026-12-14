# VYBE Security Specification (Phase 0: Payload-First Security TDD)

## 1. Data Invariants

1. **PII Isolation**: `/users/{userId}` contains private email and listening preferences and is strictly readable only by `isOwner(userId)` or `isAdmin()`. No blanket `isSignedIn()` reads are permitted.
2. **No Self-Assigned Roles**: Users cannot add `role`, `isAdmin`, or any shadow field to `/users/{userId}`, nor write to `/admins/{adminId}`. Only verified administrators (`isAdmin()`) may write to `/admins`, `/songs`, `/artists`, `/albums`, or `/genres`.
3. **Master Gate Relational Sync**: Every subcollection under `/users/{userId}/*` (`likedSongs`, `savedAlbums`, `followedArtists`, `history`) verifies parent ownership (`userId == request.auth.uid`), verifies the parent `/users/{userId}` document exists, and requires `incoming().ownerId == userId`.
4. **Playlist Integrity & Featured Escalation Prevention**: Only verified owners may create/update/delete their playlists. Non-admin users can NEVER set `isFeatured: true`, change `ownerId`, mutate `createdAt`, or exceed 100 items in `songIds`.
5. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
6. **Path ID & Size Hardening**: All document IDs on single-document operations must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings enforce strict `maxLength` bounds matching `firebase-blueprint.json`.
7. **Verified Email Mandate**: Standard write operations require `request.auth.token.email_verified == true`.
8. **Secure List Queries**: `allow list` on `/playlists` explicitly evaluates `resource.data.isPublic == true || resource.data.isFeatured == true || resource.data.ownerId == request.auth.uid || isAdmin()`. `allow list` on `/users` is strictly admin-only.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Shadow Role Escalation on User Profile**:
   `POST /users/alice` with `{ "uid": "alice", "displayName": "Alice", "email": "alice@example.com", "photoURL": "", "bio": "", "preferences": {}, "stats": {}, "isAdmin": true }`
2. **Cross-User PII Read**:
   `GET /users/bob` authenticated as `alice`.
3. **Self-Admin Injection**:
   `CREATE /admins/alice` authenticated as `alice` (non-admin).
4. **Unverified Email Admin Spoof**:
   `CREATE /songs/track-99` with `request.auth.token.email == "abhishekgutte99@gmail.com"` and `email_verified: false`.
5. **Non-Admin Featured Playlist Spoof**:
   `CREATE /playlists/pl-1` as `alice` with `{ "ownerId": "alice", "name": "Hacked", "isFeatured": true, ... }`.
6. **Playlist Ownership Hijack on Update**:
   `UPDATE /playlists/pl-1` changing `ownerId` from `"alice"` to `"bob"`.
7. **Forged Client Timestamp**:
   `CREATE /playlists/pl-2` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()`.
8. **Shadow Field Injection on Playlist Update**:
   `UPDATE /playlists/pl-1` adding `{ "verifiedBadge": true }`.
9. **Array Resource Exhaustion (DoW)**:
   `UPDATE /playlists/pl-1` with `songIds` containing 150 strings (exceeds max 100).
10. **ID Poisoning Attack**:
    `CREATE /playlists/../../../../evil$$$` or a 200-char document ID.
11. **Value Poisoning on User Update**:
    `UPDATE /users/alice` setting `displayName` to a 500-character string or boolean `true`.
12. **Unauthorized Catalog Mutation**:
    `DELETE /songs/vybe-01` or `UPDATE /songs/vybe-01` authenticated as standard non-admin user `alice`.

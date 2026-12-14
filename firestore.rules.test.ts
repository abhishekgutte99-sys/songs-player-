/**
 * VYBE Firestore Security Rules Verification Specification (Dirty Dozen Suite)
 *
 * Run against the Firebase Emulator Suite with @firebase/rules-unit-testing:
 *   firebase emulators:exec "npx vitest run firestore.rules.test.ts"
 */

export interface AdversarialTestCase {
  id: string;
  name: string;
  actor: {
    uid: string | null;
    email?: string;
    emailVerified?: boolean;
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialTestCase[] = [
  {
    id: 'DD-01',
    name: 'Shadow Role Escalation on User Profile',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: 'users/alice',
    payload: {
      uid: 'alice',
      displayName: 'Alice',
      email: 'alice@example.com',
      photoURL: '',
      bio: '',
      preferences: { theme: 'dark', volume: 0.8, audioQuality: 'high', autoplay: true, crossfade: false },
      stats: { totalListeningSeconds: 0, totalPlays: 0 },
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Cross-User PII Read',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'get',
    path: 'users/bob',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Self-Admin Injection',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: 'admins/alice',
    payload: { uid: 'alice', email: 'alice@example.com', grantedBy: 'alice' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Unverified Email Admin Spoof',
    actor: { uid: 'attacker', email: 'abhishekgutte99@gmail.com', emailVerified: false },
    operation: 'create',
    path: 'songs/spoof-track',
    payload: { id: 'spoof-track', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Non-Admin Featured Playlist Spoof',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: 'playlists/pl-spoof',
    payload: {
      ownerId: 'alice',
      name: 'Featured Hack',
      description: '',
      coverUrl: '',
      songIds: [],
      isPublic: true,
      isFeatured: true,
      mood: 'Focus',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Playlist Ownership Hijack on Update',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'update',
    path: 'playlists/pl-alice',
    payload: { ownerId: 'bob' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Forged Client Timestamp',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: 'playlists/pl-forged-time',
    payload: {
      ownerId: 'alice',
      name: 'Backdated',
      description: '',
      coverUrl: '',
      songIds: [],
      isPublic: false,
      isFeatured: false,
      mood: '',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Shadow Field Injection on Playlist Update',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'update',
    path: 'playlists/pl-alice',
    payload: { name: 'Updated', verifiedBadge: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Array Resource Exhaustion (DoW > 100 songIds)',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'update',
    path: 'playlists/pl-alice',
    payload: { songIds: Array.from({ length: 150 }, (_, i) => `track-${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'ID Poisoning Attack',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'create',
    path: 'playlists/' + 'a'.repeat(200),
    payload: { ownerId: 'alice', name: 'Long ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Value Poisoning on User Update',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'update',
    path: 'users/alice',
    payload: { displayName: 'x'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Unauthorized Catalog Mutation by Non-Admin',
    actor: { uid: 'alice', email: 'alice@example.com', emailVerified: true },
    operation: 'delete',
    path: 'songs/vybe-01',
    expected: 'PERMISSION_DENIED',
  },
];

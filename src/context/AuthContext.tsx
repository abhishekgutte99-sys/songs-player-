import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as updateFirebaseAuthProfile,
  type User,
} from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from '../services/firebase';
import {
  checkAdminStatus,
  fetchOrCreateUserProfile,
  updateUserPreferencesCloud,
  updateUserProfileFields,
  updateUserStatsCloud,
} from '../services/musicService';
import type { UserPreferences, UserProfile } from '../types/user';
import { DEFAULT_USER_PREFERENCES } from '../types/user';

const GUEST_PREFS_KEY = 'vybe_guest_preferences_v1';
const GUEST_STATS_KEY = 'vybe_guest_stats_v1';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  isGuest: boolean;
  isEmailVerified: boolean;
  preferences: UserPreferences;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: { displayName: string; photoURL: string; bio: string }) => Promise<void>;
  updatePreferences: (partial: Partial<UserPreferences>) => void;
  recordListeningStats: (deltaSeconds: number) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadGuestPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(GUEST_PREFS_KEY);
    if (!raw) return DEFAULT_USER_PREFERENCES;
    return { ...DEFAULT_USER_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_PREFERENCES;
  }
}

function loadGuestStats(): { totalListeningSeconds: number; totalPlays: number } {
  try {
    const raw = localStorage.getItem(GUEST_STATS_KEY);
    if (!raw) return { totalListeningSeconds: 0, totalPlays: 0 };
    return JSON.parse(raw);
  } catch {
    return { totalListeningSeconds: 0, totalPlays: 0 };
  }
}

function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completion.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in your Firebase Console. Use Google Sign-In or enable Email/Password under Firebase Authentication → Sign-in method.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [preferences, setPreferences] = useState<UserPreferences>(loadGuestPreferences);
  const prefSaveTimerRef = useRef<number | null>(null);

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
  }, [preferences.theme]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdmin(false);
        setPreferences(loadGuestPreferences());
        setAuthReady(true);
        return;
      }

      try {
        const [loadedProfile, adminFlag] = await Promise.all([
          fetchOrCreateUserProfile(
            firebaseUser.uid,
            {
              displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'VYBE Listener',
              email: firebaseUser.email || '',
              photoURL: firebaseUser.photoURL || '',
            },
            firebaseUser.emailVerified,
          ),
          checkAdminStatus(
            firebaseUser.uid,
            firebaseUser.email,
            firebaseUser.emailVerified,
            BOOTSTRAPPED_ADMIN_EMAIL,
          ),
        ]);

        setProfile({ ...loadedProfile, isAdmin: adminFlag });
        setPreferences(loadedProfile.preferences);
        setIsAdmin(adminFlag);
      } catch (err) {
        console.error('Failed loading user profile:', err);
        const adminFallback =
          firebaseUser.emailVerified &&
          firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
        setIsAdmin(Boolean(adminFallback));
        setProfile({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'VYBE Listener',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || '',
          bio: '',
          preferences: loadGuestPreferences(),
          stats: loadGuestStats(),
          isAdmin: Boolean(adminFallback),
        });
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (name.trim()) {
        await updateFirebaseAuthProfile(cred.user, { displayName: name.trim().slice(0, 80) });
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // Non-blocking if email service throttles
      }
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(mapFirebaseAuthError(error));
    }
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateProfile = useCallback(
    async (updates: { displayName: string; photoURL: string; bio: string }) => {
      if (!user) return;
      await updateFirebaseAuthProfile(user, {
        displayName: updates.displayName.trim().slice(0, 80),
        photoURL: updates.photoURL.trim() || null,
      });
      if (user.emailVerified) {
        await updateUserProfileFields(user.uid, updates);
      }
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: updates.displayName.trim().slice(0, 80) || prev.displayName,
              photoURL: updates.photoURL.trim(),
              bio: updates.bio.trim().slice(0, 240),
            }
          : prev,
      );
    },
    [user],
  );

  const updatePreferences = useCallback(
    (partial: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...partial };
        try {
          localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        if (user && user.emailVerified) {
          if (prefSaveTimerRef.current) window.clearTimeout(prefSaveTimerRef.current);
          prefSaveTimerRef.current = window.setTimeout(() => {
            void updateUserPreferencesCloud(user.uid, next).catch(() => {});
          }, 1200);
        }
        return next;
      });
    },
    [user],
  );

  const recordListeningStats = useCallback(
    (deltaSeconds: number) => {
      const addSec = Math.max(1, Math.round(deltaSeconds));
      setProfile((prev) => {
        if (!prev) {
          const guest = loadGuestStats();
          const nextGuest = {
            totalListeningSeconds: guest.totalListeningSeconds + addSec,
            totalPlays: guest.totalPlays + 1,
          };
          try {
            localStorage.setItem(GUEST_STATS_KEY, JSON.stringify(nextGuest));
          } catch {
            // Ignore
          }
          return null;
        }
        const nextStats = {
          totalListeningSeconds: prev.stats.totalListeningSeconds + addSec,
          totalPlays: prev.stats.totalPlays + 1,
        };
        if (user && user.emailVerified) {
          void updateUserStatsCloud(user.uid, nextStats).catch(() => {});
        }
        return { ...prev, stats: nextStats };
      });
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        isGuest: !user,
        isEmailVerified: Boolean(user?.emailVerified),
        preferences,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerificationEmail,
        logout,
        updateProfile,
        updatePreferences,
        recordListeningStats,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

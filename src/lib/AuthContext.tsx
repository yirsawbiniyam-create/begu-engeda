import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, getDocFromCache } from 'firebase/firestore';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './utils';
import { markDocumentCountedOnce } from './firestoreReadGuard';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  isAuthReady: boolean;
  profileMissingConfirmed: boolean;
  retryProfileLoad: () => Promise<void>;
  explicitSignOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAuthReady: false,
  profileMissingConfirmed: false,
  retryProfileLoad: async () => {},
  explicitSignOut: async () => {},
});

const PROFILE_CACHE_PREFIX = 'begu_user_profile_v1_';
const PROFILE_TS_PREFIX = 'begu_user_profile_ts_v1_';
const PROFILE_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours with silent non-blocking refresh
const ADMIN_EMAILS = ['policeregion551@gmail.com'];

function readCachedUserProfile(uid: string): any | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${PROFILE_CACHE_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readCachedProfileTimestamp(uid: string): number {
  if (typeof window === 'undefined' || !uid) return 0;
  try {
    return Number(window.localStorage.getItem(`${PROFILE_TS_PREFIX}${uid}`) || 0);
  } catch {
    return 0;
  }
}

function writeCachedUserProfile(uid: string, data: any | null) {
  if (typeof window === 'undefined' || !uid) return;
  try {
    if (!data) {
      window.localStorage.removeItem(`${PROFILE_CACHE_PREFIX}${uid}`);
      window.localStorage.removeItem(`${PROFILE_TS_PREFIX}${uid}`);
      return;
    }
    const compact = { ...data };
    if (typeof compact.licenseDocUrl === 'string' && compact.licenseDocUrl.length > 4096 && compact.licenseDocUrl.startsWith('data:')) {
      compact.licenseDocUrl = '';
    }
    if (typeof compact.tradeLicenseUrl === 'string' && compact.tradeLicenseUrl.length > 4096 && compact.tradeLicenseUrl.startsWith('data:')) {
      compact.tradeLicenseUrl = '';
    }
    window.localStorage.setItem(`${PROFILE_CACHE_PREFIX}${uid}`, JSON.stringify(compact));
    window.localStorage.setItem(`${PROFILE_TS_PREFIX}${uid}`, String(Date.now()));
  } catch {
    // Ignore quota / private browsing errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [profileMissingConfirmed, setProfileMissingConfirmed] = useState(false);
  const [profileRetryTick, setProfileRetryTick] = useState(0);
  const activeUidRef = useRef<string | null>(null);
  const profileRef = useRef<any | null>(null);
  const resolvedUidRef = useRef<string | null>(null);

  const commitProfile = useCallback((nextProfile: any | null) => {
    profileRef.current = nextProfile;
    setProfile(nextProfile);
    if (nextProfile) {
      setProfileMissingConfirmed(false);
    }
  }, []);

  const explicitSignOut = useCallback(async () => {
    const uid = activeUidRef.current || auth.currentUser?.uid || null;
    if (uid) {
      writeCachedUserProfile(uid, null);
    }
    resolvedUidRef.current = null;
    activeUidRef.current = null;
    setProfileMissingConfirmed(false);
    commitProfile(null);
    setUser(null);
    await signOut(auth);
  }, [commitProfile]);

  const retryProfileLoad = useCallback(async () => {
    setProfileMissingConfirmed(false);
    setProfileRetryTick((t) => t + 1);
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      const prevUid = activeUidRef.current;
      activeUidRef.current = currentUser?.uid || null;
      setUser(currentUser);

      if (currentUser) {
        // Already have active profile for this exact user — never flicker loading or drop state on token refresh
        if (prevUid === currentUser.uid && profileRef.current) {
          setLoading(false);
          setIsAuthReady(true);
          return;
        }
        if (currentUser.email && ADMIN_EMAILS.includes(currentUser.email.toLowerCase().trim())) {
          const virtualProfile = {
            fullName: 'Regional Police Admin / የክልል ፖሊስ ተቆጣጣሪ',
            role: 'regional_police',
            email: currentUser.email,
            isVirtual: true,
          };
          resolvedUidRef.current = currentUser.uid;
          commitProfile(virtualProfile);
          writeCachedUserProfile(currentUser.uid, virtualProfile);
          setLoading(false);
          setIsAuthReady(true);
          return;
        }
        const cached = readCachedUserProfile(currentUser.uid);
        if (cached) {
          resolvedUidRef.current = currentUser.uid;
          commitProfile(cached);
          setLoading(false);
          setIsAuthReady(true);
        } else {
          // Wait briefly for Firestore profile resolution before unlocking UI
          setProfileMissingConfirmed(false);
          setLoading(true);
        }
      } else {
        resolvedUidRef.current = null;
        setProfileMissingConfirmed(false);
        commitProfile(null);
        setLoading(false);
        setIsAuthReady(true);
      }
    });

    return () => unsubscribeAuth();
  }, [commitProfile]);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;

    // Gentle periodic token keep-alive while online so long-running sessions never expire unexpectedly
    const refreshSessionIfOnline = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      user.getIdToken(false).catch(() => {});
    };
    const keepAliveTimer = window.setInterval(refreshSessionIfOnline, 20 * 60 * 1000);
    window.addEventListener('focus', refreshSessionIfOnline);

    // Special handling for Regional Police Admin who doesn't require a Firestore user doc
    if (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase().trim())) {
      const virtualProfile = {
        fullName: 'Regional Police Admin / የክልል ፖሊስ ተቆጣጣሪ',
        role: 'regional_police',
        email: user.email,
        isVirtual: true,
      };
      resolvedUidRef.current = user.uid;
      commitProfile(virtualProfile);
      writeCachedUserProfile(user.uid, virtualProfile);
      setLoading(false);
      setIsAuthReady(true);
      return () => {
        cancelled = true;
        window.clearInterval(keepAliveTimer);
        window.removeEventListener('focus', refreshSessionIfOnline);
      };
    }

    const cached = readCachedUserProfile(user.uid) || (resolvedUidRef.current === user.uid ? profileRef.current : null);
    const cachedTs = readCachedProfileTimestamp(user.uid);
    const isFreshCache = Boolean(cached && cachedTs && Date.now() - cachedTs < PROFILE_CACHE_TTL_MS);

    if (cached) {
      resolvedUidRef.current = user.uid;
      commitProfile(cached);
      setLoading(false);
      setIsAuthReady(true);
      if (isFreshCache && profileRetryTick === 0) {
        return () => {
          cancelled = true;
          window.clearInterval(keepAliveTimer);
          window.removeEventListener('focus', refreshSessionIfOnline);
        };
      }
    } else if (profileRetryTick === 0) {
      setLoading(true);
    }

    const path = `users/${user.uid}`;
    const userDocRef = doc(db, 'users', user.uid);

    const resolveProfile = async () => {
      // First check Firestore local IndexedDB cache immediately if we don't have localStorage profile yet
      let activeFallback = cached;
      if (!activeFallback) {
        try {
          const cacheSnap = await getDocFromCache(userDocRef);
          if (cacheSnap.exists()) {
            activeFallback = cacheSnap.data();
            if (!cancelled && activeFallback) {
              resolvedUidRef.current = user.uid;
              commitProfile(activeFallback);
              writeCachedUserProfile(user.uid, activeFallback);
              setLoading(false);
              setIsAuthReady(true);
            }
          }
        } catch {
          // Local Firestore cache unavailable
        }
      }

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!cancelled) {
          setLoading(false);
          setIsAuthReady(true);
        }
        return;
      }

      try {
        const snap = await Promise.race([
          getDoc(userDocRef),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('profile_fetch_timeout')), 8000)
          ),
        ]);
        if (cancelled) return;
        const fromCache = Boolean(snap.metadata?.fromCache);
        markDocumentCountedOnce(`profile::${user.uid}`, snap.data()?.role);
        if (snap.exists()) {
          const serverData = snap.data();
          if (serverData) {
            resolvedUidRef.current = user.uid;
            commitProfile(serverData);
            writeCachedUserProfile(user.uid, serverData);
            setProfileMissingConfirmed(false);
          }
        } else if (!fromCache && !activeFallback && !profileRef.current) {
          // Only mark missing when confirmed by server AND user has no cached valid profile
          setProfileMissingConfirmed(true);
          commitProfile(null);
        }
      } catch (error) {
        if (cancelled) return;
        handleFirestoreError(error, OperationType.GET, path);
        // Never wipe a valid cached profile on transient errors or network timeouts
        const safeFallback = activeFallback || readCachedUserProfile(user.uid) || profileRef.current;
        if (safeFallback) {
          resolvedUidRef.current = user.uid;
          commitProfile(safeFallback);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsAuthReady(true);
        }
      }
    };

    void resolveProfile();

    return () => {
      cancelled = true;
      window.clearInterval(keepAliveTimer);
      window.removeEventListener('focus', refreshSessionIfOnline);
    };
  }, [user, commitProfile, profileRetryTick]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAuthReady,
        profileMissingConfirmed,
        retryProfileLoad,
        explicitSignOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

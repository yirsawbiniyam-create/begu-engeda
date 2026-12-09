import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './utils';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  isAuthReady: boolean;
  explicitSignOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAuthReady: false,
  explicitSignOut: async () => {},
});

const PROFILE_CACHE_PREFIX = 'begu_user_profile_v1_';

function readCachedUserProfile(uid: string): any | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${PROFILE_CACHE_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedUserProfile(uid: string, data: any | null) {
  if (typeof window === 'undefined' || !uid) return;
  try {
    if (!data) {
      window.localStorage.removeItem(`${PROFILE_CACHE_PREFIX}${uid}`);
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
  } catch {
    // Ignore quota / private browsing errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const activeUidRef = useRef<string | null>(null);
  const profileRef = useRef<any | null>(null);

  const commitProfile = useCallback((nextProfile: any | null) => {
    profileRef.current = nextProfile;
    setProfile(nextProfile);
  }, []);

  const explicitSignOut = useCallback(async () => {
    const uid = activeUidRef.current || auth.currentUser?.uid || null;
    if (uid) {
      writeCachedUserProfile(uid, null);
    }
    commitProfile(null);
    setUser(null);
    await signOut(auth);
  }, [commitProfile]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      activeUidRef.current = currentUser?.uid || null;
      if (currentUser) {
        const cached = readCachedUserProfile(currentUser.uid);
        if (cached) {
          commitProfile(cached);
          setLoading(false);
          setIsAuthReady(true);
        } else {
          // Wait for Firestore profile resolution before unlocking UI
          setLoading(true);
        }
      } else {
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

    // Gentle periodic token keep-alive while online so long-running sessions stay active unless explicitly closed
    const refreshSessionIfOnline = () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      user.getIdToken(false).catch(() => {});
    };
    const keepAliveTimer = window.setInterval(refreshSessionIfOnline, 20 * 60 * 1000);
    window.addEventListener('focus', refreshSessionIfOnline);

    // Special handling for Regional Police who don't register
    const adminEmails = ['policeregion551@gmail.com'];

    if (user.email && adminEmails.includes(user.email.toLowerCase().trim())) {
      const virtualProfile = {
        fullName: 'Regional Police Admin / የክልል ፖሊስ ተቆጣጣሪ',
        role: 'regional_police',
        email: user.email,
        isVirtual: true
      };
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

    const cached = readCachedUserProfile(user.uid);
    if (cached) {
      commitProfile(cached);
      setLoading(false);
      setIsAuthReady(true);
    } else {
      setLoading(true);
    }

    const path = `users/${user.uid}`;
    const userDocRef = doc(db, 'users', user.uid);
    let serverCheckInFlight = false;

    const verifyProfileFromServer = () => {
      if (serverCheckInFlight || cancelled) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (readCachedUserProfile(user.uid) || profileRef.current) {
          setLoading(false);
          setIsAuthReady(true);
        }
        return;
      }
      serverCheckInFlight = true;
      getDocFromServer(userDocRef)
        .then((serverSnap) => {
          if (cancelled) return;
          const serverData = serverSnap.data();
          if (serverData) {
            commitProfile(serverData);
            writeCachedUserProfile(user.uid, serverData);
            setLoading(false);
            setIsAuthReady(true);
          } else {
            commitProfile(null);
            writeCachedUserProfile(user.uid, null);
            setLoading(false);
            setIsAuthReady(true);
          }
        })
        .catch(() => {
          if (cancelled) return;
          const fallbackCached = readCachedUserProfile(user.uid) || profileRef.current;
          if (fallbackCached) {
            commitProfile(fallbackCached);
          }
          setLoading(false);
          setIsAuthReady(true);
        })
        .finally(() => {
          serverCheckInFlight = false;
        });
    };

    const unsubscribeProfile = onSnapshot(
      userDocRef,
      { includeMetadataChanges: true },
      (docSnap) => {
        if (cancelled) return;
        const data = docSnap.data();
        if (data) {
          commitProfile(data);
          writeCachedUserProfile(user.uid, data);
          setLoading(false);
          setIsAuthReady(true);
        } else if (!docSnap.metadata.fromCache) {
          // Only clear profile when server authoritatively confirms document does not exist
          commitProfile(null);
          writeCachedUserProfile(user.uid, null);
          setLoading(false);
          setIsAuthReady(true);
        } else {
          // Local cache miss while still syncing from server: keep loading instead of bouncing user back to AuthPage
          const cachedNow = readCachedUserProfile(user.uid) || profileRef.current;
          if (cachedNow) {
            commitProfile(cachedNow);
            setLoading(false);
            setIsAuthReady(true);
          } else {
            verifyProfileFromServer();
          }
        }
      },
      (error) => {
        if (cancelled) return;
        handleFirestoreError(error, OperationType.GET, path);
        // Never log out or clear an active cached session due to transient offline/network error
        const fallbackCached = readCachedUserProfile(user.uid) || profileRef.current;
        if (fallbackCached) {
          commitProfile(fallbackCached);
        }
        setLoading(false);
        setIsAuthReady(true);
      }
    );
    return () => {
      cancelled = true;
      window.clearInterval(keepAliveTimer);
      window.removeEventListener('focus', refreshSessionIfOnline);
      unsubscribeProfile();
    };
  }, [user, commitProfile]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAuthReady, explicitSignOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

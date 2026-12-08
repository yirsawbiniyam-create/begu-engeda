import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './utils';

interface AuthContextType {
  user: User | null;
  profile: any | null;
  loading: boolean;
  isAuthReady: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAuthReady: false,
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

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const cached = readCachedUserProfile(currentUser.uid);
        if (cached) {
          setProfile(cached);
          setLoading(false);
          setIsAuthReady(true);
        } else {
          setLoading(true);
        }
      } else {
        setProfile(null);
        setLoading(false);
        setIsAuthReady(true);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (user) {
      // Special handling for Regional Police who don't register
      const adminEmails = [
        'policeregion551@gmail.com'
      ];
      
      if (user.email && adminEmails.includes(user.email.toLowerCase().trim())) {
        const virtualProfile = {
          fullName: 'Regional Police Admin / የክልል ፖሊስ ተቆጣጣሪ',
          role: 'regional_police',
          email: user.email,
          isVirtual: true
        };
        setProfile(virtualProfile);
        writeCachedUserProfile(user.uid, virtualProfile);
        setLoading(false);
        setIsAuthReady(true);
        return;
      }

      const cached = readCachedUserProfile(user.uid);
      if (cached) {
        setProfile(cached);
        setLoading(false);
        setIsAuthReady(true);
      } else {
        setLoading(true);
      }

      const path = `users/${user.uid}`;
      const unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
        const data = docSnap.data();
        if (data) {
          setProfile(data);
          writeCachedUserProfile(user.uid, data);
        } else {
          setProfile(null);
          writeCachedUserProfile(user.uid, null);
        }
        setLoading(false);
        setIsAuthReady(true);
      }, (error) => {
        handleFirestoreError(error, OperationType.GET, path);
        if (!readCachedUserProfile(user.uid)) {
          setProfile(null);
        }
        setLoading(false);
        setIsAuthReady(true);
      });
      return () => unsubscribeProfile();
    }
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAuthReady }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import {
  recordFirestoreReads,
  isQuotaExceededError,
  markServerReadQuotaPaused,
} from './firestoreReadGuard';

export interface SystemConfig {
  logoUrl: string | null;
  updatedAt?: string;
  updatedBy?: string;
  regionalMotto?: string;
}

const LOCAL_STORAGE_LOGO_KEY = 'bgrp_police_official_logo';
const LOCAL_STORAGE_LOGO_TS_KEY = 'bgrp_police_official_logo_ts';
const CONFIG_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function useSystemConfig() {
  const [config, setConfig] = useState<SystemConfig>(() => {
    try {
      const cachedLogo = localStorage.getItem(LOCAL_STORAGE_LOGO_KEY);
      return {
        logoUrl: cachedLogo || null,
        regionalMotto: 'በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል'
      };
    } catch {
      return {
        logoUrl: null,
        regionalMotto: 'በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል'
      };
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    try {
      const lastFetched = Number(localStorage.getItem(LOCAL_STORAGE_LOGO_TS_KEY) || 0);
      if (lastFetched && Date.now() - lastFetched < CONFIG_CACHE_TTL_MS) {
        setLoading(false);
        return;
      }
    } catch {
      // Proceed to fetch
    }

    const configDocRef = doc(db, 'system_config', 'general');
    getDoc(configDocRef)
      .then((docSnap) => {
        if (cancelled) return;
        recordFirestoreReads(1);
        if (docSnap.exists()) {
          const data = docSnap.data() as SystemConfig;
          setConfig({
            logoUrl: data.logoUrl || null,
            updatedAt: data.updatedAt,
            updatedBy: data.updatedBy,
            regionalMotto: data.regionalMotto || 'በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል'
          });
          if (data.logoUrl) {
            try {
              localStorage.setItem(LOCAL_STORAGE_LOGO_KEY, data.logoUrl);
            } catch (e) {
              console.warn('Could not cache logo to localStorage', e);
            }
          } else {
            try {
              localStorage.removeItem(LOCAL_STORAGE_LOGO_KEY);
            } catch (e) {
              console.warn('Could not remove logo from localStorage', e);
            }
          }
        }
        try {
          localStorage.setItem(LOCAL_STORAGE_LOGO_TS_KEY, String(Date.now()));
        } catch {
          // Ignore storage error
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isQuotaExceededError(err)) {
          markServerReadQuotaPaused();
        }
        console.warn('Firestore system_config read error:', err);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const saveLogo = async (logoUrl: string | null, userEmail: string = 'admin') => {
    // Optimistic immediate update
    setConfig(prev => ({
      ...prev,
      logoUrl,
      updatedAt: new Date().toISOString(),
      updatedBy: userEmail
    }));
    if (logoUrl) {
      try {
        localStorage.setItem(LOCAL_STORAGE_LOGO_KEY, logoUrl);
        localStorage.setItem(LOCAL_STORAGE_LOGO_TS_KEY, String(Date.now()));
      } catch (e) {
        console.warn('Could not cache logo to localStorage', e);
      }
    } else {
      try {
        localStorage.removeItem(LOCAL_STORAGE_LOGO_KEY);
        localStorage.setItem(LOCAL_STORAGE_LOGO_TS_KEY, String(Date.now()));
      } catch (e) {
        console.warn('Could not remove logo from localStorage', e);
      }
    }

    const configDocRef = doc(db, 'system_config', 'general');
    await setDoc(
      configDocRef,
      {
        logoUrl: logoUrl,
        updatedAt: new Date().toISOString(),
        updatedBy: userEmail
      },
      { merge: true }
    );
  };

  return { config, loading, saveLogo };
}

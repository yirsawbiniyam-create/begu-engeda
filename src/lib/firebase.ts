import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  inMemoryPersistence,
  type Auth,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

export const firebaseConfig = {
  apiKey: "AIzaSyAnsOWhcgrtqCAXvM1gY-n2c7T9-TmuRLg",
  authDomain: "begu-engeda-1bc7c.firebaseapp.com",
  projectId: "begu-engeda-1bc7c",
  storageBucket: "begu-engeda-1bc7c.firebasestorage.app",
  messagingSenderId: "951153341268",
  appId: "1:951153341268:web:33c15a1b3363f7758c8ec1",
  measurementId: "G-H5G59RNJ50"
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let firestoreDb;
try {
  // Use memoryLocalCache to avoid stalling on corrupted/locked browser IndexedDB backing stores;
  // persistent report caching and offline outbox are handled safely by reportCache.ts (with localStorage fallback).
  firestoreDb = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
    localCache: memoryLocalCache(),
  });
} catch {
  firestoreDb = getFirestore(app);
}

let primaryAuth: Auth;
try {
  // browserLocalPersistence persists auth sessions reliably in localStorage across reloads/restarts
  // without triggering indexedDBLocalPersistence's _poll backing-store error loop.
  primaryAuth = initializeAuth(app, {
    persistence: [browserLocalPersistence, inMemoryPersistence],
  });
} catch {
  primaryAuth = getAuth(app);
}

export const db = firestoreDb;
export const isOfflinePersistenceEnabled = () => true;
export const auth = primaryAuth;
export const storage = getStorage(app);

export function getSecondaryAuth(): Auth {
  const existingApp = getApps().find((a) => a.name === 'AdminWorker');
  if (existingApp) {
    return getAuth(existingApp);
  }
  const secondaryApp = initializeApp(firebaseConfig, 'AdminWorker');
  try {
    return initializeAuth(secondaryApp, { persistence: inMemoryPersistence });
  } catch {
    return getAuth(secondaryApp);
  }
}

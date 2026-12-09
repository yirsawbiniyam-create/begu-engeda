import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  inMemoryPersistence,
  type Auth,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  enableIndexedDbPersistence,
  persistentLocalCache,
  persistentMultipleTabManager,
  persistentSingleTabManager,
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
let offlinePersistenceEnabled = false;

try {
  firestoreDb = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
  offlinePersistenceEnabled = true;
} catch {
  try {
    firestoreDb = initializeFirestore(app, {
      experimentalAutoDetectLongPolling: true,
      localCache: persistentLocalCache({
        tabManager: persistentSingleTabManager({ forceOwnership: true })
      })
    });
    offlinePersistenceEnabled = true;
  } catch {
    firestoreDb = getFirestore(app);
    enableIndexedDbPersistence(firestoreDb).then(() => {
      offlinePersistenceEnabled = true;
    }).catch(() => {
      // Persistence unavailable (e.g., private browsing or already initialized)
    });
  }
}

let primaryAuth: Auth;
try {
  primaryAuth = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  });
} catch {
  primaryAuth = getAuth(app);
}

export const db = firestoreDb;
export const isOfflinePersistenceEnabled = () => offlinePersistenceEnabled;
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

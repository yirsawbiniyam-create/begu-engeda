import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  initializeFirestore, 
  getFirestore,
  persistentLocalCache, 
  persistentMultipleTabManager 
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
  firestoreDb = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager()
    })
  });
} catch {
  firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
export const auth = getAuth(app);
export const storage = getStorage(app);

export function getSecondaryAuth() {
  const secondaryApp =
    getApps().find((a) => a.name === 'AdminWorker') ||
    initializeApp(firebaseConfig, 'AdminWorker');
  return getAuth(secondaryApp);
}



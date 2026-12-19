const DB_NAME = 'begu_fast_cache_v1';
const DB_VERSION = 1;
const STORE_SNAPSHOTS = 'report_snapshots';
const STORE_PHOTOS = 'report_photos';

export interface CachedReportSnapshot {
  scopeKey: string;
  reports: any[];
  newestCreatedAt: string;
  lastStaySyncAt: string;
  fullSyncAt: number;
  statsTotalAtSync?: number | null;
  contiguousTailCreatedAt?: string;
  exactTotalCount?: number | null;
  archiveComplete?: boolean;
  scopedTailCursorIds?: Record<string, string>;
  scopeCountAtSync?: number | null;
  updatedAt: number;
}

export interface CachedUsersSnapshot {
  scopeKey: string;
  users: any[];
  updatedAt: number;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let idbUnavailable = false;

function openCacheDb(): Promise<IDBDatabase | null> {
  if (idbUnavailable || typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  const pending = new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null, permanentlyDisable = false) => {
      if (settled) return;
      settled = true;
      if (permanentlyDisable) {
        idbUnavailable = true;
      }
      if (!db) {
        dbPromise = null;
      }
      resolve(db);
    };
    const timer = window.setTimeout(() => finish(null, true), 2000);
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
          db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'scopeKey' });
        }
        if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
          db.createObjectStore(STORE_PHOTOS, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        window.clearTimeout(timer);
        const db = req.result;
        db.onabort = (evt) => {
          try {
            evt.preventDefault?.();
          } catch {
            // Ignore
          }
        };
        db.onerror = (evt) => {
          try {
            evt.preventDefault?.();
          } catch {
            // Ignore
          }
        };
        db.onclose = () => {
          if (dbPromise === pending) dbPromise = null;
        };
        db.onversionchange = () => {
          try {
            db.close();
          } catch {
            // Ignore
          }
          if (dbPromise === pending) dbPromise = null;
        };
        finish(db);
      };
      req.onerror = (evt) => {
        try {
          evt.preventDefault?.();
        } catch {
          // Ignore
        }
        window.clearTimeout(timer);
        finish(null, true);
      };
      req.onblocked = () => {
        window.clearTimeout(timer);
        finish(null, true);
      };
    } catch {
      window.clearTimeout(timer);
      finish(null, true);
    }
  });

  dbPromise = pending;
  return pending;
}

export function buildReportScopeKey(uid: string | undefined, profile: any): string {
  if (!profile) return 'anon';
  const role = String(profile.role || 'unknown');
  if (role === 'regional_police') {
    return `${uid || 'regional'}::regional_police`;
  }
  if (role === 'receptionist') {
    return `${uid || 'rec'}::receptionist`;
  }
  const jur = profile.policeJurisdiction || profile.jurisdiction || {};
  const jurSig = [jur.region, jur.zone, jur.city, jur.wereda, jur.kebele]
    .map((v) => String(v || '').trim())
    .join('|');
  return `${uid || 'police'}::${role}::${jurSig}`;
}

export function stripReportForListCache(report: any): {
  lightReport: any;
  extractedPhoto?: string;
} {
  if (!report || typeof report !== 'object') {
    return { lightReport: report };
  }
  const rawPhoto = typeof report.idCardUrl === 'string' ? report.idCardUrl : '';
  // Keep remote https URLs in place (~130 bytes), strip inline Base64 blobs (>1.5KB) out of list state
  if (rawPhoto.length > 1500 && rawPhoto.startsWith('data:')) {
    const lightReport = {
      ...report,
      idCardUrl: '',
      _hasDeferredPhoto: true,
    };
    return { lightReport, extractedPhoto: rawPhoto };
  }
  return { lightReport: report };
}

export function stripUserForListCache(userObj: any): any {
  if (!userObj || typeof userObj !== 'object') return userObj;
  const copy = { ...userObj };
  if (typeof copy.licenseDocUrl === 'string' && copy.licenseDocUrl.length > 2048 && copy.licenseDocUrl.startsWith('data:')) {
    copy.licenseDocUrl = '';
    copy._hasDeferredLicense = true;
  }
  if (typeof copy.tradeLicenseUrl === 'string' && copy.tradeLicenseUrl.length > 2048 && copy.tradeLicenseUrl.startsWith('data:')) {
    copy.tradeLicenseUrl = '';
    copy._hasDeferredTradeLicense = true;
  }
  return copy;
}

export async function getCachedReportSnapshot(
  scopeKey: string
): Promise<CachedReportSnapshot | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      const req = store.get(`reports::${scopeKey}`);
      req.onsuccess = () => resolve((req.result as CachedReportSnapshot) || null);
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedReportSnapshot(
  scopeKey: string,
  payload: Omit<CachedReportSnapshot, 'scopeKey' | 'updatedAt'>
): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      store.put({
        ...payload,
        scopeKey: `reports::${scopeKey}`,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedUsersSnapshot(
  scopeKey: string
): Promise<CachedUsersSnapshot | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      const req = store.get(`users::${scopeKey}`);
      req.onsuccess = () => resolve((req.result as CachedUsersSnapshot) || null);
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedUsersSnapshot(
  scopeKey: string,
  users: any[]
): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      store.put({
        scopeKey: `users::${scopeKey}`,
        users: users.map(stripUserForListCache),
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedReportPhoto(reportId: string): Promise<string | null> {
  if (!reportId) return null;
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readonly');
      const store = tx.objectStore(STORE_PHOTOS);
      const req = store.get(reportId);
      req.onsuccess = () => resolve(req.result?.idCardUrl || null);
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedReportPhoto(
  reportId: string,
  idCardUrl: string
): Promise<void> {
  if (!reportId || !idCardUrl) return;
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      const store = tx.objectStore(STORE_PHOTOS);
      store.put({
        id: reportId,
        idCardUrl,
        cachedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveCachedReportPhotosBatch(
  entries: { id: string; idCardUrl: string }[]
): Promise<void> {
  if (!entries.length) return;
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, 'readwrite');
      const store = tx.objectStore(STORE_PHOTOS);
      const now = Date.now();
      for (const entry of entries) {
        if (entry.id && entry.idCardUrl) {
          store.put({ id: entry.id, idCardUrl: entry.idCardUrl, cachedAt: now });
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export interface CachedCollectionSnapshot<T = any> {
  scopeKey: string;
  items: T[];
  updatedAt: number;
}

export async function getCachedCollectionSnapshot<T = any>(
  cacheKey: string
): Promise<CachedCollectionSnapshot<T> | null> {
  const db = await openCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readonly');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      const req = store.get(`col::${cacheKey}`);
      req.onsuccess = () => resolve((req.result as CachedCollectionSnapshot<T>) || null);
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedCollectionSnapshot<T = any>(
  cacheKey: string,
  items: T[]
): Promise<void> {
  const db = await openCacheDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite');
      const store = tx.objectStore(STORE_SNAPSHOTS);
      store.put({
        scopeKey: `col::${cacheKey}`,
        items,
        updatedAt: Date.now(),
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getCachedDayReports(
  scopeKey: string,
  dateKey: string
): Promise<CachedCollectionSnapshot<any> | null> {
  if (!scopeKey || !dateKey) return null;
  return getCachedCollectionSnapshot<any>(`day_reports_12to12::${scopeKey}::${dateKey}`);
}

export async function saveCachedDayReports(
  scopeKey: string,
  dateKey: string,
  reports: any[]
): Promise<void> {
  if (!scopeKey || !dateKey) return;
  return saveCachedCollectionSnapshot<any>(`day_reports_12to12::${scopeKey}::${dateKey}`, reports);
}

export interface PendingReportOutboxItem {
  id: string;
  payload: Record<string, any>;
  reportDateKey: string;
  scopeKey: string;
  createdAt: string;
  queuedAt: number;
}

export interface PendingStayUpdateOutboxItem {
  reportId: string;
  fields: Record<string, any>;
  deleteFields?: string[];
  updatedAt: string;
}

function readLocalStorageOutbox<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalStorageOutbox<T>(key: string, items: T[]) {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(items));
    }
  } catch {
    // Ignore localStorage quota overflow; IndexedDB remains primary store
  }
}

function mergeOutboxItems<T extends { id?: string; reportId?: string }>(
  primary: T[],
  secondary: T[],
  idField: 'id' | 'reportId'
): T[] {
  const seen = new Set<string>();
  const merged: T[] = [];
  for (const entry of [...primary, ...secondary]) {
    const key = String(entry?.[idField] || '');
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(entry);
  }
  return merged;
}

export async function getPendingReportOutbox(uid: string): Promise<PendingReportOutboxItem[]> {
  if (!uid) return [];
  const cacheKey = `outbox_reports::${uid}`;
  const lsItems = readLocalStorageOutbox<PendingReportOutboxItem>(`begu_${cacheKey}`);
  const snap = await Promise.race([
    getCachedCollectionSnapshot<PendingReportOutboxItem>(cacheKey),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
  ]);
  const idbItems = snap && Array.isArray(snap.items) ? snap.items : [];
  return mergeOutboxItems(idbItems, lsItems, 'id');
}

export async function upsertPendingReportOutbox(
  uid: string,
  item: PendingReportOutboxItem
): Promise<void> {
  if (!uid || !item?.id) return;
  const cacheKey = `outbox_reports::${uid}`;
  const lsExisting = readLocalStorageOutbox<PendingReportOutboxItem>(`begu_${cacheKey}`);
  const lsNext = [item, ...lsExisting.filter((x) => x.id !== item.id)];
  writeLocalStorageOutbox(
    `begu_${cacheKey}`,
    lsNext.map((entry) => ({
      ...entry,
      payload:
        typeof entry.payload?.idCardUrl === 'string' &&
        entry.payload.idCardUrl.startsWith('data:') &&
        entry.payload.idCardUrl.length > 4096
          ? { ...entry.payload, idCardUrl: '' }
          : entry.payload,
    }))
  );

  try {
    const existing = await getPendingReportOutbox(uid);
    const next = [item, ...existing.filter((x) => x.id !== item.id)];
    await Promise.race([
      saveCachedCollectionSnapshot(cacheKey, next),
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // localStorage outbox already persisted synchronously
  }
}

export async function removePendingReportOutbox(uid: string, reportId: string): Promise<void> {
  if (!uid || !reportId) return;
  const cacheKey = `outbox_reports::${uid}`;
  const lsExisting = readLocalStorageOutbox<PendingReportOutboxItem>(`begu_${cacheKey}`);
  const lsNext = lsExisting.filter((x) => x.id !== reportId);
  writeLocalStorageOutbox(`begu_${cacheKey}`, lsNext);
  try {
    const existing = await getPendingReportOutbox(uid);
    const next = existing.filter((x) => x.id !== reportId);
    await Promise.race([
      saveCachedCollectionSnapshot(cacheKey, next),
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Ignore IDB failures
  }
}

export async function getPendingStayUpdatesOutbox(
  uid: string
): Promise<PendingStayUpdateOutboxItem[]> {
  if (!uid) return [];
  const cacheKey = `outbox_stay::${uid}`;
  const lsItems = readLocalStorageOutbox<PendingStayUpdateOutboxItem>(`begu_${cacheKey}`);
  const snap = await Promise.race([
    getCachedCollectionSnapshot<PendingStayUpdateOutboxItem>(cacheKey),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 600)),
  ]);
  const idbItems = snap && Array.isArray(snap.items) ? snap.items : [];
  return mergeOutboxItems(idbItems, lsItems, 'reportId');
}

export async function upsertPendingStayUpdateOutbox(
  uid: string,
  item: PendingStayUpdateOutboxItem
): Promise<void> {
  if (!uid || !item?.reportId) return;
  const cacheKey = `outbox_stay::${uid}`;
  const lsExisting = readLocalStorageOutbox<PendingStayUpdateOutboxItem>(`begu_${cacheKey}`);
  const lsNext = [item, ...lsExisting.filter((x) => x.reportId !== item.reportId)];
  writeLocalStorageOutbox(`begu_${cacheKey}`, lsNext);
  try {
    const existing = await getPendingStayUpdatesOutbox(uid);
    const next = [item, ...existing.filter((x) => x.reportId !== item.reportId)];
    await Promise.race([
      saveCachedCollectionSnapshot(cacheKey, next),
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // localStorage outbox already persisted synchronously
  }
}

export async function removePendingStayUpdateOutbox(
  uid: string,
  reportId: string
): Promise<void> {
  if (!uid || !reportId) return;
  const cacheKey = `outbox_stay::${uid}`;
  const lsExisting = readLocalStorageOutbox<PendingStayUpdateOutboxItem>(`begu_${cacheKey}`);
  const lsNext = lsExisting.filter((x) => x.reportId !== reportId);
  writeLocalStorageOutbox(`begu_${cacheKey}`, lsNext);
  try {
    const existing = await getPendingStayUpdatesOutbox(uid);
    const next = existing.filter((x) => x.reportId !== reportId);
    await Promise.race([
      saveCachedCollectionSnapshot(cacheKey, next),
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Ignore IDB failures
  }
}



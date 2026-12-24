import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import { getCachedCollectionSnapshot, saveCachedCollectionSnapshot } from './reportCache';
import {
  doesAddressMatchJurisdiction,
  type StructuredAddress,
} from './locations';
import {
  formatEthiopiaTime,
  getEthiopiaDayKey,
} from './serverTime';

export interface ComplianceDayBucket {
  dateKey: string; // YYYY-MM-DD (Ethiopian 12:00-12:00 operational day)
  totalReports: number;
  byHotelUid: Record<string, number>;
  byHotelName: Record<string, number>;
  lastSubmittedByUid: Record<string, string>; // ISO timestamp
  lastSubmittedTimeByUid: Record<string, string>; // Formatted EAT time
  lastSubmittedByName: Record<string, string>; // ISO timestamp
}

export interface ComplianceHistoryStore {
  scopeKey: string;
  version: 1;
  earliestCreatedAt: string;
  lastSyncedCreatedAt: string;
  lastFullSyncAt: number;
  totalScannedReports: number;
  complete: boolean;
  days: Record<string, ComplianceDayBucket>;
}

export interface ComplianceSyncProgress {
  isRunning: boolean;
  mode: 'idle' | 'full' | 'delta';
  scannedInRun: number;
  totalScanned: number;
  daysCount: number;
  error: string | null;
}

const COMPLIANCE_CACHE_PREFIX = 'compliance_history_12to12_v1::';
const BATCH_SIZE = 500;

export function createEmptyComplianceStore(scopeKey: string): ComplianceHistoryStore {
  return {
    scopeKey,
    version: 1,
    earliestCreatedAt: '',
    lastSyncedCreatedAt: '',
    lastFullSyncAt: 0,
    totalScannedReports: 0,
    complete: false,
    days: {},
  };
}

function normalizeHotelNameKey(name: unknown): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function addReportRecordToStore(
  days: Record<string, ComplianceDayBucket>,
  seenIds: Set<string>,
  id: string,
  data: Record<string, any>
): { added: boolean; createdAtIso: string; dayKey: string } {
  const createdAtRaw = data?.createdAt;
  if (!createdAtRaw) return { added: false, createdAtIso: '', dayKey: '' };
  const parsed = new Date(createdAtRaw);
  if (Number.isNaN(parsed.getTime())) {
    return { added: false, createdAtIso: '', dayKey: '' };
  }
  const createdAtIso = parsed.toISOString();
  if (id && seenIds.has(id)) {
    return { added: false, createdAtIso, dayKey: '' };
  }
  if (id) seenIds.add(id);

  const dayKey = getEthiopiaDayKey(parsed);
  let bucket = days[dayKey];
  if (!bucket) {
    bucket = {
      dateKey: dayKey,
      totalReports: 0,
      byHotelUid: {},
      byHotelName: {},
      lastSubmittedByUid: {},
      lastSubmittedTimeByUid: {},
      lastSubmittedByName: {},
    };
    days[dayKey] = bucket;
  }

  bucket.totalReports += 1;

  const uid = String(data?.receptionistUid || '').trim();
  if (uid) {
    bucket.byHotelUid[uid] = (bucket.byHotelUid[uid] || 0) + 1;
    const prevIso = bucket.lastSubmittedByUid[uid] || '';
    if (!prevIso || createdAtIso > prevIso) {
      bucket.lastSubmittedByUid[uid] = createdAtIso;
      bucket.lastSubmittedTimeByUid[uid] = formatEthiopiaTime(parsed);
    }
  }

  const nameKey = normalizeHotelNameKey(data?.hotelName);
  if (nameKey) {
    bucket.byHotelName[nameKey] = (bucket.byHotelName[nameKey] || 0) + 1;
    const prevIso = bucket.lastSubmittedByName[nameKey] || '';
    if (!prevIso || createdAtIso > prevIso) {
      bucket.lastSubmittedByName[nameKey] = createdAtIso;
    }
  }

  return { added: true, createdAtIso, dayKey };
}

function cloneDays(days: Record<string, ComplianceDayBucket>): Record<string, ComplianceDayBucket> {
  const out: Record<string, ComplianceDayBucket> = {};
  for (const [k, v] of Object.entries(days)) {
    out[k] = {
      dateKey: v.dateKey,
      totalReports: v.totalReports,
      byHotelUid: { ...v.byHotelUid },
      byHotelName: { ...(v.byHotelName || {}) },
      lastSubmittedByUid: { ...v.lastSubmittedByUid },
      lastSubmittedTimeByUid: { ...(v.lastSubmittedTimeByUid || {}) },
      lastSubmittedByName: { ...(v.lastSubmittedByName || {}) },
    };
  }
  return out;
}

export async function loadCachedComplianceHistory(
  scopeKey: string
): Promise<ComplianceHistoryStore | null> {
  if (!scopeKey) return null;
  try {
    const snap = await getCachedCollectionSnapshot<ComplianceHistoryStore>(
      `${COMPLIANCE_CACHE_PREFIX}${scopeKey}`
    );
    const item = snap?.items?.[0];
    if (item && item.version === 1 && item.days && typeof item.days === 'object') {
      return item;
    }
  } catch {
    // Ignore cache read failures
  }
  return null;
}

export async function saveCachedComplianceHistory(
  scopeKey: string,
  store: ComplianceHistoryStore
): Promise<void> {
  if (!scopeKey) return;
  try {
    await saveCachedCollectionSnapshot<ComplianceHistoryStore>(
      `${COMPLIANCE_CACHE_PREFIX}${scopeKey}`,
      [store]
    );
  } catch {
    // Ignore cache write failures
  }
}

export function resolveHotelDayCompliance(
  bucket: ComplianceDayBucket | undefined,
  hotelUid: string,
  hotelName?: string
): { count: number; lastSubmittedTime: string } {
  if (!bucket) return { count: 0, lastSubmittedTime: '' };
  const uidCount = hotelUid ? Number(bucket.byHotelUid?.[hotelUid] || 0) : 0;
  if (uidCount > 0) {
    return {
      count: uidCount,
      lastSubmittedTime: bucket.lastSubmittedTimeByUid?.[hotelUid] || '',
    };
  }
  const nameKey = normalizeHotelNameKey(hotelName);
  const nameCount = nameKey ? Number(bucket.byHotelName?.[nameKey] || 0) : 0;
  if (nameCount > 0) {
    const iso = bucket.lastSubmittedByName?.[nameKey] || '';
    const parsed = iso ? new Date(iso) : null;
    return {
      count: nameCount,
      lastSubmittedTime: parsed && !Number.isNaN(parsed.getTime()) ? formatEthiopiaTime(parsed) : '',
    };
  }
  return { count: 0, lastSubmittedTime: '' };
}

/**
 * Syncs the dedicated, zero-truncation Reported vs Not-Reported Compliance History
 * directly from Firestore.
 *
 * IMPORTANT: Intentionally EXEMPT from the 50,000 daily read cap and does NOT
 * increment the general read-budget counter so compliance accuracy is ALWAYS 100%.
 */
export async function syncComplianceHistoryFromFirestore(params: {
  scopeKey: string;
  role: string;
  jurisdiction?: StructuredAddress | null;
  existingStore: ComplianceHistoryStore | null;
  forceFullRescan?: boolean;
  isCancelled: () => boolean;
  onProgress: (partialStore: ComplianceHistoryStore, progress: ComplianceSyncProgress) => void;
}): Promise<ComplianceHistoryStore> {
  const {
    scopeKey,
    role,
    jurisdiction,
    existingStore,
    forceFullRescan = false,
    isCancelled,
    onProgress,
  } = params;

  const isRegional = role === 'regional_police';
  const canDeltaSync =
    isRegional &&
    !forceFullRescan &&
    Boolean(existingStore?.complete) &&
    Boolean(existingStore?.lastSyncedCreatedAt);

  const mode: 'full' | 'delta' = canDeltaSync ? 'delta' : 'full';
  const workingDays: Record<string, ComplianceDayBucket> = canDeltaSync && existingStore
    ? cloneDays(existingStore.days)
    : {};
  let earliestCreatedAt = canDeltaSync && existingStore ? existingStore.earliestCreatedAt : '';
  let lastSyncedCreatedAt = canDeltaSync && existingStore ? existingStore.lastSyncedCreatedAt : '';
  let totalScannedReports = canDeltaSync && existingStore ? existingStore.totalScannedReports : 0;
  let scannedInRun = 0;

  const seenIds = new Set<string>();

  const emitSnapshot = (running: boolean, complete: boolean, error: string | null = null) => {
    const snapshot: ComplianceHistoryStore = {
      scopeKey,
      version: 1,
      earliestCreatedAt,
      lastSyncedCreatedAt,
      lastFullSyncAt: complete ? Date.now() : (existingStore?.lastFullSyncAt || 0),
      totalScannedReports,
      complete,
      days: cloneDays(workingDays),
    };
    onProgress(snapshot, {
      isRunning: running,
      mode,
      scannedInRun,
      totalScanned: totalScannedReports,
      daysCount: Object.keys(workingDays).length,
      error,
    });
    return snapshot;
  };

  // Start indicator immediately
  emitSnapshot(true, Boolean(canDeltaSync && existingStore?.complete));

  try {
    const processDocs = (docs: QueryDocumentSnapshot<DocumentData>[]) => {
      for (const d of docs) {
        const data = d.data();
        if (!isRegional && jurisdiction) {
          if (!doesAddressMatchJurisdiction(data?.hotelAddress, role, jurisdiction)) {
            continue;
          }
        }
        const res = addReportRecordToStore(workingDays, seenIds, d.id, data);
        if (res.added) {
          totalScannedReports += 1;
          scannedInRun += 1;
          if (!earliestCreatedAt || res.createdAtIso < earliestCreatedAt) {
            earliestCreatedAt = res.createdAtIso;
          }
          if (!lastSyncedCreatedAt || res.createdAtIso > lastSyncedCreatedAt) {
            lastSyncedCreatedAt = res.createdAtIso;
          }
        }
      }
    };

    if (isRegional) {
      let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
      let batches = 0;
      const deltaFloor = canDeltaSync ? existingStore!.lastSyncedCreatedAt : '';

      while (!isCancelled()) {
        const q: Query<DocumentData> = cursor
          ? query(
              collection(db, 'reports'),
              orderBy('createdAt', 'asc'),
              startAfter(cursor),
              limit(BATCH_SIZE)
            )
          : deltaFloor
            ? query(
                collection(db, 'reports'),
                where('createdAt', '>', deltaFloor),
                orderBy('createdAt', 'asc'),
                limit(BATCH_SIZE)
              )
            : query(
                collection(db, 'reports'),
                orderBy('createdAt', 'asc'),
                limit(BATCH_SIZE)
              );

        const snap = await getDocs(q);
        if (isCancelled()) break;
        if (snap.empty) break;

        processDocs(snap.docs);
        cursor = snap.docs[snap.docs.length - 1];
        batches += 1;

        if (batches % 2 === 0 || snap.docs.length < BATCH_SIZE) {
          const partial = emitSnapshot(snap.docs.length === BATCH_SIZE, false);
          if (batches % 4 === 0) {
            void saveCachedComplianceHistory(scopeKey, partial);
          }
        }

        if (snap.docs.length < BATCH_SIZE) break;
      }
    } else if (jurisdiction) {
      // Rules-compliant scoped scan with zero truncation & no composite index required
      const querySpecs: Array<{ field: string; value: string }> = [];
      const city = String(jurisdiction.city || '').trim();
      const zone = String(jurisdiction.zone || '').trim();
      const wereda = String(jurisdiction.wereda || '').trim();
      const kebele = String(jurisdiction.kebele || '').trim();

      if (role === 'zone_police' && zone) {
        querySpecs.push({ field: 'hotelAddress.zone', value: zone });
      } else if (role === 'city_police' && city) {
        querySpecs.push({ field: 'hotelAddress.city', value: city });
      } else if (role === 'wereda_police') {
        if (city) querySpecs.push({ field: 'hotelAddress.city', value: city });
        else if (zone) querySpecs.push({ field: 'hotelAddress.zone', value: zone });
        if (wereda && !city && !zone) {
          querySpecs.push({ field: 'hotelAddress.wereda', value: wereda });
        }
      } else if (role === 'kebele_police') {
        if (kebele) querySpecs.push({ field: 'hotelAddress.kebele', value: kebele });
        if (city) querySpecs.push({ field: 'hotelAddress.city', value: city });
        else if (zone) querySpecs.push({ field: 'hotelAddress.zone', value: zone });
      }

      for (const spec of querySpecs) {
        let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
        let batches = 0;
        while (!isCancelled()) {
          const q: Query<DocumentData> = cursor
            ? query(
                collection(db, 'reports'),
                where(spec.field, '==', spec.value),
                startAfter(cursor),
                limit(BATCH_SIZE)
              )
            : query(
                collection(db, 'reports'),
                where(spec.field, '==', spec.value),
                limit(BATCH_SIZE)
              );
          const snap = await getDocs(q);
          if (isCancelled()) break;
          if (snap.empty) break;
          processDocs(snap.docs);
          cursor = snap.docs[snap.docs.length - 1];
          batches += 1;
          if (batches % 2 === 0 || snap.docs.length < BATCH_SIZE) {
            emitSnapshot(true, false);
          }
          if (snap.docs.length < BATCH_SIZE) break;
        }
      }
    }

    if (isCancelled()) {
      return existingStore || createEmptyComplianceStore(scopeKey);
    }

    const finalStore = emitSnapshot(false, true, null);
    await saveCachedComplianceHistory(scopeKey, finalStore);
    return finalStore;
  } catch (err: any) {
    const message = String(err?.message || 'Unable to sync compliance history');
    const fallback = emitSnapshot(false, Boolean(existingStore?.complete), message);
    return fallback;
  }
}

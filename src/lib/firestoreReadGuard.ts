const READ_BUDGET_STORAGE_KEY = 'begu_spark_read_budget_v1';
const COUNTED_DOC_IDS_STORAGE_KEY = 'begu_counted_doc_ids_v1';
const SERVER_READ_PAUSE_KEY = 'begu_server_read_pause_until_v1';
const SERVER_WRITE_PAUSE_KEY = 'begu_server_write_pause_until_v1';
const MAX_PERSISTED_COUNTED_IDS = 12_000;

export const SPARK_FREE_DAILY_READ_LIMIT = 50_000;
export const SPARK_PROJECT_SAFETY_TARGET = 50_000;

export const SPARK_DAILY_SOFT_CAP_BY_ROLE: Record<string, number> = {
  regional_police: Number.MAX_SAFE_INTEGER,
  zone_police: Number.MAX_SAFE_INTEGER,
  city_police: Number.MAX_SAFE_INTEGER,
  wereda_police: Number.MAX_SAFE_INTEGER,
  kebele_police: Number.MAX_SAFE_INTEGER,
  receptionist: Number.MAX_SAFE_INTEGER,
  default: Number.MAX_SAFE_INTEGER,
};

interface DailyReadCounterState {
  dayKey: string;
  reads: number;
}

const cooldownMap = new Map<string, number>();
let countedDocIdsCache: Set<string> | null = null;
let countedPersistTimer: ReturnType<typeof setTimeout> | null = null;

// Immediately clear any legacy 15m/10m pause locks saved by earlier builds
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem(SERVER_READ_PAUSE_KEY);
    window.localStorage.removeItem(SERVER_WRITE_PAUSE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getSparkQuotaDayKey(date: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Addis_Ababa',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const formatted = formatter.format(date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback below if Intl timezone is unavailable
  }
  const eatMs = date.getTime() + 3 * 60 * 60 * 1000;
  return new Date(eatMs).toISOString().slice(0, 10);
}

function getCountedDocIdSet(): Set<string> {
  if (countedDocIdsCache) return countedDocIdsCache;
  const set = new Set<string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(COUNTED_DOC_IDS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string' && id) set.add(id);
          }
        }
      }
    } catch {
      // Ignore corrupt cache
    }
  }
  countedDocIdsCache = set;
  return set;
}

function schedulePersistCountedDocIds() {
  if (typeof window === 'undefined' || countedPersistTimer) return;
  countedPersistTimer = setTimeout(() => {
    countedPersistTimer = null;
    try {
      const set = getCountedDocIdSet();
      const arr = Array.from(set);
      const trimmed =
        arr.length > MAX_PERSISTED_COUNTED_IDS
          ? arr.slice(arr.length - MAX_PERSISTED_COUNTED_IDS)
          : arr;
      if (arr.length > MAX_PERSISTED_COUNTED_IDS) {
        countedDocIdsCache = new Set(trimmed);
      }
      window.localStorage.setItem(COUNTED_DOC_IDS_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore localStorage quota overflow
    }
  }, 800);
}

/**
 * Returns true if this document/report ID was newly marked as counted (first time only),
 * or false if it had already been viewed/counted before (never double-counts).
 */
export function markDocumentCountedOnce(docId: string, role?: string): boolean {
  if (!docId) return false;
  const set = getCountedDocIdSet();
  if (set.has(docId)) {
    return false;
  }
  set.add(docId);
  schedulePersistCountedDocIds();
  if (role === 'regional_police') {
    const current = readDailyState();
    writeDailyState({ dayKey: current.dayKey, reads: current.reads + 1 });
  }
  return true;
}

export function hasDocumentBeenCounted(docId: string): boolean {
  if (!docId) return false;
  return getCountedDocIdSet().has(docId);
}

/**
 * Counts only document IDs that have never been counted before (read-once / count-once).
 */
export function recordUniqueDocumentReads(docIds: string[], role?: string): number {
  if (!Array.isArray(docIds) || docIds.length === 0) return 0;
  const set = getCountedDocIdSet();
  let newlyCounted = 0;
  for (const id of docIds) {
    if (!id || set.has(id)) continue;
    set.add(id);
    newlyCounted += 1;
  }
  if (newlyCounted > 0) {
    schedulePersistCountedDocIds();
    if (role === 'regional_police') {
      const current = readDailyState();
      writeDailyState({ dayKey: current.dayKey, reads: current.reads + newlyCounted });
    }
  }
  return newlyCounted;
}

function readDailyState(): DailyReadCounterState {
  const todayKey = getSparkQuotaDayKey(new Date());
  if (typeof window === 'undefined') {
    return { dayKey: todayKey, reads: 0 };
  }
  try {
    const raw = window.localStorage.getItem(READ_BUDGET_STORAGE_KEY);
    if (!raw) return { dayKey: todayKey, reads: 0 };
    const parsed = JSON.parse(raw);
    if (parsed && parsed.dayKey === todayKey && typeof parsed.reads === 'number') {
      return { dayKey: todayKey, reads: Math.max(0, Math.floor(parsed.reads)) };
    }
  } catch {
    // Ignore storage parse failures
  }
  return { dayKey: todayKey, reads: 0 };
}

function writeDailyState(state: DailyReadCounterState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READ_BUDGET_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordFirestoreReads(docCount: number, role?: string): DailyReadCounterState {
  const current = readDailyState();
  // Count strictly for Admin (regional_police) without imposing any blocking cap.
  if (role !== 'regional_police') {
    return current;
  }
  const billable = Math.max(0, Math.floor(Number(docCount) || 0));
  if (billable === 0) return current;
  const next: DailyReadCounterState = {
    dayKey: current.dayKey,
    reads: current.reads + billable,
  };
  writeDailyState(next);
  return next;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  const code = String((err as any)?.code || '').toLowerCase();
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    code === 'resource-exhausted' ||
    code.includes('resource-exhausted') ||
    msg.includes('resource-exhausted') ||
    msg.includes('quota exceeded') ||
    msg.includes('quota_exceeded')
  );
}

export function isTransientWriteError(err: unknown): boolean {
  if (!err) return false;
  if (isQuotaExceededError(err)) return true;
  const code = String((err as any)?.code || '').toLowerCase();
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'aborted' ||
    code === 'internal' ||
    code === 'unknown' ||
    code === 'failed-precondition' ||
    code === 'cancelled' ||
    code === 'data-loss' ||
    code === 'unauthenticated' ||
    msg.includes('unavailable') ||
    msg.includes('deadline-exceeded') ||
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('timeout') ||
    msg.includes('could not reach') ||
    msg.includes('transport') ||
    msg.includes('connection') ||
    msg.includes('503') ||
    msg.includes('502') ||
    msg.includes('429')
  );
}

// Legacy pause APIs kept as non-blocking no-ops so the 50k limit never locks out users or delays report delivery
export function markServerReadQuotaPaused(_durationMs?: number) {
  // Intentionally non-blocking: 50,000 local limit removed per user request
}

export function clearServerReadQuotaPause() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SERVER_READ_PAUSE_KEY);
  } catch {
    // Ignore
  }
}

export function isServerReadQuotaPaused(): boolean {
  return false;
}

export function markServerWriteQuotaPaused(_durationMs?: number) {
  // Intentionally non-blocking so reports submit immediately
}

export function clearServerWriteQuotaPause() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SERVER_WRITE_PAUSE_KEY);
  } catch {
    // Ignore
  }
}

export function isServerWriteQuotaPaused(): boolean {
  return false;
}

export function getDailyReadBudgetStatus(role?: string): {
  readsToday: number;
  softCap: number;
  autoSyncCap: number;
  remainingReads: number;
  isAutoSyncPaused: boolean;
  isNearCap: boolean;
  isOverCap: boolean;
  isServerReadPaused: boolean;
} {
  const current = readDailyState();
  const isAdmin = role === 'regional_police';
  return {
    readsToday: isAdmin ? current.reads : 0,
    softCap: Number.MAX_SAFE_INTEGER,
    autoSyncCap: Number.MAX_SAFE_INTEGER,
    remainingReads: Number.MAX_SAFE_INTEGER,
    isAutoSyncPaused: false,
    isNearCap: false,
    isOverCap: false,
    isServerReadPaused: false,
  };
}

export function canRunAutoSync(_role?: string): boolean {
  return true;
}

export function canRunOptionalReadSync(_role?: string): boolean {
  return true;
}

export function isTimestampFresh(updatedAt: number | undefined, ttlMs: number): boolean {
  if (!updatedAt || typeof updatedAt !== 'number') return false;
  return Date.now() - updatedAt < ttlMs;
}

export function claimQueryCooldown(key: string, cooldownMs: number): boolean {
  const now = Date.now();
  const last = cooldownMap.get(key) || 0;
  if (now - last < cooldownMs) {
    return false;
  }
  cooldownMap.set(key, now);
  return true;
}

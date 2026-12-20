const READ_BUDGET_STORAGE_KEY = 'begu_spark_read_budget_v1';
const COUNTED_DOC_IDS_STORAGE_KEY = 'begu_counted_doc_ids_v1';
const SERVER_READ_PAUSE_KEY = 'begu_server_read_pause_until_v1';
const SERVER_WRITE_PAUSE_KEY = 'begu_server_write_pause_until_v1';
const STATS_INC_IDS_STORAGE_KEY = 'begu_stats_inc_ids_v1';
const MAX_PERSISTED_COUNTED_IDS = 12_000;
const MAX_PERSISTED_STATS_INC_IDS = 2_000;

export const SPARK_FREE_DAILY_READ_LIMIT = 50_000;
export const SPARK_PROJECT_SAFETY_TARGET = 45_000;

export const SPARK_DAILY_SOFT_CAP_BY_ROLE: Record<string, number> = {
  regional_police: 40_000,
  zone_police: 20_000,
  city_police: 20_000,
  wereda_police: 15_000,
  kebele_police: 10_000,
  receptionist: 5_000,
  default: 10_000,
};

interface DailyReadCounterState {
  dayKey: string;
  reads: number;
}

const cooldownMap = new Map<string, number>();
let countedDocIdsCache: Set<string> | null = null;
let countedPersistTimer: ReturnType<typeof setTimeout> | null = null;

// Clear only legacy write-pause locks so report submissions are never blocked by read limits
if (typeof window !== 'undefined') {
  try {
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
export function markDocumentCountedOnce(docId: string, _role?: string): boolean {
  if (!docId) return false;
  const set = getCountedDocIdSet();
  if (set.has(docId)) {
    return false;
  }
  set.add(docId);
  schedulePersistCountedDocIds();
  const current = readDailyState();
  writeDailyState({ dayKey: current.dayKey, reads: current.reads + 1 });
  return true;
}

export function hasDocumentBeenCounted(docId: string): boolean {
  if (!docId) return false;
  return getCountedDocIdSet().has(docId);
}

/**
 * Counts only document IDs that have never been counted before (read-once / count-once).
 */
export function recordUniqueDocumentReads(docIds: string[], _role?: string): number {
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
    const current = readDailyState();
    writeDailyState({ dayKey: current.dayKey, reads: current.reads + newlyCounted });
  }
  return newlyCounted;
}

let statsIncIdsCache: Set<string> | null = null;
let statsIncPersistTimer: ReturnType<typeof setTimeout> | null = null;

function getStatsIncIdSet(): Set<string> {
  if (statsIncIdsCache) return statsIncIdsCache;
  const set = new Set<string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STATS_INC_IDS_STORAGE_KEY);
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
  statsIncIdsCache = set;
  return set;
}

function schedulePersistStatsIncIds() {
  if (typeof window === 'undefined' || statsIncPersistTimer) return;
  statsIncPersistTimer = setTimeout(() => {
    statsIncPersistTimer = null;
    try {
      const arr = Array.from(getStatsIncIdSet());
      const trimmed =
        arr.length > MAX_PERSISTED_STATS_INC_IDS
          ? arr.slice(arr.length - MAX_PERSISTED_STATS_INC_IDS)
          : arr;
      if (arr.length > MAX_PERSISTED_STATS_INC_IDS) {
        statsIncIdsCache = new Set(trimmed);
      }
      window.localStorage.setItem(STATS_INC_IDS_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore storage quota overflow
    }
  }, 600);
}

/**
 * Ensures a given reportId increments the shared stats/daily counter at most once
 * across timeouts and outbox retries.
 */
export function claimStatsIncrementOnce(reportId: string): boolean {
  if (!reportId) return false;
  const set = getStatsIncIdSet();
  if (set.has(reportId)) return false;
  set.add(reportId);
  schedulePersistStatsIncIds();
  return true;
}

export function releaseStatsIncrementClaim(reportId: string) {
  if (!reportId) return;
  const set = getStatsIncIdSet();
  if (set.delete(reportId)) {
    schedulePersistStatsIncIds();
  }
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

export function recordFirestoreReads(docCount: number, _role?: string): DailyReadCounterState {
  const current = readDailyState();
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

// Active read-only pause guard to protect the 50,000 daily read quota without ever blocking report submissions
export function markServerReadQuotaPaused(durationMs: number = 15 * 60 * 1000) {
  if (typeof window === 'undefined') return;
  try {
    const safeDuration = Math.max(30_000, Math.min(durationMs, 60 * 60 * 1000));
    window.localStorage.setItem(SERVER_READ_PAUSE_KEY, String(Date.now() + safeDuration));
  } catch {
    // Ignore storage errors
  }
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
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(SERVER_READ_PAUSE_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until) || until <= Date.now()) {
      window.localStorage.removeItem(SERVER_READ_PAUSE_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Write pause APIs stay intentionally non-blocking so receptionists can always submit reports smoothly
export function markServerWriteQuotaPaused(_durationMs?: number) {
  // Intentionally non-blocking: report submissions must never be blocked by read quota protection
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
  const softCap =
    (role && SPARK_DAILY_SOFT_CAP_BY_ROLE[role]) || SPARK_DAILY_SOFT_CAP_BY_ROLE.default;
  const autoSyncCap = Math.floor(softCap * 0.75);
  const readsToday = current.reads;
  const remainingReads = Math.max(0, softCap - readsToday);
  const isServerReadPaused = isServerReadQuotaPaused();
  const isAutoSyncPaused = readsToday >= autoSyncCap;
  const isNearCap = readsToday >= Math.floor(softCap * 0.8);
  const isOverCap = readsToday >= softCap;
  return {
    readsToday,
    softCap,
    autoSyncCap,
    remainingReads,
    isAutoSyncPaused,
    isNearCap,
    isOverCap,
    isServerReadPaused,
  };
}

export function canRunAutoSync(role?: string): boolean {
  const status = getDailyReadBudgetStatus(role);
  return !status.isServerReadPaused && !status.isAutoSyncPaused && !status.isOverCap;
}

export function canRunOptionalReadSync(role?: string): boolean {
  const status = getDailyReadBudgetStatus(role);
  return !status.isServerReadPaused && !status.isOverCap;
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

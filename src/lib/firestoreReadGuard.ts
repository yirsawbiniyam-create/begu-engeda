const READ_BUDGET_STORAGE_KEY = 'begu_spark_read_budget_v1';
const SERVER_READ_PAUSE_KEY = 'begu_server_read_pause_until_v1';
const SERVER_WRITE_PAUSE_KEY = 'begu_server_write_pause_until_v1';

// Firebase Spark Free Tier project-wide quota: 50,000 reads/day (resets at Midnight US Pacific Time)
export const SPARK_FREE_DAILY_READ_LIMIT = 50_000;
export const SPARK_PROJECT_SAFETY_TARGET = 45_000;

// Per-device daily budgets calibrated so all concurrent hotels, local police, and regional admins
// combined stay safely below Firebase Spark's 50,000 reads/day project limit.
export const SPARK_DAILY_SOFT_CAP_BY_ROLE: Record<string, number> = {
  regional_police: 8_000,
  zone_police: 1_000,
  city_police: 1_000,
  wereda_police: 1_000,
  kebele_police: 1_000,
  receptionist: 300,
  default: 400,
};

const AUTO_SYNC_RATIO = 0.75; // Pause background/auto reads at 75%, reserving 25% for user-triggered actions

interface DailyReadCounterState {
  dayKey: string;
  reads: number;
}

const cooldownMap = new Map<string, number>();

export function getSparkQuotaDayKey(date: Date = new Date()): string {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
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
  const pstMs = date.getTime() - 8 * 60 * 60 * 1000;
  return new Date(pstMs).toISOString().slice(0, 10);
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

export function recordFirestoreReads(docCount: number): DailyReadCounterState {
  const current = readDailyState();
  // Even an empty Firestore query counts as 1 minimum read when executed on the server
  const billable = Math.max(1, Math.floor(Number(docCount) || 0));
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

function readPauseUntil(storageKey: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(window.localStorage.getItem(storageKey) || 0);
    return Number.isFinite(val) ? val : 0;
  } catch {
    return 0;
  }
}

function writePauseUntil(storageKey: string, untilMs: number) {
  if (typeof window === 'undefined') return;
  try {
    if (untilMs <= 0) {
      window.localStorage.removeItem(storageKey);
    } else {
      window.localStorage.setItem(storageKey, String(untilMs));
    }
  } catch {
    // Ignore storage errors
  }
}

export function markServerReadQuotaPaused(durationMs = 15 * 60 * 1000) {
  writePauseUntil(SERVER_READ_PAUSE_KEY, Date.now() + Math.max(60_000, durationMs));
}

export function clearServerReadQuotaPause() {
  writePauseUntil(SERVER_READ_PAUSE_KEY, 0);
}

export function isServerReadQuotaPaused(): boolean {
  return Date.now() < readPauseUntil(SERVER_READ_PAUSE_KEY);
}

export function markServerWriteQuotaPaused(durationMs = 10 * 60 * 1000) {
  writePauseUntil(SERVER_WRITE_PAUSE_KEY, Date.now() + Math.max(60_000, durationMs));
}

export function clearServerWriteQuotaPause() {
  writePauseUntil(SERVER_WRITE_PAUSE_KEY, 0);
}

export function isServerWriteQuotaPaused(): boolean {
  return Date.now() < readPauseUntil(SERVER_WRITE_PAUSE_KEY);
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
  const autoSyncCap = Math.floor(softCap * AUTO_SYNC_RATIO);
  const serverReadPaused = isServerReadQuotaPaused();
  return {
    readsToday: current.reads,
    softCap,
    autoSyncCap,
    remainingReads: Math.max(0, softCap - current.reads),
    isAutoSyncPaused: serverReadPaused || current.reads >= autoSyncCap,
    isNearCap: serverReadPaused || current.reads >= autoSyncCap,
    isOverCap: serverReadPaused || current.reads >= softCap,
    isServerReadPaused: serverReadPaused,
  };
}

export function canRunAutoSync(role?: string): boolean {
  return !getDailyReadBudgetStatus(role).isAutoSyncPaused;
}

export function canRunOptionalReadSync(role?: string): boolean {
  return !getDailyReadBudgetStatus(role).isOverCap;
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

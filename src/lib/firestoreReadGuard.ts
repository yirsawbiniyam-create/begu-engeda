import { getEthiopiaDayKey } from './serverTime';

const READ_BUDGET_STORAGE_KEY = 'begu_spark_read_budget_v1';

export const SPARK_DAILY_SOFT_CAP_BY_ROLE: Record<string, number> = {
  regional_police: 6500,
  zone_police: 2200,
  city_police: 2200,
  wereda_police: 2200,
  kebele_police: 2200,
  receptionist: 900,
  default: 1500,
};

interface DailyReadCounterState {
  dayKey: string;
  reads: number;
}

const cooldownMap = new Map<string, number>();

function readDailyState(): DailyReadCounterState {
  const todayKey = getEthiopiaDayKey(new Date());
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
  const billable = Math.max(1, Math.floor(Number(docCount) || 0));
  const next: DailyReadCounterState = {
    dayKey: current.dayKey,
    reads: current.reads + billable,
  };
  writeDailyState(next);
  return next;
}

export function getDailyReadBudgetStatus(role?: string): {
  readsToday: number;
  softCap: number;
  isNearCap: boolean;
  isOverCap: boolean;
} {
  const current = readDailyState();
  const softCap =
    (role && SPARK_DAILY_SOFT_CAP_BY_ROLE[role]) || SPARK_DAILY_SOFT_CAP_BY_ROLE.default;
  return {
    readsToday: current.reads,
    softCap,
    isNearCap: current.reads >= Math.floor(softCap * 0.8),
    isOverCap: current.reads >= softCap,
  };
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

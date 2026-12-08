const OFFSET_STORAGE_KEY = 'begu_server_time_offset_ms_v1';
export const ETHIOPIA_TIMEZONE = 'Africa/Addis_Ababa';

let cachedOffsetMs = 0;
let lastSyncAttemptAt = 0;

if (typeof window !== 'undefined') {
  try {
    const saved = window.localStorage.getItem(OFFSET_STORAGE_KEY);
    if (saved !== null) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed)) {
        cachedOffsetMs = parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
}

export async function syncServerTimeOffset(force = false): Promise<number> {
  if (typeof window === 'undefined' || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return cachedOffsetMs;
  }
  const nowCheck = Date.now();
  if (!force && nowCheck - lastSyncAttemptAt < 60_000) {
    return cachedOffsetMs;
  }
  lastSyncAttemptAt = nowCheck;

  try {
    const t0 = Date.now();
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`/?_timeSync=${t0}`, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timeoutId);
    const t1 = Date.now();
    const dateHeader = res.headers.get('Date') || res.headers.get('date');
    if (dateHeader) {
      const serverMs = new Date(dateHeader).getTime();
      if (!Number.isNaN(serverMs) && serverMs > 1700000000000) {
        const midpointClientMs = Math.round((t0 + t1) / 2);
        const diff = serverMs - midpointClientMs;
        // Preserve sub-second client precision if clock is already accurate within 5s;
        // otherwise correct skewed device clocks to exact server time.
        cachedOffsetMs = Math.abs(diff) > 5000 ? diff : 0;
        try {
          window.localStorage.setItem(OFFSET_STORAGE_KEY, String(cachedOffsetMs));
        } catch {
          // Ignore
        }
      }
    }
  } catch {
    // Keep last known calibrated offset when offline or timed out
  }
  return cachedOffsetMs;
}

export function getAccurateNowMs(): number {
  return Date.now() + cachedOffsetMs;
}

export function getAccurateNow(): Date {
  return new Date(getAccurateNowMs());
}

export async function getAccurateSubmissionDate(): Promise<Date> {
  await syncServerTimeOffset(false);
  return getAccurateNow();
}

function toValidDate(input: Date | string | number | null | undefined): Date | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof (input as any)?.toMillis === 'function') {
    const d = new Date((input as any).toMillis());
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof (input as any)?.seconds === 'number') {
    const d = new Date((input as any).seconds * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = input instanceof Date ? input : new Date(input);
  return Number.isNaN(d.getTime()) ? null : d;
}

const etDayKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ETHIOPIA_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const etDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: ETHIOPIA_TIMEZONE,
  month: 'short',
  day: '2-digit',
  year: 'numeric',
});

const etShortDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: ETHIOPIA_TIMEZONE,
  month: 'short',
  day: '2-digit',
});

const etTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ETHIOPIA_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const etTimeSecFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ETHIOPIA_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const etWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: ETHIOPIA_TIMEZONE,
  weekday: 'long',
});

export function getEthiopiaDayKey(input: Date | string | number | null | undefined): string {
  const d = toValidDate(input);
  if (!d) return '';
  return etDayKeyFormatter.format(d);
}

export function formatEthiopiaDate(input: Date | string | number | null | undefined): string {
  const d = toValidDate(input);
  if (!d) return '—';
  return etDateFormatter.format(d);
}

export function formatEthiopiaShortDate(input: Date | string | number | null | undefined): string {
  const d = toValidDate(input);
  if (!d) return '—';
  return etShortDateFormatter.format(d);
}

export function formatEthiopiaTime(
  input: Date | string | number | null | undefined,
  includeSeconds = false
): string {
  const d = toValidDate(input);
  if (!d) return '--:--';
  return includeSeconds ? etTimeSecFormatter.format(d) : etTimeFormatter.format(d);
}

export function formatEthiopiaDateTime(
  input: Date | string | number | null | undefined,
  opts?: { includeSeconds?: boolean; separator?: string }
): string {
  const d = toValidDate(input);
  if (!d) return '—';
  const sep = opts?.separator ?? ' ';
  return `${etDateFormatter.format(d)}${sep}${formatEthiopiaTime(d, Boolean(opts?.includeSeconds))}`;
}

export function formatEthiopiaCsvDateTime(
  input: Date | string | number | null | undefined
): string {
  const d = toValidDate(input);
  if (!d) return '';
  return `${etDayKeyFormatter.format(d)} ${etTimeFormatter.format(d)}`;
}

export function formatEthiopiaCsvFileStamp(
  input: Date | string | number | null | undefined
): string {
  const d = toValidDate(input) ?? getAccurateNow();
  return `${etDayKeyFormatter.format(d)}-${etTimeFormatter.format(d).replace(':', '')}`;
}

export function getEthiopiaWeekday(
  input: Date | string | number | null | undefined
): string {
  const d = toValidDate(input);
  if (!d) return '';
  return etWeekdayFormatter.format(d);
}

export function shiftEthiopiaDays(
  input: Date | string | number,
  deltaDays: number
): Date {
  const dayKey = getEthiopiaDayKey(input) || getEthiopiaDayKey(getAccurateNow());
  const [yy, mm, dd] = dayKey.split('-').map(Number);
  return new Date(Date.UTC(yy, mm - 1, dd + deltaDays, 12, 0, 0, 0));
}

export function getEthiopiaMonthBounds(
  input: Date | string | number = getAccurateNow()
): { from: string; to: string } {
  const dayKey = getEthiopiaDayKey(input) || getEthiopiaDayKey(getAccurateNow());
  const [yy, mm] = dayKey.split('-').map(Number);
  const lastDay = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const mmStr = String(mm).padStart(2, '0');
  const ddStr = String(lastDay).padStart(2, '0');
  return {
    from: `${yy}-${mmStr}-01`,
    to: `${yy}-${mmStr}-${ddStr}`,
  };
}

export function getEthiopiaDayEndMs(dayKey: string): number {
  const [yy, mm, dd] = dayKey.split('-').map(Number);
  // Ethiopia (Africa/Addis_Ababa) is permanently UTC+3 (no DST):
  // 23:59:59.999 EAT equals 20:59:59.999 UTC on that calendar date.
  return Date.UTC(yy, mm - 1, dd, 20, 59, 59, 999);
}


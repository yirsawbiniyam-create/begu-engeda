const OFFSET_STORAGE_KEY = 'begu_server_time_offset_ms_v1';
export const ETHIOPIA_TIMEZONE = 'Africa/Addis_Ababa';

let cachedOffsetMs = 0;
let lastSyncAttemptAt = 0;

if (typeof window !== 'undefined') {
  try {
    const saved = window.localStorage.getItem(OFFSET_STORAGE_KEY);
    if (saved !== null) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed) && Math.abs(parsed) < 365 * 86400000 * 10) {
        cachedOffsetMs = parsed;
      }
    }
  } catch {
    // Ignore storage errors
  }
}

let inFlightSyncPromise: Promise<number> | null = null;

export async function syncServerTimeOffset(force = false): Promise<number> {
  if (typeof window === 'undefined' || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return cachedOffsetMs;
  }
  const nowCheck = Date.now();
  if (!force && nowCheck - lastSyncAttemptAt < 60_000) {
    return cachedOffsetMs;
  }
  if (inFlightSyncPromise) {
    return inFlightSyncPromise;
  }
  lastSyncAttemptAt = nowCheck;

  const task = (async () => {
    let timeoutId: number | undefined;
    try {
      const t0 = Date.now();
      const fetchPromise = fetch(`/?_timeSync=${t0}`, {
        method: 'HEAD',
        cache: 'no-store',
      });
      const timeoutPromise = new Promise<null>((resolve) => {
        timeoutId = window.setTimeout(() => resolve(null), 3000);
      });
      const res = await Promise.race([fetchPromise, timeoutPromise]);
      // Prevent late rejection from unhandled HEAD fetch after timeout
      fetchPromise.catch(() => {});
      if (!res) {
        return cachedOffsetMs;
      }
      const t1 = Date.now();
      const dateHeader = res.headers.get('Date') || res.headers.get('date');
      if (dateHeader) {
        const serverMs = new Date(dateHeader).getTime();
        if (Number.isFinite(serverMs) && serverMs > 1700000000000) {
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
    } finally {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      inFlightSyncPromise = null;
    }
    return cachedOffsetMs;
  })();

  inFlightSyncPromise = task;
  return task;
}

export function getAccurateNowMs(): number {
  const ms = Date.now() + (Number.isFinite(cachedOffsetMs) ? cachedOffsetMs : 0);
  return Number.isFinite(ms) ? ms : Date.now();
}

export function getAccurateNow(): Date {
  return new Date(getAccurateNowMs());
}

export async function getAccurateSubmissionDate(): Promise<Date> {
  await syncServerTimeOffset(false);
  return getAccurateNow();
}

const ETHIOPIA_UTC_OFFSET_MS = 3 * 3600_000;
const ETHIOPIA_DAY_START_HOUR_EAT = 6; // ጠዋት 12:00 ሰዓት = 06:00:00 EAT (03:00:00 UTC)
export const ETHIOPIA_OPERATIONAL_DAY_WINDOW_LABEL = 'ጠዋት 12:00 – ንጋት 12:00 (በኢትዮጵያ አቆጣጠር)';

function toValidDate(input: Date | string | number | null | undefined): Date | null {
  if (input === null || input === undefined || input === '') return null;
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    const parts = input.trim().split('-').map(Number);
    if (parts.length === 3 && parts.every(Number.isInteger)) {
      return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0));
    }
  }
  if (typeof (input as any)?.toMillis === 'function') {
    const ms = Number((input as any).toMillis());
    if (!Number.isFinite(ms)) return null;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof (input as any)?.seconds === 'number') {
    const sec = Number((input as any).seconds);
    if (!Number.isFinite(sec)) return null;
    const d = new Date(sec * 1000);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = input instanceof Date ? input : new Date(input);
  const t = d.getTime();
  // Guard against extreme/out-of-range timestamps that would cause Intl.DateTimeFormat to throw RangeError
  if (!Number.isFinite(t) || Math.abs(t) > 8.64e15) return null;
  return d;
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

const etWeekdayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: ETHIOPIA_TIMEZONE,
  weekday: 'long',
});

function safeFormat(formatter: Intl.DateTimeFormat, d: Date | null, fallback: string): string {
  if (!d) return fallback;
  try {
    return formatter.format(d);
  } catch {
    return fallback;
  }
}

function parseYmdParts(dayKey: string): { yy: number; mm: number; dd: number } | null {
  if (typeof dayKey !== 'string') return null;
  const parts = dayKey.trim().split('-');
  if (parts.length !== 3) return null;
  const yy = Number(parts[0]);
  const mm = Number(parts[1]);
  const dd = Number(parts[2]);
  if (
    !Number.isInteger(yy) ||
    !Number.isInteger(mm) ||
    !Number.isInteger(dd) ||
    yy < 1970 ||
    yy > 2200 ||
    mm < 1 ||
    mm > 12 ||
    dd < 1 ||
    dd > 31
  ) {
    return null;
  }
  return { yy, mm, dd };
}

function toEthiopianOperationalShiftDate(d: Date): Date {
  // Operational day starts at ጠዋት 12:00 (06:00 EAT) and ends at ንጋት 12:00 next morning (05:59:59.999 EAT).
  // Subtracting 6 hours aligns [06:00 EAT Day D .. 05:59:59.999 EAT Day D+1] onto Day D.
  return new Date(d.getTime() - ETHIOPIA_DAY_START_HOUR_EAT * 3600_000);
}

function getEthiopianTimeComponents(d: Date): {
  hour24: number;
  etHour: number;
  minute: number;
  second: number;
  periodAmharic: string;
} {
  const eatInstant = new Date(d.getTime() + ETHIOPIA_UTC_OFFSET_MS);
  const hour24 = eatInstant.getUTCHours();
  const minute = eatInstant.getUTCMinutes();
  const second = eatInstant.getUTCSeconds();
  const etHour = ((hour24 + 6) % 12) || 12;

  let periodAmharic = 'ቀን';
  if (hour24 >= 6 && hour24 < 12) {
    periodAmharic = 'ጠዋት';
  } else if (hour24 >= 12 && hour24 < 14) {
    periodAmharic = 'ቀን';
  } else if (hour24 >= 14 && hour24 < 18) {
    periodAmharic = 'ከሰዓት';
  } else if (hour24 >= 18 && hour24 < 23) {
    periodAmharic = 'ምሽት';
  } else if (hour24 >= 23 || hour24 < 5) {
    periodAmharic = 'ሌሊት';
  } else {
    periodAmharic = 'ንጋት';
  }

  return { hour24, etHour, minute, second, periodAmharic };
}

export function getEthiopiaDayKey(input: Date | string | number | null | undefined): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return input.trim();
  }
  const d = toValidDate(input);
  if (!d) return '';
  return safeFormat(etDayKeyFormatter, toEthiopianOperationalShiftDate(d), '');
}

export function formatEthiopiaDate(input: Date | string | number | null | undefined): string {
  const d = toValidDate(input);
  return safeFormat(etDateFormatter, d, '—');
}

export function formatEthiopiaShortDate(input: Date | string | number | null | undefined): string {
  const d = toValidDate(input);
  return safeFormat(etShortDateFormatter, d, '—');
}

export function formatEthiopiaDayKeyDate(dayKey: string): string {
  const parsed = parseYmdParts(dayKey);
  if (!parsed) return dayKey || '—';
  return safeFormat(
    etDateFormatter,
    new Date(Date.UTC(parsed.yy, parsed.mm - 1, parsed.dd, 12, 0, 0, 0)),
    dayKey
  );
}

export function formatEthiopiaDayKeyShortDate(dayKey: string): string {
  const parsed = parseYmdParts(dayKey);
  if (!parsed) return dayKey || '—';
  return safeFormat(
    etShortDateFormatter,
    new Date(Date.UTC(parsed.yy, parsed.mm - 1, parsed.dd, 12, 0, 0, 0)),
    dayKey
  );
}

export function getEthiopiaDayKeyWeekday(dayKey: string): string {
  const parsed = parseYmdParts(dayKey);
  if (!parsed) return '';
  return safeFormat(
    etWeekdayFormatter,
    new Date(Date.UTC(parsed.yy, parsed.mm - 1, parsed.dd, 12, 0, 0, 0)),
    ''
  );
}

export function formatEthiopiaTime(
  input: Date | string | number | null | undefined,
  includeSeconds = false
): string {
  const d = toValidDate(input);
  if (!d) return '--:--';
  const { etHour, minute, second, periodAmharic } = getEthiopianTimeComponents(d);
  const hh = String(etHour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  const ss = String(second).padStart(2, '0');
  return includeSeconds
    ? `${periodAmharic} ${hh}:${mm}:${ss}`
    : `${periodAmharic} ${hh}:${mm}`;
}

export function formatEthiopiaDateTime(
  input: Date | string | number | null | undefined,
  opts?: { includeSeconds?: boolean; separator?: string }
): string {
  const d = toValidDate(input);
  if (!d) return '—';
  const sep = opts?.separator ?? ' · ';
  const datePart = safeFormat(etDateFormatter, d, '—');
  const timePart = formatEthiopiaTime(d, Boolean(opts?.includeSeconds));
  return `${datePart}${sep}${timePart}`;
}

export function formatEthiopiaCsvDateTime(
  input: Date | string | number | null | undefined
): string {
  const d = toValidDate(input);
  if (!d) return '';
  const dayPart = getEthiopiaDayKey(d);
  const timePart = formatEthiopiaTime(d, false);
  return dayPart && timePart ? `${dayPart} ${timePart}` : dayPart;
}

export function formatEthiopiaCsvFileStamp(
  input: Date | string | number | null | undefined
): string {
  const d = toValidDate(input) ?? getAccurateNow();
  const dayPart = getEthiopiaDayKey(d) || 'export';
  const eatInstant = new Date(d.getTime() + ETHIOPIA_UTC_OFFSET_MS);
  const hh = String(eatInstant.getUTCHours()).padStart(2, '0');
  const mm = String(eatInstant.getUTCMinutes()).padStart(2, '0');
  return `${dayPart}-${hh}${mm}`;
}

export function getEthiopiaWeekday(
  input: Date | string | number | null | undefined
): string {
  const d = toValidDate(input);
  return safeFormat(etWeekdayFormatter, d, '');
}

export function shiftEthiopiaDays(
  input: Date | string | number,
  deltaDays: number
): Date {
  const safeDelta = Number.isFinite(deltaDays) ? Math.trunc(deltaDays) : 0;
  const fallbackKey = getEthiopiaDayKey(getAccurateNow()) || '2026-01-01';
  const dayKey = getEthiopiaDayKey(input) || fallbackKey;
  const parsed = parseYmdParts(dayKey) || parseYmdParts(fallbackKey)!;
  return new Date(Date.UTC(parsed.yy, parsed.mm - 1, parsed.dd + safeDelta, 12, 0, 0, 0));
}

export function getEthiopiaMonthBounds(
  input: Date | string | number = getAccurateNow()
): { from: string; to: string } {
  const fallbackKey = getEthiopiaDayKey(getAccurateNow()) || '2026-01-01';
  const dayKey = getEthiopiaDayKey(input) || fallbackKey;
  const parsed = parseYmdParts(dayKey) || parseYmdParts(fallbackKey)!;
  const lastDay = new Date(Date.UTC(parsed.yy, parsed.mm, 0)).getUTCDate();
  const mmStr = String(parsed.mm).padStart(2, '0');
  const ddStr = String(lastDay).padStart(2, '0');
  return {
    from: `${parsed.yy}-${mmStr}-01`,
    to: `${parsed.yy}-${mmStr}-${ddStr}`,
  };
}

export function getEthiopiaDayStartMs(dayKey: string): number {
  const parsed = parseYmdParts(dayKey);
  if (!parsed) {
    return getAccurateNowMs();
  }
  // ጠዋት 12:00 EAT (06:00:00.000 EAT) = 03:00:00.000 UTC on that operational date.
  return Date.UTC(parsed.yy, parsed.mm - 1, parsed.dd, 3, 0, 0, 0);
}

export function getEthiopiaDayEndMs(dayKey: string): number {
  const parsed = parseYmdParts(dayKey);
  if (!parsed) {
    return getAccurateNowMs();
  }
  // ንጋት 12:00 EAT next morning (05:59:59.999 EAT Day+1) = 02:59:59.999 UTC on Day+1.
  return Date.UTC(parsed.yy, parsed.mm - 1, parsed.dd + 1, 2, 59, 59, 999);
}


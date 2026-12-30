import React, { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  Settings, 
  LogOut, 
  Bell, 
  Search,
  Plus,
  Download,
  Printer,
  Eye,
  ShieldAlert,
  Shield,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  MapPin,
  Building2,
  Hotel,
  Calendar,
  Clock,
  User as UserIcon,
  Camera,
  Upload,
  Loader2,
  ZoomIn,
  Edit2,
  Save,
  Phone,
  Mail,
  Map as MapIcon,
  Smartphone,
  ExternalLink,
  Globe,
  BookOpen,
  FolderClosed,
  FolderOpen,
  Check,
  Key,
  Copy,
  Sparkles,
  Award,
  Trash2,
  Send,
  RefreshCw,
  EyeOff,
  Share2,
  CheckCheck,
  UserCheck,
  Youtube,
  TrendingUp,
  Presentation,
  List,
  AlertTriangle,
  ArrowLeft,
  MessageSquare,
  Megaphone,
  Lock,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  BarChart, 
  Bar, 
  AreaChart,
  Area,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  collection, 
  query, 
  where, 
  orderBy,
  limit,
  startAfter,
  onSnapshot, 
  addDoc, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  doc, 
  getDoc,
  getDocs,
  getCountFromServer,
  increment,
  writeBatch,
  deleteField,
  documentId,
  type Query,
  type DocumentData,
  type QueryDocumentSnapshot
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import imageCompression from 'browser-image-compression';
import { auth, db, storage, getSecondaryAuth } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { useSystemConfig } from '../lib/useSystemConfig';
import { useFullscreen } from '../lib/useFullscreen';
import {
  buildReportScopeKey,
  stripReportForListCache,
  getCachedReportSnapshot,
  saveCachedReportSnapshot,
  getCachedUsersSnapshot,
  saveCachedUsersSnapshot,
  getCachedReportPhoto,
  saveCachedReportPhoto,
  saveCachedReportPhotosBatch,
  getCachedCollectionSnapshot,
  saveCachedCollectionSnapshot,
  getCachedDayReports,
  saveCachedDayReports,
  getPendingReportOutbox,
  upsertPendingReportOutbox,
  removePendingReportOutbox,
  getPendingStayUpdatesOutbox,
  upsertPendingStayUpdateOutbox,
  removePendingStayUpdateOutbox,
  type PendingReportOutboxItem,
} from '../lib/reportCache';
import {
  recordFirestoreReads,
  recordUniqueDocumentReads,
  markDocumentCountedOnce,
  hasDocumentBeenCounted,
  claimStatsIncrementOnce,
  releaseStatsIncrementClaim,
  canRunAutoSync,
  canRunOptionalReadSync,
  isTimestampFresh,
  claimQueryCooldown,
  isQuotaExceededError,
  isTransientWriteError,
  markServerReadQuotaPaused,
  isServerReadQuotaPaused,
  getDailyReadBudgetStatus,
  SPARK_FREE_DAILY_READ_LIMIT,
  markServerWriteQuotaPaused,
  isServerWriteQuotaPaused,
  clearServerWriteQuotaPause,
} from '../lib/firestoreReadGuard';
import { cn, handleFirestoreError, OperationType, isSafeImageSrc, sanitizePhoneHref, playAlertChime } from '../lib/utils';
import { AddressSelector } from './AddressSelector';
import { DateRangePicker, DateRangeValue, DateRangePreset } from './DateRangePicker';
import {
  MessagingCenter,
  ADMIN_DESK_UID,
  MessagingContact,
  DirectMessageRecord,
  AnnouncementRecord,
  getAnnouncementRemainingInfo,
} from './MessagingCenter';
import { ComplianceHistoryFolder } from './ComplianceHistoryFolder';
import {
  loadCachedComplianceHistory,
  resolveHotelDayCompliance,
  syncComplianceHistoryFromFirestore,
  type ComplianceHistoryStore,
  type ComplianceSyncProgress,
} from '../lib/complianceHistory';
import {
  REGION_NAME,
  StructuredAddress,
  doesAddressMatchJurisdiction,
  formatAddressSummary,
  getCityConfig,
  isSpecialWeredaZone,
  isWeredaRequiredForAddress,
  canonicalizeKebeleInput,
  normalizeLocationToken,
  normalizeWeredaComparisonToken,
  normalizeKebele,
} from '../lib/locations';
import {
  syncServerTimeOffset,
  getAccurateNowMs,
  getAccurateNow,
  getAccurateSubmissionDate,
  getEthiopiaDayKey,
  formatEthiopiaDate,
  formatEthiopiaShortDate,
  formatEthiopiaDayKeyDate,
  getEthiopiaDayKeyWeekday,
  formatEthiopiaTime,
  formatEthiopiaDateTime,
  formatEthiopiaCsvDateTime,
  formatEthiopiaCsvFileStamp,
  getEthiopiaWeekday,
  shiftEthiopiaDays,
  getEthiopiaMonthBounds,
  getEthiopiaDayStartMs,
  getEthiopiaDayEndMs,
  ETHIOPIA_OPERATIONAL_DAY_WINDOW_LABEL,
} from '../lib/serverTime';

const SystemDocumentation = React.lazy(() =>
  import('./SystemDocumentation').then((m) => ({ default: m.SystemDocumentation }))
);

// --- Sub-components ---

const SidebarItem = ({ icon: Icon, label, active, onClick, badge }: any) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center px-4 py-3 rounded-2xl transition-all duration-200 group relative font-semibold text-sm select-none",
      active 
        ? "bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-lg shadow-amber-600/30 border-l-4 border-amber-300" 
        : "text-slate-400 hover:text-white hover:bg-slate-900/90 active:scale-[0.98]"
    )}
  >
    <Icon className={cn("w-5 h-5 mr-3 transition-colors shrink-0", active ? "text-white" : "text-slate-400 group-hover:text-amber-400")} />
    <span className="flex-1 text-left tracking-wide truncate">{label}</span>
    {badge && (
      <span className="flex h-5 min-w-5 px-1.5 items-center justify-center rounded-full bg-rose-600 text-[11px] font-extrabold text-white shadow-sm ring-2 ring-slate-950 animate-pulse shrink-0">
        {badge}
      </span>
    )}
  </button>
);

const StatCard = ({ label, value, icon: Icon, color, subtext, onClick, active }: any) => {
  const interactiveClasses = onClick
    ? 'cursor-pointer hover:shadow-md hover:border-amber-400/70 active:scale-[0.99]'
    : 'hover:shadow-md hover:border-amber-400/50';
  const activeClasses = active ? 'ring-2 ring-amber-500/70 border-amber-400' : 'border-slate-200/90';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'w-full text-left bg-white p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border shadow-sm transition-all duration-200 group flex items-center justify-between gap-2',
          interactiveClasses,
          activeClasses
        )}
      >
        <div className="space-y-0.5 sm:space-y-1 min-w-0">
          <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider line-clamp-2 leading-tight">{label}</p>
          <p className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
          {subtext && <p className="text-[11px] text-slate-400 font-medium truncate">{subtext}</p>}
        </div>
        <div className={cn("w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform", color)}>
          <Icon className="w-5 h-5 sm:w-7 sm:h-7 text-white" />
        </div>
      </button>
    );
  }

  return (
    <div className={cn('bg-white p-4 sm:p-5 md:p-6 rounded-2xl sm:rounded-3xl border shadow-sm transition-all duration-200 group flex items-center justify-between gap-2', interactiveClasses, activeClasses)}>
      <div className="space-y-0.5 sm:space-y-1 min-w-0">
        <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider line-clamp-2 leading-tight">{label}</p>
        <p className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">{value}</p>
        {subtext && <p className="text-[11px] text-slate-400 font-medium truncate">{subtext}</p>}
      </div>
      <div className={cn("w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 shadow-md group-hover:scale-105 transition-transform", color)}>
        <Icon className="w-5 h-5 sm:w-7 sm:h-7 text-white" />
      </div>
    </div>
  );
};

const getGuestStayInfo = (report: any) => {
  const rawCheckIn = report?.checkInAt || report?.createdAt;
  const checkInDate = rawCheckIn ? new Date(rawCheckIn) : null;
  const hasValidCheckIn = checkInDate !== null && !Number.isNaN(checkInDate.getTime());
  const stayDays =
    typeof report?.stayDays === 'number' && report.stayDays >= 1 ? report.stayDays : null;

  let expectedCheckOutDate: Date | null = null;
  if (report?.expectedCheckOutAt) {
    const parsed = new Date(report.expectedCheckOutAt);
    if (!Number.isNaN(parsed.getTime())) expectedCheckOutDate = parsed;
  } else if (hasValidCheckIn && stayDays !== null) {
    expectedCheckOutDate = new Date(checkInDate!.getTime() + stayDays * 86400000);
  }

  let actualCheckOutDate: Date | null = null;
  if (report?.actualCheckOutAt) {
    const parsed = new Date(report.actualCheckOutAt);
    if (!Number.isNaN(parsed.getTime())) actualCheckOutDate = parsed;
  }

  const isCheckedOut = report?.stayStatus === 'checked_out';
  const isPresent = !isCheckedOut;
  const extendedDays = typeof report?.extendedDays === 'number' ? report.extendedDays : 0;
  const isExtended = report?.stayStatus === 'extended' || extendedDays > 0;
  const overdueMs =
    !isCheckedOut && expectedCheckOutDate !== null
      ? getAccurateNowMs() - expectedCheckOutDate.getTime()
      : 0;
  const isOverdue = overdueMs > 0;
  const overdueDays = isOverdue ? Math.floor(overdueMs / 86400000) : 0;
  const overdueHours = isOverdue ? Math.max(1, Math.floor(overdueMs / 3600000)) : 0;
  const overdueLabel = isOverdue
    ? overdueDays >= 1
      ? `ከ${overdueDays} ቀን በፊት አልፏል`
      : `ከ${overdueHours} ሰዓት በፊት አልፏል`
    : '';
  const isEarlyCheckOut =
    isCheckedOut &&
    (report?.checkOutType === 'early' ||
      (actualCheckOutDate !== null &&
        expectedCheckOutDate !== null &&
        actualCheckOutDate.getTime() < expectedCheckOutDate.getTime()));
  const isOverdueCheckOut = isCheckedOut && report?.checkOutType === 'overdue';

  let badgeText = stayDays ? `ሆቴሉ ውስጥ ያለ (${stayDays} ቀን)` : 'ሆቴሉ ውስጥ ያለ / Present';
  let badgeTone = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  let presenceLabel = 'ያለ / Present';

  if (isEarlyCheckOut) {
    badgeText = 'የለም · ቀድሞ ወጥቷል / Early Out';
    badgeTone = 'bg-slate-100 text-slate-600 border-slate-300';
    presenceLabel = 'የለም · ወጥቷል';
  } else if (isOverdueCheckOut) {
    badgeText = 'የለም · ቀኑ ካለፈ በኋላ ወጥቷል';
    badgeTone = 'bg-slate-100 text-slate-600 border-slate-300';
    presenceLabel = 'የለም · ወጥቷል';
  } else if (isCheckedOut) {
    badgeText = 'የለም · ወጥቷል / Left';
    badgeTone = 'bg-slate-100 text-slate-600 border-slate-300';
    presenceLabel = 'የለም · ወጥቷል';
  } else if (isOverdue) {
    badgeText = 'መውጫ ቀኑ አልፏል / Overdue';
    badgeTone = 'bg-rose-50 text-rose-700 border-rose-300';
    presenceLabel = 'ቀኑ አልፏል (ያልወጣ)';
  } else if (isExtended) {
    badgeText = `ያለ · ተራዝሟል (${stayDays ?? ''} ቀን)`;
    badgeTone = 'bg-amber-50 text-amber-800 border-amber-200';
    presenceLabel = 'ያለ (ተራዝሟል)';
  }

  return {
    checkInDate: hasValidCheckIn ? checkInDate : null,
    stayDays,
    extendedDays,
    expectedCheckOutDate,
    actualCheckOutDate,
    isCheckedOut,
    isPresent,
    isExtended,
    isOverdue,
    overdueDays,
    overdueHours,
    overdueLabel,
    isEarlyCheckOut,
    isOverdueCheckOut,
    presenceLabel,
    badgeText,
    badgeTone,
  };
};

const parseEthiopiaDayKeyToNoonUtc = (dayKey: string): number => {
  const parts = String(dayKey || '').split('-').map(Number);
  const [yy, mm, dd] = parts;
  if (!Number.isInteger(yy) || !Number.isInteger(mm) || !Number.isInteger(dd)) {
    return Date.now();
  }
  return Date.UTC(yy, mm - 1, dd, 12, 0, 0, 0);
};

const getEthiopiaDayUtcRange = (fromKey: string, toKey?: string) => {
  const fallback = getEthiopiaDayKey(getAccurateNow());
  const startKey = fromKey || toKey || fallback;
  const endKey = toKey || fromKey || fallback;
  const startMs = getEthiopiaDayStartMs(startKey);
  const endMs = getEthiopiaDayEndMs(endKey);
  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
  };
};

const enumerateCalendarDaysDescending = (
  startCandidate: Date,
  endDate: Date,
  maxDays = 365
) => {
  const endKey = getEthiopiaDayKey(endDate) || getEthiopiaDayKey(getAccurateNow());
  const startKey = getEthiopiaDayKey(startCandidate) || endKey;
  const endNoonMs = parseEthiopiaDayKeyToNoonUtc(endKey);
  const minAllowedMs = endNoonMs - (maxDays - 1) * 86400000;
  const rawStartMs = parseEthiopiaDayKeyToNoonUtc(startKey);
  const startNoonMs = rawStartMs < minAllowedMs ? minAllowedMs : rawStartMs;
  const effectiveStartMs = startNoonMs > endNoonMs ? endNoonMs : startNoonMs;

  const todayKey = endKey;
  const yesterdayKey = getEthiopiaDayKey(new Date(endNoonMs - 86400000));

  const days: { dateKey: string; displayDate: string; relativeLabel: string }[] = [];
  let cursorMs = endNoonMs;
  while (cursorMs >= effectiveStartMs) {
    const cursorDate = new Date(cursorMs);
    const dateKey = getEthiopiaDayKey(cursorDate);
    const relativeLabel =
      dateKey === todayKey
        ? 'ዛሬ / Today'
        : dateKey === yesterdayKey
          ? 'ትናንት / Yesterday'
          : getEthiopiaWeekday(cursorDate);
    days.push({
      dateKey,
      displayDate: formatEthiopiaDate(cursorDate),
      relativeLabel,
    });
    cursorMs -= 86400000;
  }
  return days;
};

const getReportTimestampMs = (report: any): number => {
  const raw = report?.createdAt || report?.checkInAt;
  if (!raw) return 0;
  if (typeof raw?.toMillis === 'function') return raw.toMillis();
  if (typeof raw?.seconds === 'number') return raw.seconds * 1000;
  const parsed = new Date(raw).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const compareReportsChronological = (
  a: any,
  b: any,
  order: 'desc' | 'asc' = 'desc'
): number => {
  const ta = getReportTimestampMs(a);
  const tb = getReportTimestampMs(b);
  if (ta !== tb) {
    return order === 'desc' ? tb - ta : ta - tb;
  }
  const idA = String(a?.id || '');
  const idB = String(b?.id || '');
  return order === 'desc' ? idB.localeCompare(idA) : idA.localeCompare(idB);
};

const PHOTO_CHECKED_STORAGE_KEY = 'begu_photo_checked_v1';

const loadPersistedPhotoCheckedSet = (): Set<string> => {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(PHOTO_CHECKED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
};

const persistPhotoCheckedId = (reportId: string) => {
  if (typeof window === 'undefined' || !reportId) return;
  try {
    const set = loadPersistedPhotoCheckedSet();
    if (set.has(reportId)) return;
    set.add(reportId);
    const trimmed = Array.from(set).slice(-4000);
    window.localStorage.setItem(PHOTO_CHECKED_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
};

const sanitizeStatKeyToken = (val: unknown): string =>
  String(val || '')
    .trim()
    .replace(/[.~*/[\]]+/g, '_');

const buildScopeStatKeys = (
  hotelAddress: Partial<StructuredAddress> | undefined | null,
  receptionistUid?: string
): string[] => {
  const keys = new Set<string>();
  const uidClean = sanitizeStatKeyToken(receptionistUid);
  if (uidClean) keys.add(`u:${uidClean}`);
  if (!hotelAddress || typeof hotelAddress !== 'object') return Array.from(keys);

  const z = sanitizeStatKeyToken(normalizeLocationToken(hotelAddress.zone));
  const c = sanitizeStatKeyToken(normalizeLocationToken(hotelAddress.city));
  const w = sanitizeStatKeyToken(normalizeWeredaComparisonToken(hotelAddress.wereda));
  const k = sanitizeStatKeyToken(normalizeKebele(hotelAddress.kebele));

  if (z) keys.add(`z:${z}`);
  if (c) keys.add(`c:${c}`);
  if (w) keys.add(`w:${c || z}|${w}`);
  if (k) keys.add(`k:${c || z}|${k}`);
  return Array.from(keys);
};

const getUserScopeStatKey = (profile: any, uid?: string): string => {
  if (!profile) return '';
  if (profile.role === 'receptionist') {
    const u = sanitizeStatKeyToken(uid);
    return u ? `u:${u}` : '';
  }
  const jur = profile.policeJurisdiction || profile.jurisdiction || {};
  const z = sanitizeStatKeyToken(normalizeLocationToken(jur.zone));
  const c = sanitizeStatKeyToken(normalizeLocationToken(jur.city));
  const w = sanitizeStatKeyToken(normalizeWeredaComparisonToken(jur.wereda));
  const k = sanitizeStatKeyToken(normalizeKebele(jur.kebele));
  if (profile.role === 'zone_police') return z ? `z:${z}` : '';
  if (profile.role === 'city_police') return c ? `c:${c}` : '';
  if (profile.role === 'wereda_police') return w ? `w:${c || z}|${w}` : c ? `c:${c}` : z ? `z:${z}` : '';
  if (profile.role === 'kebele_police') return k ? `k:${c || z}|${k}` : '';
  return '';
};

const computeSafeTailCursorId = (lastDocId: string, prevCursorId?: string): string => {
  if (!lastDocId) return prevCursorId || '';
  if (lastDocId.startsWith('zzz_')) {
    const parts = lastDocId.split('_');
    const tsMs = parts[1] ? parseInt(parts[1], 36) : NaN;
    if (Number.isFinite(tsMs) && tsMs > 1_800_000) {
      const safeId = `zzz_${(tsMs - 1_800_000).toString(36).padStart(9, '0')}`;
      if (prevCursorId && prevCursorId.startsWith('zzz_') && safeId < prevCursorId) {
        return prevCursorId;
      }
      return safeId;
    }
  }
  if (prevCursorId && prevCursorId.startsWith('zzz_') && !lastDocId.startsWith('zzz_')) {
    return prevCursorId;
  }
  return lastDocId;
};

const SAVED_DAILY_COUNTS_CACHE_KEY = 'begu_saved_daily_counts_v1';

const normalizeSearchPhoneDigits = (val: unknown): string => {
  const cleaned = String(val || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+251')) return `0${cleaned.slice(4)}`;
  if (cleaned.startsWith('251') && cleaned.length >= 11) return `0${cleaned.slice(3)}`;
  return cleaned.replace(/\+/g, '');
};

const buildReportSearchVariants = (rawQuery: string) => {
  const trimmed = rawQuery.trim();
  const compact = trimmed.replace(/[\s\-()]+/g, '');
  const phoneDigitsOnly = compact.replace(/^\+/, '');

  const phoneSet = new Set<string>();
  if (/^\+?\d{5,15}$/.test(compact)) {
    phoneSet.add(compact);
    if (trimmed !== compact) phoneSet.add(trimmed);
    if (/^0[79]\d{4,9}$/.test(phoneDigitsOnly)) {
      phoneSet.add(`+251${phoneDigitsOnly.slice(1)}`);
      phoneSet.add(`251${phoneDigitsOnly.slice(1)}`);
    } else if (/^251[79]\d{4,9}$/.test(phoneDigitsOnly)) {
      phoneSet.add(`0${phoneDigitsOnly.slice(3)}`);
      phoneSet.add(`+${phoneDigitsOnly}`);
    } else if (/^[79]\d{5,8}$/.test(phoneDigitsOnly)) {
      phoneSet.add(`0${phoneDigitsOnly}`);
      phoneSet.add(`+251${phoneDigitsOnly}`);
    }
  }

  const idSet = new Set<string>();
  if (trimmed.length >= 2) {
    idSet.add(trimmed);
    if (compact && compact !== trimmed) idSet.add(compact);
    const upper = trimmed.toUpperCase();
    const lower = trimmed.toLowerCase();
    if (upper !== trimmed) idSet.add(upper);
    if (lower !== trimmed) idSet.add(lower);
  }

  const namePrefixSet = new Set<string>();
  if (trimmed.length >= 2 && !/^\+?\d{6,}$/.test(compact)) {
    namePrefixSet.add(trimmed);
    const hasLatin = /[a-zA-Z]/.test(trimmed);
    if (hasLatin) {
      const titleCase = trimmed
        .split(/\s+/)
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
        .join(' ');
      namePrefixSet.add(titleCase);
      namePrefixSet.add(trimmed.toLowerCase());
      namePrefixSet.add(trimmed.toUpperCase());
    }
  }

  return {
    phoneVariants: Array.from(phoneSet).slice(0, 4),
    idVariants: Array.from(idSet).slice(0, 3),
    namePrefixes: Array.from(namePrefixSet).slice(0, 4),
  };
};

const reportMatchesSearchText = (report: any, rawQuery: string, addressSummary = ''): boolean => {
  const qLower = rawQuery.toLowerCase().trim();
  if (!qLower) return true;
  const haystack = [
    report?.guestName,
    report?.idNumber,
    report?.phoneNumber,
    report?.hotelName,
    report?.roomNumber,
    report?.origin,
    report?.id,
    addressSummary,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  if (haystack.includes(qLower)) return true;

  // Phone-format-agnostic fallback (e.g. "0911223344" matches "+251 911-223-344")
  const qDigits = normalizeSearchPhoneDigits(rawQuery);
  if (qDigits.length >= 5 && /^\d+$/.test(qDigits)) {
    const rDigits = normalizeSearchPhoneDigits(report?.phoneNumber);
    if (rDigits && rDigits.includes(qDigits)) return true;
    const rawIdCompact = String(report?.idNumber || '').replace(/[\s\-()]+/g, '').toLowerCase();
    if (rawIdCompact && rawIdCompact.includes(rawQuery.replace(/[\s\-()]+/g, '').toLowerCase())) {
      return true;
    }
  }
  return false;
};

// --- Main Dashboard ---

export const Dashboard: React.FC = () => {
  const { user, profile, explicitSignOut } = useAuth();
  const { config, saveLogo } = useSystemConfig();
  const [activeTab, setActiveTab] = useState('overview');
  const REPORTS_PAGE_SIZE = 50;
  const REPORTS_FETCH_LIMIT = 50;
  const [reports, setReports] = useState<any[]>([]);
  const reportPhotoMapRef = React.useRef<Map<string, string>>(new Map());
  const reportsMapRef = React.useRef<Map<string, any>>(new Map());
  const cacheMetaRef = React.useRef<{
    newestCreatedAt: string;
    lastStaySyncAt: string;
    fullSyncAt: number;
  }>({ newestCreatedAt: '', lastStaySyncAt: '', fullSyncAt: 0 });
  const activeScopeKeyRef = React.useRef<string>('');
  const [reportFeedMode, setReportFeedMode] = useState<'latest' | 'today' | 'all'>('today');
  const [hasMoreReports, setHasMoreReports] = useState(false);
  const [isLoadingMoreReports, setIsLoadingMoreReports] = useState(false);
  const [isLoadingAllReports, setIsLoadingAllReports] = useState(false);
  const [isTargetedSearching, setIsTargetedSearching] = useState(false);
  const [isSyncingScopedReports, setIsSyncingScopedReports] = useState(false);
  const [isFetchingDateFilter, setIsFetchingDateFilter] = useState(false);
  const [archiveSyncTrigger, setArchiveSyncTrigger] = useState(0);
  const [sparkQuotaNotice, setSparkQuotaNotice] = useState<string | null>(null);
  const targetedSearchCacheRef = React.useRef<Set<string>>(new Set());
  const oldestReportCursorRef = React.useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const hasLoadedMorePagesRef = React.useRef(false);
  const allArchiveMapRef = React.useRef<Map<string, any>>(new Map());
  const allArchiveLoadedRef = React.useRef(false);
  const archiveLoadingPromiseRef = React.useRef<Promise<void> | null>(null);
  const prevStatsTotalRef = React.useRef<number | null>(null);
  const deltaFetchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const regionalDeltaSyncRef = React.useRef<() => void>(() => {});
  const scopedRefreshRef = React.useRef<(trigger?: 'manual' | 'stats' | 'wake') => void>(() => {});
  const scopedUsersRefreshRef = React.useRef<(trigger?: 'manual' | 'auto') => void>(() => {});
  const lastWakeSyncAtRef = React.useRef<number>(0);
  const dailyStatsTotalRef = React.useRef<number | null>(null);
  const lastScopedStatsTotalRef = React.useRef<number | null>(null);
  const lastArchiveSyncTriggerHandledRef = React.useRef(0);
  const viewedOnceIdsRef = React.useRef<Set<string>>(new Set());
  const photoResolvedCheckedRef = React.useRef<Set<string>>(new Set());
  const fetchedDayKeysRef = React.useRef<
    Map<string, { statsTotalAtFetch: number | null; fetchedAt: number }>
  >(new Map());
  const fetchedDateRangesRef = React.useRef<Set<string>>(new Set());
  const complianceDayFetchInFlightRef = React.useRef<Set<string>>(new Set());
  const [dailyStatsDoc, setDailyStatsDoc] = useState<{
    totalReports: number;
    dailyCounts: Record<string, number>;
    lastDate: string;
    loaded: boolean;
  }>(() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SAVED_DAILY_COUNTS_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object' && parsed.dailyCounts) {
            return {
              totalReports: Number(parsed.totalReports || 0),
              dailyCounts: parsed.dailyCounts,
              lastDate: String(parsed.lastDate || ''),
              loaded: Object.keys(parsed.dailyCounts).length > 0,
            };
          }
        }
      } catch {
        // Ignore cache read error
      }
    }
    return { totalReports: 0, dailyCounts: {}, lastDate: '', loaded: false };
  });
  const [dailyCountsBackfillProgress, setDailyCountsBackfillProgress] = useState<{
    running: boolean;
    done: number;
    total: number;
    error: string | null;
  }>({ running: false, done: 0, total: 0, error: null });
  const [exactTotalCount, setExactTotalCount] = useState<number | null>(null);
  const exactTotalCountRef = React.useRef<number | null>(null);
  const contiguousTailCreatedAtRef = React.useRef<string>('');
  const totalCountVerifiedUidRef = React.useRef<string | null>(null);
  const scopedTailCursorIdsRef = React.useRef<Record<string, string>>({});
  const scopedArchiveCompleteRef = React.useRef<boolean>(false);
  const prevScopeStatCountRef = React.useRef<number | null>(null);
  const lastSyncedScopeStatCountRef = React.useRef<number | null>(null);
  const currentScopeStatCountRef = React.useRef<number | null>(null);
  const updateExactTotalCount = React.useCallback((count: number | null) => {
    if (count === null || !Number.isFinite(count) || count < 0) return;
    const clean = Math.floor(count);
    exactTotalCountRef.current = clean;
    setExactTotalCount(clean);
    if (typeof window !== 'undefined' && activeScopeKeyRef.current) {
      try {
        window.localStorage.setItem(`begu_exact_total_${activeScopeKeyRef.current}`, String(clean));
      } catch {
        // Ignore storage quota errors
      }
    }
  }, []);
  const [isSyncingStatsCounter, setIsSyncingStatsCounter] = useState(false);
  const statsBootstrapAttemptedRef = React.useRef(false);
  const isFlushingOutboxRef = React.useRef(false);
  const [isLoadingSelectedPhoto, setIsLoadingSelectedPhoto] = useState(false);
  const [reportPage, setReportPage] = useState(1);
  const [folderReportPage, setFolderReportPage] = useState(1);
  const [liveOverviewPage, setLiveOverviewPage] = useState(1);
  const reportsTableTopRef = React.useRef<HTMLDivElement | null>(null);
  const folderReportsTopRef = React.useRef<HTMLDivElement | null>(null);
  const liveReportsTopRef = React.useRef<HTMLDivElement | null>(null);
  const dailyCompliancePanelRef = React.useRef<HTMLDivElement | null>(null);
  const dailyBreakdownRef = React.useRef<HTMLDivElement | null>(null);
  const [wantedPersons, setWantedPersons] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [docsFullScreen, setDocsFullScreen] = useState(false);
  const {
    isFullscreen,
    isExpandedFallback,
    toggleFullscreen,
    exitFullscreen,
  } = useFullscreen();
  const [reportFormFullscreen, setReportFormFullscreen] = useState(false);
  const [reportDetailFullscreen, setReportDetailFullscreen] = useState(false);
  const [canGoBack, setCanGoBack] = useState(false);
  const selectTab = (tab: string) => {
    setActiveTab(tab);
    if (tab !== 'hotels') {
      setSelectedHotelFolder(null);
    }
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };
  const [showReportModal, setShowReportModal] = useState(false);
  const [showWantedModal, setShowWantedModal] = useState(false);
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportFormError, setReportFormError] = useState<string | null>(null);
  const [offlineQueuedNotice, setOfflineQueuedNotice] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [policeUsers, setPoliceUsers] = useState<any[]>([]);
  const [policeContacts, setPoliceContacts] = useState<any[]>([]);
  const [showPoliceContactPopover, setShowPoliceContactPopover] = useState(false);
  const [policeContactSearch, setPoliceContactSearch] = useState('');
  const policeContactPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const policeContactPanelRef = React.useRef<HTMLDivElement | null>(null);
  const syncedPoliceContactKeysRef = React.useRef<Record<string, string>>({});
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [preRegisteredList, setPreRegisteredList] = useState<any[]>([]);
  const [selectedHotelFolder, setSelectedHotelFolder] = useState<any>(null);
  const [selectedFolderDayFilter, setSelectedFolderDayFilter] = useState<string>('all');
  const [folderDailyStatusFilter, setFolderDailyStatusFilter] = useState<'all' | 'missed' | 'reported'>('all');
  const [showAllFolderDays, setShowAllFolderDays] = useState(false);
  const [currentDayKey, setCurrentDayKey] = useState(() => getEthiopiaDayKey(getAccurateNow()));
  const [dashboardDailyStatusFilter, setDashboardDailyStatusFilter] = useState<'all' | 'missed' | 'reported'>('all');
  const [selectedHotelCredentials, setSelectedHotelCredentials] = useState<any | null>(null);
  const [copiedPassword, setCopiedPassword] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'police' | 'receptionist' | 'pre_registered'>('all');
  const [reportSearchQuery, setReportSearchQuery] = useState('');
  const [arrivalDateRange, setArrivalDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [departureDateRange, setDepartureDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [reportStatusFilter, setReportStatusFilter] = useState<'all' | 'wanted' | 'clear' | 'unread'>('all');
  const [reportPresenceFilter, setReportPresenceFilter] = useState<'all' | 'present' | 'overdue' | 'left'>('all');
  const [folderPresenceFilter, setFolderPresenceFilter] = useState<'all' | 'present' | 'overdue' | 'left'>('all');
  const [overviewPresenceFilter, setOverviewPresenceFilter] = useState<'all' | 'present' | 'overdue' | 'left'>('present');
  const [updatingStayId, setUpdatingStayId] = useState<string | null>(null);
  const [confirmBulkOverdueScope, setConfirmBulkOverdueScope] = useState<'none' | 'overview' | 'reports' | 'folder'>('none');
  const [isBulkCheckingOutOverdue, setIsBulkCheckingOutOverdue] = useState(false);
  const [editingPasswordMode, setEditingPasswordMode] = useState(false);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [oldPasswordInput, setOldPasswordInput] = useState('');
  const [needsOldPasswordPrompt, setNeedsOldPasswordPrompt] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
  const [currentPwInput, setCurrentPwInput] = useState('');
  const [newOwnPwInput, setNewOwnPwInput] = useState('');
  const [confirmOwnPwInput, setConfirmOwnPwInput] = useState('');
  const [showOwnPw, setShowOwnPw] = useState(false);
  const [isUpdatingOwnPw, setIsUpdatingOwnPw] = useState(false);
  const [ownPwFeedback, setOwnPwFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showClearPasswordMap, setShowClearPasswordMap] = useState<Record<string, boolean>>({});
  const [hotelViewMode, setHotelViewMode] = useState<'list' | 'folders' | 'compliance_history'>('folders');
  const [complianceStore, setComplianceStore] = useState<ComplianceHistoryStore | null>(null);
  const [complianceSyncProgress, setComplianceSyncProgress] = useState<ComplianceSyncProgress>({
    isRunning: false,
    mode: 'idle',
    scannedInRun: 0,
    totalScanned: 0,
    daysCount: 0,
    error: null,
  });
  const complianceSyncRunIdRef = React.useRef(0);
  const complianceStoreRef = React.useRef<ComplianceHistoryStore | null>(null);
  const complianceAutoSyncKeyRef = React.useRef<string>('');
  const [hotelSearchQuery, setHotelSearchQuery] = useState('');
  const [hotelDailyFilter, setHotelDailyFilter] = useState<'all' | 'not_reported' | 'reported'>('all');
  const [overviewComplianceTab, setOverviewComplianceTab] = useState<'not_reported' | 'reported'>('not_reported');
  const [selectedComplianceDate, setSelectedComplianceDate] = useState<string>(() =>
    getEthiopiaDayKey(getAccurateNow())
  );
  const [isLoadingComplianceDate, setIsLoadingComplianceDate] = useState(false);
  const [complianceAreaFilter, setComplianceAreaFilter] = useState<{
    area: string;
    wereda: string;
    kebele: string;
  }>({ area: '', wereda: '', kebele: '' });
  const prevComplianceTodayKeyRef = React.useRef<string>(getEthiopiaDayKey(getAccurateNow()));
  const [isEditingHotelDetails, setIsEditingHotelDetails] = useState(false);
  const [isSavingHotelDetails, setIsSavingHotelDetails] = useState(false);
  const [hotelEditFeedback, setHotelEditFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hotelEditForm, setHotelEditForm] = useState<{
    hotelName: string;
    fullName: string;
    phoneNumber: string;
    username: string;
    email: string;
    password: string;
    hotelAddress: StructuredAddress;
  }>({
    hotelName: '',
    fullName: '',
    phoneNumber: '',
    username: '',
    email: '',
    password: '',
    hotelAddress: {
      region: REGION_NAME,
      locationType: 'city_admin',
      zone: '',
      city: 'አሶሳ ከተማ',
      wereda: '',
      kebele: '',
    },
  });
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoSuccess, setLogoSuccess] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const reportsCountRef = React.useRef(0);
  const isFirstLoad = React.useRef(true);
  const seenReportIdsRef = React.useRef<Set<string>>(new Set());
  const lastAlertUidRef = React.useRef<string | null>(null);
  const toastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [realtimeToast, setRealtimeToast] = useState<{ report: any; count: number } | null>(null);
  const [liveAlertReports, setLiveAlertReports] = useState<any[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessageRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [commsError, setCommsError] = useState<string | null>(null);
  const [messagesSubTab, setMessagesSubTab] = useState<'private' | 'announcements'>('private');
  const [selectedMessagePeerUid, setSelectedMessagePeerUid] = useState<string | null>(null);
  const [realtimeMsgToast, setRealtimeMsgToast] = useState<DirectMessageRecord | null>(null);
  const [showAnnouncementPopup, setShowAnnouncementPopup] = useState(false);
  const [showStrictWarningModal, setShowStrictWarningModal] = useState(true);
  const lastStrictWarningUidRef = React.useRef<string | null>(null);
  const [bannerAnnouncementDismissed, setBannerAnnouncementDismissed] = useState(false);
  const [acknowledgedAnnouncements, setAcknowledgedAnnouncements] = useState<Record<string, string>>({});
  const [nowTimestampMs, setNowTimestampMs] = useState(() => getAccurateNowMs());
  const [liveModalNowMs, setLiveModalNowMs] = useState(() => getAccurateNowMs());
  const seenDirectMsgIdsRef = React.useRef<Set<string>>(new Set());
  const isFirstMsgLoadRef = React.useRef(true);
  const seenAnnTokensRef = React.useRef<Set<string>>(new Set());
  const isFirstAnnLoadRef = React.useRef(true);
  const lastCommsUidRef = React.useRef<string | null>(null);
  const msgToastTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [userRegisterError, setUserRegisterError] = useState<string | null>(null);
  const [recentlyCreatedOfficer, setRecentlyCreatedOfficer] = useState<any | null>(null);
  const [chartRange, setChartRange] = useState<'7d' | '14d' | '30d'>('14d');
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [selectedDashboardDay, setSelectedDashboardDay] = useState<string>('all');
  const [dailyBreakdownTab, setDailyBreakdownTab] = useState<'all_guests' | 'wanted' | 'reported_hotels' | 'missed_hotels'>('all_guests');
  const [dailyBreakdownSearch, setDailyBreakdownSearch] = useState<string>('');
  const [dailySelectedHotelUid, setDailySelectedHotelUid] = useState<string>('all');
  const [showAllDashboardDays, setShowAllDashboardDays] = useState(false);
  const [showAllLiveRows, setShowAllLiveRows] = useState(false);
  const [reportSortOrder, setReportSortOrder] = useState<'desc' | 'asc'>('desc');
  const [extendDaysInput, setExtendDaysInput] = useState<number>(1);
  const [isUpdatingStay, setIsUpdatingStay] = useState(false);
  const [stayActionFeedback, setStayActionFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [userFormData, setUserFormData] = useState<{
    fullName: string;
    username: string;
    phoneNumber: string;
    email: string;
    password: string;
    role: 'kebele_police' | 'wereda_police' | 'city_police' | 'zone_police';
    jurisdiction: StructuredAddress;
  }>({
    fullName: '',
    username: '',
    phoneNumber: '',
    email: '',
    password: '',
    role: 'city_police',
    jurisdiction: {
      region: REGION_NAME,
      locationType: 'city_admin',
      zone: '',
      city: 'አሶሳ ከተማ',
      wereda: '',
      kebele: ''
    }
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.type.toLowerCase().includes('svg')) {
      alert('እባክዎ PNG፣ JPG ወይም WebP ፎቶ ብቻ ይምረጡ! / Please select a PNG, JPG, or WebP image.');
      e.target.value = '';
      return;
    }
    try {
      setLogoUploading(true);
      setLogoSuccess(false);

      // Read exact original image without ANY alteration, filter, or distortion
      const reader = new FileReader();
      reader.onload = async (event) => {
        const exactDataUrl = event.target?.result as string;
        if (exactDataUrl) {
          // Instantly save the exact original logo to Firestore & local storage
          await saveLogo(exactDataUrl, user?.email || 'admin');
        }
      };
      reader.readAsDataURL(file);

      // Also attempt background upload of the exact original file to Firebase Storage
      try {
        const storageRef = ref(storage, `system_logo/official_police_logo_${Date.now()}_${file.name}`);
        uploadBytes(storageRef, file).then(async (snap) => {
          const downloadUrl = await getDownloadURL(snap.ref);
          if (downloadUrl) {
            await saveLogo(downloadUrl, user?.email || 'admin');
          }
        }).catch((err) => {
          console.warn('Storage background upload:', err);
        });
      } catch (storageErr) {
        console.warn('Storage init fallback:', storageErr);
      }

      setLogoSuccess(true);
      setTimeout(() => setLogoSuccess(false), 4000);
    } catch (err: any) {
      console.error('Logo upload failed:', err);
      alert('ሎጎውን ማስገባት አልተቻለም: ' + (err.message || 'Error'));
    } finally {
      setLogoUploading(false);
      e.target.value = '';
    }
  };

  const handleRemoveLogo = async () => {
    if (!window.confirm('ይህንን ሎጎ ለማስወገድ እርግጠኛ ነዎት? / Are you sure you want to remove the logo?')) return;
    try {
      setLogoUploading(true);
      await saveLogo(null, user?.email || 'admin');
    } catch (err) {
      console.error(err);
    } finally {
      setLogoUploading(false);
    }
  };

  // Profile Edit State
  const [editProfileData, setEditProfileData] = useState<{
    fullName: string;
    phoneNumber: string;
    hotelName: string;
    hotelAddress: StructuredAddress;
    policeJurisdiction: StructuredAddress;
  }>({
    fullName: '',
    phoneNumber: '',
    hotelName: '',
    hotelAddress: { region: REGION_NAME, locationType: 'city_admin', city: 'አሶሳ ከተማ', zone: '', wereda: '', kebele: '' },
    policeJurisdiction: { region: REGION_NAME, locationType: 'city_admin', city: '', zone: '', wereda: '', kebele: '' }
  });

  useEffect(() => {
    if (profile) {
      const ha = profile.hotelAddress || {};
      const pj = profile.policeJurisdiction || {};
      setEditProfileData({
        fullName: profile.fullName || '',
        phoneNumber: profile.phoneNumber || '',
        hotelName: profile.hotelName || '',
        hotelAddress: {
          region: ha.region || REGION_NAME,
          locationType: ha.locationType || (ha.zone && !ha.city ? 'zone' : 'city_admin'),
          city: ha.city || '',
          zone: ha.zone || '',
          wereda: ha.wereda || '',
          kebele: ha.kebele || ''
        },
        policeJurisdiction: {
          region: pj.region || REGION_NAME,
          locationType: pj.locationType || (pj.zone && !pj.city ? 'zone' : 'city_admin'),
          city: pj.city || '',
          zone: pj.zone || '',
          wereda: pj.wereda || '',
          kebele: pj.kebele || ''
        }
      });
    }
  }, [profile]);

  useEffect(() => {
    if (!currentDayKey) return;
    const prev = prevComplianceTodayKeyRef.current;
    prevComplianceTodayKeyRef.current = currentDayKey;
    setSelectedComplianceDate((curr) => (!curr || curr === prev ? currentDayKey : curr));
  }, [currentDayKey]);

  const resolveReportPhoto = React.useCallback(async (report: any): Promise<string | null> => {
    if (!report) return null;
    if (isSafeImageSrc(report.idCardUrl)) return report.idCardUrl;
    const reportId = report.id;
    if (!reportId) return null;

    const memPhoto = reportPhotoMapRef.current.get(reportId);
    if (memPhoto && isSafeImageSrc(memPhoto)) return memPhoto;

    const idbPhoto = await getCachedReportPhoto(reportId);
    if (idbPhoto && isSafeImageSrc(idbPhoto)) {
      reportPhotoMapRef.current.set(reportId, idbPhoto);
      return idbPhoto;
    }

    // Never re-query Firestore for reports without deferred photo or already checked once
    if (
      !report._hasDeferredPhoto ||
      photoResolvedCheckedRef.current.has(reportId) ||
      loadPersistedPhotoCheckedSet().has(reportId)
    ) {
      return null;
    }
    if (!canRunOptionalReadSync(profile?.role)) {
      return null;
    }

    photoResolvedCheckedRef.current.add(reportId);
    persistPhotoCheckedId(reportId);
    try {
      const snap = await getDoc(doc(db, 'reports', reportId));
      markDocumentCountedOnce(`report::${reportId}`, profile?.role);
      const fetchedUrl = snap.exists() ? snap.data()?.idCardUrl : null;
      if (fetchedUrl && isSafeImageSrc(fetchedUrl)) {
        reportPhotoMapRef.current.set(reportId, fetchedUrl);
        void saveCachedReportPhoto(reportId, fetchedUrl);
        return fetchedUrl;
      }
    } catch {
      // Offline or unavailable
    }
    return null;
  }, [profile?.role]);

  const upsertLocalReportCache = React.useCallback(
    (reportId: string, patch: Record<string, any>, removedKeys?: string[]) => {
      if (!reportId) return;
      const existing = reportsMapRef.current.get(reportId);
      if (existing) {
        const updated = { ...existing, ...patch };
        if (removedKeys) {
          removedKeys.forEach((k) => {
            delete updated[k];
          });
        }
        reportsMapRef.current.set(reportId, updated);
      }

      setReports((prev) => {
        const idx = prev.findIndex((r) => r.id === reportId);
        if (idx === -1) return prev;
        const copy = [...prev];
        const updatedItem = { ...copy[idx], ...patch };
        if (removedKeys) {
          removedKeys.forEach((k) => {
            delete updatedItem[k];
          });
        }
        copy[idx] = updatedItem;
        if (activeScopeKeyRef.current) {
          const nowIso = new Date().toISOString();
          if (patch.stayUpdatedAt) {
            cacheMetaRef.current.lastStaySyncAt = patch.stayUpdatedAt;
          }
          saveCachedReportSnapshot(activeScopeKeyRef.current, {
            reports: copy,
            newestCreatedAt: cacheMetaRef.current.newestCreatedAt || copy[0]?.createdAt || nowIso,
            lastStaySyncAt: cacheMetaRef.current.lastStaySyncAt || nowIso,
            fullSyncAt: cacheMetaRef.current.fullSyncAt || Date.now(),
            contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
            exactTotalCount: exactTotalCountRef.current,
            archiveComplete:
              profile?.role === 'regional_police'
                ? allArchiveLoadedRef.current
                : scopedArchiveCompleteRef.current,
            scopedTailCursorIds: { ...scopedTailCursorIdsRef.current },
            scopeCountAtSync: lastSyncedScopeStatCountRef.current,
          });
        }
        return copy;
      });
    },
    []
  );

  const handleReadErrorSafely = React.useCallback(
    (error: unknown, op: OperationType, path: string | null) => {
      if (isQuotaExceededError(error)) {
        markServerReadQuotaPaused();
        setSparkQuotaNotice(
          'የዕለቱን 50,000 የሪድ ገደብ ለመጠበቅ ተጨማሪ ንባብ ለጊዜው ታግዷል። አዳዲስ ሪፖርቶች ግን ያለምንም ችግር ይገባሉ!'
        );
        return;
      }
      if (isTransientWriteError(error)) {
        return;
      }
      handleFirestoreError(error, op, path);
    },
    []
  );

  const flushPendingOutbox = React.useCallback(
    async (opts?: { ignorePause?: boolean }) => {
      const uid = user?.uid;
      if (!uid || isFlushingOutboxRef.current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      if (!opts?.ignorePause && isServerWriteQuotaPaused()) return;

      isFlushingOutboxRef.current = true;
      try {
        const pendingReports = await getPendingReportOutbox(uid);
        for (const item of [...pendingReports].reverse()) {
          if (typeof navigator !== 'undefined' && !navigator.onLine) break;
          if (!opts?.ignorePause && isServerWriteQuotaPaused()) break;
          try {
            let payloadToWrite = item.payload;
            if (!payloadToWrite?.idCardUrl) {
              const cachedPhoto =
                reportPhotoMapRef.current.get(item.id) ||
                (await getCachedReportPhoto(item.id)) ||
                '';
              if (cachedPhoto) {
                payloadToWrite = { ...payloadToWrite, idCardUrl: cachedPhoto };
              }
            }
            await setDoc(doc(db, 'reports', item.id), payloadToWrite);
            clearServerWriteQuotaPause();
            await removePendingReportOutbox(uid, item.id);
            upsertLocalReportCache(item.id, { _hasPendingWrites: false });
            if (claimStatsIncrementOnce(item.id)) {
              const scopeKeys = buildScopeStatKeys(
                payloadToWrite?.hotelAddress,
                payloadToWrite?.receptionistUid
              );
              const scopeCountsPatch: Record<string, any> = {};
              scopeKeys.forEach((k) => {
                scopeCountsPatch[k] = increment(1);
              });
              void setDoc(
                doc(db, 'stats', 'daily'),
                {
                  totalReports: increment(1),
                  lastDate: item.reportDateKey,
                  dailyCounts: { [item.reportDateKey]: increment(1) },
                  ...(scopeKeys.length > 0 ? { scopeCounts: scopeCountsPatch } : {}),
                  updatedAt: new Date().toISOString(),
                },
                { merge: true }
              ).catch(() => {
                releaseStatsIncrementClaim(item.id);
              });
            }
          } catch (err) {
            if (isQuotaExceededError(err)) {
              markServerWriteQuotaPaused(10 * 60 * 1000);
              break;
            }
            if (isTransientWriteError(err)) {
              markServerWriteQuotaPaused(45 * 1000);
              break;
            }
            console.error('Outbox report flush error:', err);
          }
        }

        const pendingStays = await getPendingStayUpdatesOutbox(uid);
        for (const stayItem of [...pendingStays].reverse()) {
          if (typeof navigator !== 'undefined' && !navigator.onLine) break;
          if (!opts?.ignorePause && isServerWriteQuotaPaused()) break;
          try {
            const firestoreFields: Record<string, any> = { ...stayItem.fields };
            if (Array.isArray(stayItem.deleteFields)) {
              stayItem.deleteFields.forEach((fieldKey) => {
                firestoreFields[fieldKey] = deleteField();
              });
            }
            await updateDoc(doc(db, 'reports', stayItem.reportId), firestoreFields);
            clearServerWriteQuotaPause();
            await removePendingStayUpdateOutbox(uid, stayItem.reportId);
          } catch (err) {
            if (isQuotaExceededError(err)) {
              markServerWriteQuotaPaused(10 * 60 * 1000);
              break;
            }
            if (isTransientWriteError(err)) {
              markServerWriteQuotaPaused(45 * 1000);
              break;
            }
            console.error('Outbox stay flush error:', err);
          }
        }
      } finally {
        isFlushingOutboxRef.current = false;
      }
    },
    [user?.uid, upsertLocalReportCache]
  );

  useEffect(() => {
    if (!user?.uid) return;
    const mountTimer = setTimeout(() => {
      void flushPendingOutbox();
    }, 2000);
    const onOnline = () => {
      void flushPendingOutbox({ ignorePause: true });
    };
    window.addEventListener('online', onOnline);
    const retryInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (!isServerWriteQuotaPaused()) {
        void flushPendingOutbox();
      }
    }, 60 * 1000);

    return () => {
      clearTimeout(mountTimer);
      clearInterval(retryInterval);
      window.removeEventListener('online', onOnline);
    };
  }, [user?.uid, flushPendingOutbox]);

  useEffect(() => {
    if (!selectedReport) {
      setIsLoadingSelectedPhoto(false);
      return;
    }
    if (isSafeImageSrc(selectedReport.idCardUrl)) {
      setIsLoadingSelectedPhoto(false);
      return;
    }
    const targetId = selectedReport.id;
    if (!targetId) return;

    const cachedMem = reportPhotoMapRef.current.get(targetId);
    if (cachedMem && isSafeImageSrc(cachedMem)) {
      setSelectedReport((prev: any) =>
        prev?.id === targetId ? { ...prev, idCardUrl: cachedMem } : prev
      );
      setIsLoadingSelectedPhoto(false);
      return;
    }

    let cancelled = false;
    setIsLoadingSelectedPhoto(true);
    resolveReportPhoto(selectedReport).then((url) => {
      if (cancelled) return;
      if (url) {
        setSelectedReport((prev: any) =>
          prev?.id === targetId ? { ...prev, idCardUrl: url } : prev
        );
      }
      setIsLoadingSelectedPhoto(false);
    });
    return () => {
      cancelled = true;
    };
  }, [selectedReport?.id, selectedReport?.idCardUrl, resolveReportPhoto]);

  useEffect(() => {
    if (selectedReport) {
      document.body.classList.add('report-open');
    } else {
      document.body.classList.remove('report-open');
    }
    return () => {
      document.body.classList.remove('report-open');
    };
  }, [selectedReport]);

  const handlePrintSingleReport = async (report: any) => {
    setStayActionFeedback(null);
    let resolvedPhoto = isSafeImageSrc(report?.idCardUrl) ? report.idCardUrl : null;
    if (!resolvedPhoto && report?.id) {
      resolvedPhoto = await resolveReportPhoto(report);
    }
    const hydratedReport = resolvedPhoto ? { ...report, idCardUrl: resolvedPhoto } : report;

    flushSync(() => {
      setSelectedReport(hydratedReport);
      document.body.classList.add('report-open');
    });
    if (profile?.role !== 'receptionist') {
      markAsRead(report.id);
    }
    const triggerPrint = () => {
      requestAnimationFrame(() => {
        window.print();
      });
    };
    if (isSafeImageSrc(hydratedReport.idCardUrl)) {
      const preload = new Image();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        triggerPrint();
      };
      preload.onload = finish;
      preload.onerror = finish;
      preload.src = hydratedReport.idCardUrl;
      if (preload.complete) {
        finish();
      } else {
        setTimeout(finish, 900);
      }
    } else {
      triggerPrint();
    }
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      setIsUploading(true);
      const updatePayload: Record<string, any> = {
        fullName: editProfileData.fullName.trim(),
        phoneNumber: editProfileData.phoneNumber.trim(),
        updatedAt: new Date().toISOString(),
      };
      if (profile?.role === 'receptionist') {
        const ha = editProfileData.hotelAddress;
        const normalizedKebele = canonicalizeKebeleInput(ha.kebele);
        if (isWeredaRequiredForAddress(ha) && !ha.wereda.trim()) {
          alert('እባክዎ ወረዳውን ይምረጡ ወይም ይጻፉ / Please select or enter the Wereda');
          return;
        }
        if (!normalizedKebele) {
          alert('እባክዎ ቀበሌውን ይምረጡ ወይም ይጻፉ / Please select or enter the Kebele');
          return;
        }
        updatePayload.hotelName = editProfileData.hotelName.trim();
        updatePayload.hotelAddress = {
          ...ha,
          wereda: ha.wereda.trim(),
          kebele: normalizedKebele,
        };
      }
      await updateDoc(doc(db, 'users', user.uid), updatePayload);
      if (
        profile?.role &&
        ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(profile.role)
      ) {
        const cleanName = editProfileData.fullName.trim().slice(0, 100) || profile.fullName || 'Police Officer';
        const cleanPhone = editProfileData.phoneNumber.trim().slice(0, 30);
        await setDoc(
          doc(db, 'police_contacts', user.uid),
          {
            uid: user.uid,
            fullName: cleanName,
            phoneNumber: cleanPhone,
            role: profile.role,
            policeJurisdiction: profile.policeJurisdiction || {},
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        ).catch((syncErr) => console.warn('police_contacts self-sync:', syncErr));
      }
      setIsEditingProfile(false);
    } catch (err) {
      console.error(err);
      alert("Failed to update profile");
    } finally {
      setIsUploading(false);
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnPwFeedback(null);
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      setOwnPwFeedback({
        type: 'error',
        text: 'እባክዎ መጀመሪያ በመለያዎ ይግቡ። / Please sign in first.',
      });
      return;
    }
    if (!currentPwInput) {
      setOwnPwFeedback({
        type: 'error',
        text: 'እባክዎ የአሁኑን የይለፍ ቃል ያስገቡ። / Please enter your current password.',
      });
      return;
    }
    if (newOwnPwInput.trim().length < 6) {
      setOwnPwFeedback({
        type: 'error',
        text: 'አዲሱ የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት። / New password must be at least 6 characters.',
      });
      return;
    }
    if (newOwnPwInput !== confirmOwnPwInput) {
      setOwnPwFeedback({
        type: 'error',
        text: 'አዲሱ የይለፍ ቃል እና ማረጋገጫው አይመሳሰሉም። / New passwords do not match.',
      });
      return;
    }
    if (newOwnPwInput === currentPwInput) {
      setOwnPwFeedback({
        type: 'error',
        text: 'አዲሱ የይለፍ ቃል ከአሁኑ መለየት አለበት። / New password must be different from current password.',
      });
      return;
    }
    try {
      setIsUpdatingOwnPw(true);
      const cred = EmailAuthProvider.credential(currentUser.email, currentPwInput);
      await reauthenticateWithCredential(currentUser, cred);
      await updatePassword(currentUser, newOwnPwInput);
      // Keep the user's chosen password synced in Firestore as requested so Regional Admin can assist if they call after forgetting it
      if (profile && !profile.isVirtual) {
        await updateDoc(doc(db, 'users', currentUser.uid), {
          password: newOwnPwInput,
          initialPassword: newOwnPwInput,
          updatedAt: new Date().toISOString(),
        }).catch(() => {});
      }
      setCurrentPwInput('');
      setNewOwnPwInput('');
      setConfirmOwnPwInput('');
      setOwnPwFeedback({
        type: 'success',
        text: 'የይለፍ ቃልዎ በተሳካ ሁኔታ ተቀይሯል! ከአሁን በኋላ በአዲሱ የይለፍ ቃልዎ ይግቡ። / Your password has been updated successfully.',
      });
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setOwnPwFeedback({
          type: 'error',
          text: 'ያስገቡት የአሁኑ የይለፍ ቃል የተሳሳተ ነው። / Current password is incorrect.',
        });
      } else if (code === 'auth/weak-password') {
        setOwnPwFeedback({
          type: 'error',
          text: 'የይለፍ ቃሉ ቢያንስ 6 ፊደላት መሆን አለበት። / Password must be at least 6 characters.',
        });
      } else if (code === 'auth/too-many-requests') {
        setOwnPwFeedback({
          type: 'error',
          text: 'ብዙ ሙከራ ተደርጓል። እባክዎ ትንሽ ቆይተው እንደገና ይሞክሩ። / Too many attempts. Please wait and try again.',
        });
      } else if (code === 'auth/requires-recent-login') {
        setOwnPwFeedback({
          type: 'error',
          text: 'ለደህንነት ሲባል እባክዎ ወጥተው እንደገና ይግቡና ይሞክሩ። / Please sign out and sign in again to change your password.',
        });
      } else {
        setOwnPwFeedback({
          type: 'error',
          text: 'የይለፍ ቃል መቀየር አልተቻለም። እባክዎ እንደገና ይሞክሩ። / Could not change password.',
        });
      }
    } finally {
      setIsUpdatingOwnPw(false);
    }
  };

  // Form State
  const [formData, setFormData] = useState({
    guestName: '',
    idNumber: '',
    phoneNumber: '',
    origin: '',
    purpose: '',
    nationality: '',
    roomNumber: '',
    stayDays: 1,
    idCardUrl: '',
    targetHotelUid: '',
    manualHotelName: ''
  });

  const [showSuccessToast, setShowSuccessToast] = useState(false);

  const scopedRegisteredHotels = React.useMemo(() => {
    const registered = allUsers
      .filter((u) => u.role === 'receptionist')
      .sort((a, b) =>
        (a.hotelName || a.fullName || '').localeCompare(b.hotelName || b.fullName || '', undefined, {
          sensitivity: 'base',
        })
      );
    if (profile?.role === 'regional_police') return registered;
    return registered.filter((h) =>
      doesAddressMatchJurisdiction(
        h.hotelAddress,
        profile?.role,
        profile?.policeJurisdiction || profile?.jurisdiction
      )
    );
  }, [allUsers, profile]);

  const matchedReceptionistPolice = React.useMemo(() => {
    if (profile?.role !== 'receptionist') {
      return { kebele: [] as any[], wereda: [] as any[], cityOrZone: [] as any[] };
    }
    const addr = profile?.hotelAddress;
    if (!addr) {
      return { kebele: [] as any[], wereda: [] as any[], cityOrZone: [] as any[] };
    }
    const sortByName = (list: any[]) =>
      [...list].sort((a, b) => (a.fullName || '').localeCompare(b.fullName || ''));
    const kebele = sortByName(
      policeContacts.filter(
        (c) =>
          c.role === 'kebele_police' &&
          doesAddressMatchJurisdiction(addr, 'kebele_police', c.policeJurisdiction)
      )
    );
    const wereda = sortByName(
      policeContacts.filter(
        (c) =>
          c.role === 'wereda_police' &&
          doesAddressMatchJurisdiction(addr, 'wereda_police', c.policeJurisdiction)
      )
    );
    const cityOrZone = sortByName(
      policeContacts.filter(
        (c) =>
          (c.role === 'city_police' &&
            doesAddressMatchJurisdiction(addr, 'city_police', c.policeJurisdiction)) ||
          (c.role === 'zone_police' &&
            doesAddressMatchJurisdiction(addr, 'zone_police', c.policeJurisdiction))
      )
    );
    return { kebele, wereda, cityOrZone };
  }, [profile, policeContacts]);

  const handleCopyPhoneNumber = React.useCallback((phone: string, copyId: string) => {
    const clean = (phone || '').trim();
    if (!clean) return;
    navigator.clipboard?.writeText(clean).catch(() => {});
    setCopiedField(`phone-${copyId}`);
    setTimeout(() => {
      setCopiedField((prev) => (prev === `phone-${copyId}` ? null : prev));
    }, 2200);
  }, []);

  useEffect(() => {
    if (!showPoliceContactPopover) return;
    const handleOutside = (event: Event) => {
      const target = event.target as Node;
      const inTrigger = policeContactPopoverRef.current?.contains(target);
      const inPanel = policeContactPanelRef.current?.contains(target);
      if (!inTrigger && !inPanel) {
        setShowPoliceContactPopover(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowPoliceContactPopover(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [showPoliceContactPopover]);

  useEffect(() => {
    let active = true;
    const syncDayKey = () => {
      const now = getAccurateNow();
      const next = getEthiopiaDayKey(now);
      setCurrentDayKey((prev) => (prev === next ? prev : next));
      setNowTimestampMs(now.getTime());
    };
    syncServerTimeOffset(true).then(() => {
      if (active) syncDayKey();
    });
    const interval = setInterval(() => {
      syncServerTimeOffset(false).then(() => {
        if (active) syncDayKey();
      });
    }, 60000);
    window.addEventListener('focus', syncDayKey);
    document.addEventListener('visibilitychange', syncDayKey);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', syncDayKey);
      document.removeEventListener('visibilitychange', syncDayKey);
    };
  }, []);

  useEffect(() => {
    if (!showReportModal) return;
    setLiveModalNowMs(getAccurateNowMs());
    syncServerTimeOffset(true).then(() => {
      setLiveModalNowMs(getAccurateNowMs());
    });
    const timer = setInterval(() => {
      setLiveModalNowMs(getAccurateNowMs());
    }, 1000);
    return () => clearInterval(timer);
  }, [showReportModal]);

  useEffect(() => {
    setReportPage(1);
  }, [
    reportSearchQuery,
    arrivalDateRange.from,
    arrivalDateRange.to,
    departureDateRange.from,
    departureDateRange.to,
    reportStatusFilter,
    reportPresenceFilter,
    reportSortOrder,
  ]);

  useEffect(() => {
    setFolderReportPage(1);
  }, [
    selectedHotelFolder?.uid,
    selectedHotelFolder?.id,
    selectedFolderDayFilter,
    folderPresenceFilter,
  ]);

  useEffect(() => {
    setLiveOverviewPage(1);
  }, [selectedDashboardDay, showAllLiveRows]);

  const getPaginationSequence = (
    currentPage: number,
    totalPages: number
  ): (number | 'left-ellipsis' | 'right-ellipsis')[] => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages: (number | 'left-ellipsis' | 'right-ellipsis')[] = [1];
    const effectiveStart =
      currentPage <= 3
        ? 2
        : currentPage >= totalPages - 2
          ? Math.max(2, totalPages - 3)
          : currentPage - 1;
    const effectiveEnd =
      currentPage <= 3
        ? Math.min(totalPages - 1, 4)
        : currentPage >= totalPages - 2
          ? totalPages - 1
          : currentPage + 1;

    if (effectiveStart > 2) {
      pages.push('left-ellipsis');
    }

    for (let p = effectiveStart; p <= effectiveEnd; p++) {
      pages.push(p);
    }

    if (effectiveEnd < totalPages - 1) {
      pages.push('right-ellipsis');
    }

    pages.push(totalPages);
    return pages;
  };

  const renderPaginationBar = ({
    currentPage,
    totalItems,
    pageSize = REPORTS_PAGE_SIZE,
    onPageChange,
    scrollTargetRef,
    extraAction,
  }: {
    currentPage: number;
    totalItems: number;
    pageSize?: number;
    onPageChange: (nextPage: number) => void;
    scrollTargetRef?: React.RefObject<HTMLDivElement | null>;
    extraAction?: React.ReactNode;
  }) => {
    if (totalItems === 0) return null;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const startItem = (safePage - 1) * pageSize + 1;
    const endItem = Math.min(totalItems, safePage * pageSize);
    const sequence = getPaginationSequence(safePage, totalPages);

    const handleSelectPage = (nextPage: number) => {
      const clamped = Math.min(Math.max(1, nextPage), totalPages);
      if (clamped === safePage) return;
      onPageChange(clamped);
      if (scrollTargetRef?.current) {
        requestAnimationFrame(() => {
          scrollTargetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    };

    return (
      <div className="px-3 sm:px-4 py-3 border-t border-slate-200/80 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-slate-600 tabular-nums">
          <span className="font-bold text-slate-800">
            ከ {startItem} - {endItem}
          </span>
          <span className="text-slate-400">/</span>
          <span>ጠቅላላ {totalItems} ሪፖርቶች</span>
          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700">
            ገጽ {safePage} ከ {totalPages} (50 በገጽ)
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => handleSelectPage(safePage - 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-amber-50 hover:border-amber-300 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>ቀዳሚ</span>
          </button>

          {sequence.map((entry, idx) =>
            typeof entry === 'number' ? (
              <button
                key={entry}
                type="button"
                onClick={() => handleSelectPage(entry)}
                aria-current={entry === safePage ? 'page' : undefined}
                title={`ገጽ ${entry} (${(entry - 1) * pageSize + 1} - ${Math.min(totalItems, entry * pageSize)})`}
                className={cn(
                  'min-w-8 h-8 px-2 rounded-lg text-xs font-bold tabular-nums border transition cursor-pointer',
                  entry === safePage
                    ? 'bg-slate-900 text-amber-300 border-slate-900 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300'
                )}
              >
                {entry}
              </button>
            ) : (
              <span key={`${entry}-${idx}`} className="px-1 text-slate-400 font-bold select-none">
                …
              </span>
            )
          )}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => handleSelectPage(safePage + 1)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-amber-50 hover:border-amber-300 disabled:opacity-40 disabled:pointer-events-none transition cursor-pointer"
          >
            <span>ቀጣይ</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          {extraAction}
        </div>
      </div>
    );
  };

  // --- Unified Browser/Mobile History & In-App Back Navigation ---
  type DashboardNavSnapshot = {
    activeTab: string;
    selectedHotelFolder: any | null;
    selectedReport: any | null;
    showReportModal: boolean;
    showUserModal: boolean;
    showWantedModal: boolean;
    selectedHotelCredentials: any | null;
    enlargedImage: string | null;
    docsFullScreen: boolean;
    mobileMenuOpen: boolean;
  };

  const getNavSnapshotKey = (s: DashboardNavSnapshot) =>
    JSON.stringify([
      s.activeTab,
      s.selectedHotelFolder ? (s.selectedHotelFolder.uid || s.selectedHotelFolder.id || 'folder') : null,
      s.selectedReport ? (s.selectedReport.id || 'report') : null,
      s.showReportModal,
      s.showUserModal,
      s.showWantedModal,
      s.selectedHotelCredentials ? (s.selectedHotelCredentials.uid || s.selectedHotelCredentials.id || 'creds') : null,
      s.enlargedImage || null,
      s.docsFullScreen,
      s.mobileMenuOpen,
    ]);

  const navStackRef = React.useRef<DashboardNavSnapshot[]>([]);
  const navIdxRef = React.useRef<number>(0);
  const isRestoringNavRef = React.useRef<boolean>(false);
  const hasInitNavRef = React.useRef<boolean>(false);
  const reportsRef = React.useRef<any[]>(reports);
  reportsRef.current = reports;
  const allUsersRef = React.useRef<any[]>(allUsers);
  allUsersRef.current = allUsers;

  const isMobileViewport = typeof window !== 'undefined' ? window.innerWidth < 1024 : false;
  const currentNavSnapshot: DashboardNavSnapshot = {
    activeTab,
    selectedHotelFolder,
    selectedReport,
    showReportModal,
    showUserModal,
    showWantedModal,
    selectedHotelCredentials,
    enlargedImage,
    docsFullScreen,
    mobileMenuOpen: isMobileViewport ? isSidebarOpen : false,
  };
  const currentNavKey = getNavSnapshotKey(currentNavSnapshot);

  const applyNavSnapshot = React.useCallback((snap: DashboardNavSnapshot) => {
    isRestoringNavRef.current = true;
    setActiveTab(snap.activeTab);

    if (snap.selectedHotelFolder) {
      const fUid = snap.selectedHotelFolder.uid || snap.selectedHotelFolder.id;
      const freshFolder = allUsersRef.current.find((u) => (u.uid || u.id) === fUid);
      setSelectedHotelFolder(freshFolder || snap.selectedHotelFolder);
    } else {
      setSelectedHotelFolder(null);
      setSelectedFolderDayFilter('all');
      setFolderDailyStatusFilter('all');
      setShowAllFolderDays(false);
      setFolderPresenceFilter('all');
    }

    if (snap.selectedReport) {
      const freshReport = reportsRef.current.find((r) => r.id === snap.selectedReport.id);
      setSelectedReport(freshReport || snap.selectedReport);
    } else {
      setSelectedReport(null);
    }

    setShowReportModal(snap.showReportModal);
    if (!snap.showReportModal) setReportFormError(null);

    setShowUserModal(snap.showUserModal);
    if (!snap.showUserModal) setUserRegisterError(null);

    setShowWantedModal(snap.showWantedModal);

    if (snap.selectedHotelCredentials) {
      const cUid = snap.selectedHotelCredentials.uid || snap.selectedHotelCredentials.id;
      const freshCreds = allUsersRef.current.find((u) => (u.uid || u.id) === cUid);
      setSelectedHotelCredentials(freshCreds || snap.selectedHotelCredentials);
    } else {
      setSelectedHotelCredentials(null);
      setEditingPasswordMode(false);
      setNewPasswordInput('');
      setOldPasswordInput('');
      setNeedsOldPasswordPrompt(false);
      setIsEditingHotelDetails(false);
      setHotelEditFeedback(null);
    }

    setEnlargedImage(snap.enlargedImage);
    setDocsFullScreen(snap.docsFullScreen);

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(snap.mobileMenuOpen);
    }
  }, []);

  const safeHistoryReplace = React.useCallback((state: unknown) => {
    try {
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState(state, '');
      }
    } catch {
      // Ignore history API limits in embedded frames
    }
  }, []);

  const safeHistoryPush = React.useCallback((state: unknown) => {
    try {
      if (typeof window !== 'undefined' && window.history?.pushState) {
        window.history.pushState(state, '');
      }
    } catch {
      // Ignore history API limits in embedded frames
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!hasInitNavRef.current) {
      hasInitNavRef.current = true;
      navStackRef.current = [currentNavSnapshot];
      navIdxRef.current = 0;
      safeHistoryReplace({ __beguApp: 'dashboard', __beguIdx: 0 });
      setCanGoBack(false);
      return;
    }

    if (isRestoringNavRef.current) {
      isRestoringNavRef.current = false;
      const hasOpenLayer =
        currentNavSnapshot.activeTab !== 'overview' ||
        !!currentNavSnapshot.selectedHotelFolder ||
        !!currentNavSnapshot.selectedReport ||
        currentNavSnapshot.showReportModal ||
        currentNavSnapshot.showUserModal ||
        currentNavSnapshot.showWantedModal ||
        !!currentNavSnapshot.selectedHotelCredentials ||
        !!currentNavSnapshot.enlargedImage ||
        currentNavSnapshot.docsFullScreen;
      setCanGoBack(navIdxRef.current > 0 || hasOpenLayer);
      return;
    }

    const prevSnap = navStackRef.current[navIdxRef.current];
    if (!prevSnap || getNavSnapshotKey(prevSnap) === currentNavKey) {
      return;
    }

    // If closing the mobile sidebar while navigating to a tab/modal, replace the transient menu entry
    if (
      prevSnap.mobileMenuOpen &&
      !currentNavSnapshot.mobileMenuOpen &&
      (prevSnap.activeTab !== currentNavSnapshot.activeTab ||
        prevSnap.selectedHotelFolder !== currentNavSnapshot.selectedHotelFolder ||
        prevSnap.showReportModal !== currentNavSnapshot.showReportModal)
    ) {
      navStackRef.current[navIdxRef.current] = currentNavSnapshot;
      safeHistoryReplace({ __beguApp: 'dashboard', __beguIdx: navIdxRef.current });
    } else {
      // Detect if an overlay was closed directly without popping (e.g. direct setter)
      const closedOverlayDirectly =
        (prevSnap.enlargedImage && !currentNavSnapshot.enlargedImage) ||
        (prevSnap.selectedReport && !currentNavSnapshot.selectedReport) ||
        (prevSnap.showReportModal && !currentNavSnapshot.showReportModal) ||
        (prevSnap.showUserModal && !currentNavSnapshot.showUserModal) ||
        (prevSnap.showWantedModal && !currentNavSnapshot.showWantedModal) ||
        (prevSnap.selectedHotelCredentials && !currentNavSnapshot.selectedHotelCredentials) ||
        (prevSnap.docsFullScreen && !currentNavSnapshot.docsFullScreen) ||
        (prevSnap.mobileMenuOpen && !currentNavSnapshot.mobileMenuOpen);

      if (closedOverlayDirectly && navIdxRef.current > 0) {
        navStackRef.current[navIdxRef.current] = currentNavSnapshot;
        safeHistoryReplace({ __beguApp: 'dashboard', __beguIdx: navIdxRef.current });
      } else {
        navStackRef.current = navStackRef.current.slice(0, navIdxRef.current + 1);
        navStackRef.current.push(currentNavSnapshot);
        navIdxRef.current = navStackRef.current.length - 1;
        safeHistoryPush({ __beguApp: 'dashboard', __beguIdx: navIdxRef.current });
      }
    }

    const hasOpenLayer =
      currentNavSnapshot.activeTab !== 'overview' ||
      !!currentNavSnapshot.selectedHotelFolder ||
      !!currentNavSnapshot.selectedReport ||
      currentNavSnapshot.showReportModal ||
      currentNavSnapshot.showUserModal ||
      currentNavSnapshot.showWantedModal ||
      !!currentNavSnapshot.selectedHotelCredentials ||
      !!currentNavSnapshot.enlargedImage ||
      currentNavSnapshot.docsFullScreen;
    setCanGoBack(navIdxRef.current > 0 || hasOpenLayer);
  }, [currentNavKey, safeHistoryPush, safeHistoryReplace]);

  const handleGoBack = React.useCallback(() => {
    if (navIdxRef.current > 0) {
      const prevIdx = navIdxRef.current - 1;
      const prevSnap = navStackRef.current[prevIdx];
      if (prevSnap) {
        navIdxRef.current = prevIdx;
        applyNavSnapshot(prevSnap);
        safeHistoryReplace({ __beguApp: 'dashboard', __beguIdx: prevIdx });
        return;
      }
    }
    // Fallback if at root depth while a view/overlay is active
    if (enlargedImage) {
      setEnlargedImage(null);
    } else if (selectedReport) {
      setSelectedReport(null);
    } else if (showReportModal) {
      setShowReportModal(false);
      setReportFormError(null);
    } else if (showUserModal) {
      setShowUserModal(false);
      setUserRegisterError(null);
    } else if (showWantedModal) {
      setShowWantedModal(false);
    } else if (selectedHotelCredentials) {
      setSelectedHotelCredentials(null);
      setEditingPasswordMode(false);
      setNewPasswordInput('');
      setOldPasswordInput('');
      setNeedsOldPasswordPrompt(false);
      setIsEditingHotelDetails(false);
      setHotelEditFeedback(null);
    } else if (docsFullScreen) {
      setDocsFullScreen(false);
    } else if (typeof window !== 'undefined' && window.innerWidth < 1024 && isSidebarOpen) {
      setIsSidebarOpen(false);
    } else if (selectedHotelFolder) {
      setSelectedHotelFolder(null);
      setSelectedFolderDayFilter('all');
      setFolderDailyStatusFilter('all');
      setShowAllFolderDays(false);
      setFolderPresenceFilter('all');
    } else if (activeTab !== 'overview') {
      setActiveTab('overview');
    }
  }, [
    applyNavSnapshot,
    enlargedImage,
    selectedReport,
    showReportModal,
    showUserModal,
    showWantedModal,
    selectedHotelCredentials,
    docsFullScreen,
    isSidebarOpen,
    selectedHotelFolder,
    activeTab,
  ]);

  const closeTopOverlay = React.useCallback(
    (
      target:
        | 'enlargedImage'
        | 'selectedReport'
        | 'showReportModal'
        | 'showUserModal'
        | 'showWantedModal'
        | 'selectedHotelCredentials'
        | 'docsFullScreen'
        | 'mobileMenu',
      fallbackClose: () => void
    ) => {
      const curIdx = navIdxRef.current;
      if (curIdx > 0) {
        const prevIdx = curIdx - 1;
        const prevSnap = navStackRef.current[prevIdx];
        const wouldCloseTarget =
          (target === 'enlargedImage' && !prevSnap.enlargedImage) ||
          (target === 'selectedReport' && !prevSnap.selectedReport) ||
          (target === 'showReportModal' && !prevSnap.showReportModal) ||
          (target === 'showUserModal' && !prevSnap.showUserModal) ||
          (target === 'showWantedModal' && !prevSnap.showWantedModal) ||
          (target === 'selectedHotelCredentials' && !prevSnap.selectedHotelCredentials) ||
          (target === 'docsFullScreen' && !prevSnap.docsFullScreen) ||
          (target === 'mobileMenu' && !prevSnap.mobileMenuOpen);
        if (wouldCloseTarget) {
          navIdxRef.current = prevIdx;
          applyNavSnapshot(prevSnap);
          safeHistoryReplace({ __beguApp: 'dashboard', __beguIdx: prevIdx });
          return;
        }
      }
      fallbackClose();
    },
    [applyNavSnapshot, safeHistoryReplace]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state && state.__beguApp === 'dashboard' && typeof state.__beguIdx === 'number') {
        let targetIdx = state.__beguIdx;
        if (targetIdx >= navIdxRef.current && navIdxRef.current > 0) {
          targetIdx = navIdxRef.current - 1;
        }
        const target = navStackRef.current[targetIdx];
        if (target) {
          navIdxRef.current = targetIdx;
          applyNavSnapshot(target);
          return;
        }
      }
      // If browser stepped past an untracked state while we still have internal stack, pop internally
      if (navIdxRef.current > 0) {
        navIdxRef.current -= 1;
        const fallbackSnap = navStackRef.current[navIdxRef.current];
        if (fallbackSnap) {
          applyNavSnapshot(fallbackSnap);
          safeHistoryPush({ __beguApp: 'dashboard', __beguIdx: navIdxRef.current });
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyNavSnapshot, safeHistoryPush]);

  useEffect(() => {
    if (isExpandedFallback) {
      setIsSidebarOpen(false);
    }
  }, [isExpandedFallback]);

  useEffect(() => {
    if (!showReportModal) setReportFormFullscreen(false);
  }, [showReportModal]);

  useEffect(() => {
    if (!selectedReport) setReportDetailFullscreen(false);
  }, [selectedReport]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const hasAnyOverlay =
        !!enlargedImage ||
        !!selectedReport ||
        showReportModal ||
        showUserModal ||
        showWantedModal ||
        !!selectedHotelCredentials ||
        docsFullScreen ||
        (window.innerWidth < 1024 && isSidebarOpen);
      if (hasAnyOverlay) {
        handleGoBack();
      } else if (isExpandedFallback) {
        exitFullscreen();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    enlargedImage,
    selectedReport,
    showReportModal,
    showUserModal,
    showWantedModal,
    selectedHotelCredentials,
    docsFullScreen,
    isSidebarOpen,
    isExpandedFallback,
    exitFullscreen,
    handleGoBack,
  ]);

  const complianceAreaOptions = React.useMemo(() => {
    const areaMap = new Map<string, string>();
    const weredaMap = new Map<string, string>();
    const kebeleMap = new Map<string, string>();
    const selectedAreaNorm = normalizeLocationToken(complianceAreaFilter.area);
    const selectedWeredaNorm = normalizeLocationToken(complianceAreaFilter.wereda);

    scopedRegisteredHotels.forEach((h) => {
      const addr = h?.hotelAddress;
      if (!addr) return;
      const rawArea = String(addr.city || addr.zone || '').trim();
      const areaNorm = normalizeLocationToken(rawArea);
      if (rawArea && areaNorm && !areaMap.has(areaNorm)) {
        areaMap.set(areaNorm, rawArea);
      }
      if (selectedAreaNorm && areaNorm !== selectedAreaNorm) return;

      const rawWereda = String(addr.wereda || '').trim();
      const weredaNorm = normalizeLocationToken(rawWereda);
      if (rawWereda && weredaNorm && !weredaMap.has(weredaNorm)) {
        weredaMap.set(weredaNorm, rawWereda);
      }
      if (selectedWeredaNorm && weredaNorm !== selectedWeredaNorm) return;

      const rawKebele = String(addr.kebele || '').trim();
      const kebeleNorm = normalizeKebele(rawKebele);
      if (rawKebele && kebeleNorm && !kebeleMap.has(kebeleNorm)) {
        kebeleMap.set(kebeleNorm, canonicalizeKebeleInput(rawKebele) || rawKebele);
      }
    });

    const sortOpts = (m: Map<string, string>) =>
      Array.from(m.entries())
        .map(([value, label]) => ({ value, label }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));

    return {
      areas: sortOpts(areaMap),
      weredas: sortOpts(weredaMap),
      kebeles: sortOpts(kebeleMap),
    };
  }, [scopedRegisteredHotels, complianceAreaFilter.area, complianceAreaFilter.wereda]);

  const matchesComplianceArea = React.useCallback(
    (addr: any): boolean => {
      if (!complianceAreaFilter.area && !complianceAreaFilter.wereda && !complianceAreaFilter.kebele) {
        return true;
      }
      if (!addr) return false;
      if (complianceAreaFilter.area) {
        const hArea = normalizeLocationToken(addr.city || addr.zone || '');
        if (hArea !== complianceAreaFilter.area) return false;
      }
      if (complianceAreaFilter.wereda) {
        const hWereda = normalizeLocationToken(addr.wereda || '');
        if (hWereda !== complianceAreaFilter.wereda) return false;
      }
      if (complianceAreaFilter.kebele) {
        const hKebele = normalizeKebele(addr.kebele || '');
        if (hKebele !== complianceAreaFilter.kebele) return false;
      }
      return true;
    },
    [complianceAreaFilter]
  );

  const hotelCompliance = React.useMemo(() => {
    const todayDate = getAccurateNow();
    const todayKey = currentDayKey || getEthiopiaDayKey(todayDate);
    const yesterdayKey = getEthiopiaDayKey(
      new Date(parseEthiopiaDayKeyToNoonUtc(todayKey) - 86400000)
    );
    const selectedDateKey =
      selectedComplianceDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedComplianceDate) && selectedComplianceDate <= todayKey
        ? selectedComplianceDate
        : todayKey;

    const reportsByUid = new Map<string, any[]>();
    reports.forEach((r) => {
      if (!r.receptionistUid) return;
      const list = reportsByUid.get(r.receptionistUid) || [];
      list.push(r);
      reportsByUid.set(r.receptionistUid, list);
    });

    const entries = scopedRegisteredHotels.map((hotel) => {
      const uid = hotel.uid || hotel.id;
      const hotelReports = (reportsByUid.get(uid) || [])
        .slice()
        .sort((a, b) => compareReportsChronological(a, b, 'desc'));

      let todayCount = 0;
      let earliestMs = Infinity;
      let createdDayKey = '';
      if (hotel.createdAt) {
        const createdMs = new Date(hotel.createdAt).getTime();
        if (!Number.isNaN(createdMs)) {
          earliestMs = Math.min(earliestMs, createdMs);
          createdDayKey = getEthiopiaDayKey(new Date(createdMs));
        }
      }

      const dayMap = new Map<
        string,
        {
          dateKey: string;
          displayDate: string;
          relativeLabel: string;
          count: number;
          wantedCount: number;
          reports: any[];
          lastSubmittedTime: string;
        }
      >();

      hotelReports.forEach((r) => {
        const parsed = r.createdAt ? new Date(r.createdAt) : null;
        if (!parsed || Number.isNaN(parsed.getTime())) return;
        earliestMs = Math.min(earliestMs, parsed.getTime());
        const dKey = getEthiopiaDayKey(parsed);
        const existing = dayMap.get(dKey);
        if (existing) {
          existing.count += 1;
          if (r.isWantedMatch) existing.wantedCount += 1;
          existing.reports.push(r);
        } else {
          dayMap.set(dKey, {
            dateKey: dKey,
            displayDate: formatEthiopiaDayKeyDate(dKey),
            relativeLabel: getEthiopiaDayKeyWeekday(dKey),
            count: 1,
            wantedCount: r.isWantedMatch ? 1 : 0,
            reports: [r],
            lastSubmittedTime: formatEthiopiaTime(parsed),
          });
        }
      });

      // Merge verified zero-truncation complianceStore buckets (exempt from 50k read cap)
      const hotelName = hotel.hotelName || hotel.fullName || '';
      if (complianceStore?.days) {
        if (complianceStore.earliestCreatedAt) {
          const storeEarliestMs = new Date(complianceStore.earliestCreatedAt).getTime();
          if (!Number.isNaN(storeEarliestMs)) {
            earliestMs = Math.min(earliestMs, storeEarliestMs);
          }
        }
        for (const [dKey, bucket] of Object.entries(complianceStore.days)) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(dKey) || dKey > todayKey) continue;
          const resolved = resolveHotelDayCompliance(bucket, uid, hotelName);
          if (resolved.count <= 0) continue;
          const dMs = parseEthiopiaDayKeyToNoonUtc(dKey);
          if (!Number.isNaN(dMs)) {
            earliestMs = Math.min(earliestMs, dMs);
          }
          const existing = dayMap.get(dKey);
          if (existing) {
            existing.count = Math.max(existing.count, resolved.count);
            if (!existing.lastSubmittedTime && resolved.lastSubmittedTime) {
              existing.lastSubmittedTime = resolved.lastSubmittedTime;
            }
          } else {
            dayMap.set(dKey, {
              dateKey: dKey,
              displayDate: formatEthiopiaDayKeyDate(dKey),
              relativeLabel: getEthiopiaDayKeyWeekday(dKey),
              count: resolved.count,
              wantedCount: 0,
              reports: [],
              lastSubmittedTime: resolved.lastSubmittedTime,
            });
          }
        }
      }

      todayCount = dayMap.get(todayKey)?.count || 0;

      const startCandidate = Number.isFinite(earliestMs)
        ? new Date(earliestMs)
        : shiftEthiopiaDays(todayDate, -6);
      const calendarDays = enumerateCalendarDaysDescending(startCandidate, todayDate, 3650);

      const dailyLog = calendarDays.map((calDay) => {
        const existing = dayMap.get(calDay.dateKey);
        if (existing) {
          return {
            ...existing,
            relativeLabel: calDay.relativeLabel,
          };
        }
        return {
          dateKey: calDay.dateKey,
          displayDate: calDay.displayDate,
          relativeLabel: calDay.relativeLabel,
          count: 0,
          wantedCount: 0,
          reports: [] as any[],
          lastSubmittedTime: '',
        };
      });

      const reportedDays = dailyLog.filter((d) => d.count > 0);
      const missedDays = dailyLog.filter((d) => d.count === 0);
      const selectedDayEntry = dayMap.get(selectedDateKey);
      const selectedDateCount = selectedDayEntry?.count || 0;
      const hasReportedOnSelectedDate = selectedDateCount > 0;
      const wasRegisteredBySelectedDate =
        !createdDayKey || createdDayKey <= selectedDateKey || hasReportedOnSelectedDate;
      const verifiedTotalCount = Math.max(
        hotelReports.length,
        reportedDays.reduce((sum, d) => sum + d.count, 0)
      );

      return {
        hotel,
        uid,
        hotelReports,
        totalCount: verifiedTotalCount,
        todayCount,
        hasReportedToday: todayCount > 0,
        selectedDateCount,
        hasReportedOnSelectedDate,
        wasRegisteredBySelectedDate,
        selectedDateLastTime: selectedDayEntry?.lastSubmittedTime || '',
        lastReportAt: hotelReports[0]?.createdAt || null,
        dailyLog,
        reportedDays,
        missedDays,
        reportedDaysCount: reportedDays.length,
        missedDaysCount: missedDays.length,
      };
    });

    const byUid = new Map(entries.map((e) => [e.uid, e]));
    const areaFilteredEntries = entries.filter((e) =>
      matchesComplianceArea(e.hotel?.hotelAddress)
    );
    const areaFilteredHotelUidSet = new Set(areaFilteredEntries.map((e) => e.uid));
    const reportingToday = areaFilteredEntries.filter((e) => e.hasReportedToday);
    const notReportedToday = areaFilteredEntries.filter((e) => !e.hasReportedToday);
    const reportingOnSelectedDate = areaFilteredEntries.filter(
      (e) => e.hasReportedOnSelectedDate
    );
    const notReportedOnSelectedDate = areaFilteredEntries.filter(
      (e) => !e.hasReportedOnSelectedDate && e.wasRegisteredBySelectedDate
    );

    return {
      entries,
      areaFilteredEntries,
      areaFilteredHotelUidSet,
      byUid,
      reportingToday,
      notReportedToday,
      reportingOnSelectedDate,
      notReportedOnSelectedDate,
      todayKey,
      yesterdayKey,
      selectedDateKey,
    };
  }, [scopedRegisteredHotels, reports, currentDayKey, selectedComplianceDate, matchesComplianceArea, complianceStore]);

  const guestPresenceSummary = React.useMemo(() => {
    const presentReports: any[] = [];
    const overdueReports: any[] = [];
    const leftReports: any[] = [];
    const byHotelUid = new Map<string, { present: number; overdue: number; left: number }>();

    reports.forEach((r) => {
      const stay = getGuestStayInfo(r);
      const uid = r.receptionistUid || '';
      const hotelCounts = uid ? byHotelUid.get(uid) || { present: 0, overdue: 0, left: 0 } : null;

      if (stay.isCheckedOut) {
        leftReports.push(r);
        if (hotelCounts) hotelCounts.left += 1;
      } else {
        presentReports.push(r);
        if (hotelCounts) hotelCounts.present += 1;
        if (stay.isOverdue) {
          overdueReports.push(r);
          if (hotelCounts) hotelCounts.overdue += 1;
        }
      }

      if (uid && hotelCounts) {
        byHotelUid.set(uid, hotelCounts);
      }
    });

    return {
      presentReports,
      overdueReports,
      leftReports,
      presentCount: presentReports.length,
      overdueCount: overdueReports.length,
      leftCount: leftReports.length,
      byHotelUid,
    };
  }, [reports]);

  const overviewDailyStats = React.useMemo(() => {
    const reportsByDay = new Map<string, { total: number; wanted: number }>();
    const dailyGroupsMap = new Map<
      string,
      {
        total: number;
        wantedCount: number;
        unreadCount: number;
        hotels: Set<string>;
        hotelUids: Set<string>;
        latestTime: string;
      }
    >();

    let overviewEarliestMs = Infinity;
    reports.forEach((r) => {
      if (!r.createdAt) return;
      const parsed = new Date(r.createdAt);
      if (Number.isNaN(parsed.getTime())) return;
      overviewEarliestMs = Math.min(overviewEarliestMs, parsed.getTime());
      const key = getEthiopiaDayKey(parsed);
      const timeStr = formatEthiopiaTime(parsed);

      const dayStats = reportsByDay.get(key) || { total: 0, wanted: 0 };
      dayStats.total += 1;
      if (r.isWantedMatch) dayStats.wanted += 1;
      reportsByDay.set(key, dayStats);

      const existing = dailyGroupsMap.get(key);
      if (existing) {
        existing.total += 1;
        if (r.isWantedMatch) existing.wantedCount += 1;
        if (!r.isReadByPolice) existing.unreadCount += 1;
        if (r.hotelName) existing.hotels.add(r.hotelName);
        if (r.receptionistUid) existing.hotelUids.add(r.receptionistUid);
      } else {
        dailyGroupsMap.set(key, {
          total: 1,
          wantedCount: r.isWantedMatch ? 1 : 0,
          unreadCount: !r.isReadByPolice ? 1 : 0,
          hotels: new Set(r.hotelName ? [r.hotelName] : []),
          hotelUids: new Set(r.receptionistUid ? [r.receptionistUid] : []),
          latestTime: timeStr,
        });
      }
    });

    scopedRegisteredHotels.forEach((h) => {
      if (!h.createdAt) return;
      const ms = new Date(h.createdAt).getTime();
      if (!Number.isNaN(ms)) overviewEarliestMs = Math.min(overviewEarliestMs, ms);
    });
    if (profile?.role === 'receptionist' && profile?.createdAt) {
      const ms = new Date(profile.createdAt).getTime();
      if (!Number.isNaN(ms)) overviewEarliestMs = Math.min(overviewEarliestMs, ms);
    }

    if (profile?.role === 'regional_police' && dailyStatsDoc.loaded) {
      Object.keys(dailyStatsDoc.dailyCounts || {}).forEach((dk) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dk) && Number(dailyStatsDoc.dailyCounts[dk] || 0) > 0) {
          const ms = new Date(`${dk}T06:00:00.000Z`).getTime();
          if (!Number.isNaN(ms)) overviewEarliestMs = Math.min(overviewEarliestMs, ms);
        }
      });
    }

    return { reportsByDay, dailyGroupsMap, overviewEarliestMs };
  }, [reports, scopedRegisteredHotels, profile?.role, profile?.createdAt, dailyStatsDoc.loaded, dailyStatsDoc.dailyCounts]);

  const displayTotalReportsCount = React.useMemo(() => {
    if (profile?.role === 'regional_police') {
      return Math.max(
        dailyStatsDoc.loaded ? dailyStatsDoc.totalReports : 0,
        exactTotalCount ?? 0,
        reports.length
      );
    }
    return Math.max(exactTotalCount ?? 0, reports.length);
  }, [profile?.role, dailyStatsDoc.loaded, dailyStatsDoc.totalReports, exactTotalCount, reports.length]);

  const myCommUid =
    profile?.role === 'regional_police' ? ADMIN_DESK_UID : user?.uid || '';

  useEffect(() => {
    if (!myCommUid || typeof window === 'undefined') {
      setAcknowledgedAnnouncements({});
      return;
    }
    try {
      const raw = window.localStorage.getItem(`begu_ack_ann_${myCommUid}`);
      setAcknowledgedAnnouncements(raw ? JSON.parse(raw) : {});
    } catch {
      setAcknowledgedAnnouncements({});
    }
  }, [myCommUid]);

  React.useEffect(() => {
    const uid = user?.uid || null;
    if (!uid) return;
    if (lastStrictWarningUidRef.current && lastStrictWarningUidRef.current !== uid) {
      setShowStrictWarningModal(true);
    }
    lastStrictWarningUidRef.current = uid;
  }, [user?.uid]);

  const acknowledgeAnnouncement = React.useCallback(
    (ann: AnnouncementRecord) => {
      if (!myCommUid) return;
      const token = ann.updatedAt || ann.createdAt;
      setAcknowledgedAnnouncements((prev) => {
        const next = { ...prev, [ann.id]: token };
        try {
          window.localStorage.setItem(`begu_ack_ann_${myCommUid}`, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [myCommUid]
  );

  const activeAnnouncements = React.useMemo(() => {
    return announcements
      .filter((a) => {
        if (!a.isActive) return false;
        const expMs = new Date(a.expiresAt).getTime();
        if (Number.isNaN(expMs) || expMs <= nowTimestampMs) return false;
        if (profile?.role === 'regional_police') return true;
        if (a.targetAudience === 'all') return true;
        if (a.targetAudience === 'hotels' && profile?.role === 'receptionist') return true;
        if (
          a.targetAudience === 'police' &&
          profile?.role &&
          profile.role !== 'receptionist'
        ) {
          return true;
        }
        return false;
      })
      .sort((a, b) => {
        if (a.priority === 'urgent' && b.priority !== 'urgent') return -1;
        if (b.priority === 'urgent' && a.priority !== 'urgent') return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [announcements, nowTimestampMs, profile?.role]);

  const unackActiveAnnouncements = React.useMemo(() => {
    if (profile?.role === 'regional_police') return [];
    return activeAnnouncements.filter((a) => {
      const token = a.updatedAt || a.createdAt;
      return acknowledgedAnnouncements[a.id] !== token;
    });
  }, [activeAnnouncements, acknowledgedAnnouncements, profile?.role]);

  const unreadDirectMessages = React.useMemo(
    () => directMessages.filter((m) => m.recipientUid === myCommUid && !m.isRead),
    [directMessages, myCommUid]
  );

  const totalUnreadCommsCount =
    unreadDirectMessages.length + unackActiveAnnouncements.length;

  const messagingContacts = React.useMemo<MessagingContact[]>(() => {
    if (!profile) return [];
    if (profile.role === 'regional_police') {
      const list: MessagingContact[] = [];
      const seen = new Set<string>();
      allUsers.forEach((u) => {
        const uid = u.uid || u.id;
        if (!uid || uid === myCommUid || seen.has(uid)) return;
        if (u.role === 'receptionist') {
          seen.add(uid);
          list.push({
            uid,
            name: u.hotelName || u.fullName || 'Hotel',
            subtitle: `${u.fullName ? `${u.fullName} · ` : ''}${formatAddressSummary(u.hotelAddress)}`,
            role: 'receptionist',
            category: 'hotel',
            phoneNumber: u.phoneNumber || '',
          });
        } else if (
          ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(u.role)
        ) {
          seen.add(uid);
          list.push({
            uid,
            name: u.fullName || 'Police Officer',
            subtitle: formatAddressSummary(u.policeJurisdiction),
            role: u.role,
            category: 'police',
            phoneNumber: u.phoneNumber || '',
          });
        }
      });
      return list;
    }

    const adminContact: MessagingContact = {
      uid: ADMIN_DESK_UID,
      name: 'የክልል ፖሊስ አድሚን / Regional Admin',
      subtitle: 'ቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን',
      role: 'regional_police',
      category: 'admin',
    };

    if (profile.role === 'receptionist') {
      const localPolice = [
        ...matchedReceptionistPolice.kebele,
        ...matchedReceptionistPolice.wereda,
        ...matchedReceptionistPolice.cityOrZone,
      ];
      const seen = new Set<string>([ADMIN_DESK_UID]);
      const policeList: MessagingContact[] = [];
      localPolice.forEach((c) => {
        const uid = c.uid || c.id;
        if (!uid || seen.has(uid)) return;
        seen.add(uid);
        policeList.push({
          uid,
          name: c.fullName || 'Police Officer',
          subtitle: formatAddressSummary(c.policeJurisdiction),
          role: c.role,
          category: 'police',
          phoneNumber: c.phoneNumber || '',
        });
      });
      return [adminContact, ...policeList];
    }

    // Local Police: Regional Admin + Scoped Hotels within their jurisdiction + fellow local police
    const seenLocal = new Set<string>([ADMIN_DESK_UID, myCommUid]);
    const hotelContacts: MessagingContact[] = [];
    scopedRegisteredHotels.forEach((h) => {
      const uid = h.uid || h.id;
      if (!uid || seenLocal.has(uid)) return;
      seenLocal.add(uid);
      hotelContacts.push({
        uid,
        name: h.hotelName || h.fullName || 'Hotel',
        subtitle: `${h.fullName ? `${h.fullName} · ` : ''}${formatAddressSummary(h.hotelAddress)}`,
        role: 'receptionist',
        category: 'hotel' as const,
        phoneNumber: h.phoneNumber || '',
      });
    });

    const peerPoliceContacts: MessagingContact[] = [];
    policeContacts.forEach((c) => {
      const uid = c.uid || c.id;
      if (!uid || seenLocal.has(uid)) return;
      seenLocal.add(uid);
      peerPoliceContacts.push({
        uid,
        name: c.fullName || 'Police Officer',
        subtitle: formatAddressSummary(c.policeJurisdiction),
        role: c.role || 'police',
        category: 'police' as const,
        phoneNumber: c.phoneNumber || '',
      });
    });

    return [adminContact, ...hotelContacts, ...peerPoliceContacts];
  }, [
    profile,
    allUsers,
    myCommUid,
    matchedReceptionistPolice,
    scopedRegisteredHotels,
    policeContacts,
  ]);

  useEffect(() => {
    if (!profile) return;

    let isEffectCancelled = false;
    const scopeKey = buildReportScopeKey(user?.uid, profile);
    activeScopeKeyRef.current = scopeKey;

    if (lastAlertUidRef.current !== (user?.uid || null)) {
      lastAlertUidRef.current = user?.uid || null;
      isFirstLoad.current = true;
      seenReportIdsRef.current = new Set();
      viewedOnceIdsRef.current = new Set();
      photoResolvedCheckedRef.current = new Set();
      fetchedDayKeysRef.current = new Map();
      fetchedDateRangesRef.current = new Set();
      complianceDayFetchInFlightRef.current = new Set();
      reportsMapRef.current = new Map();
      allArchiveMapRef.current = new Map();
      allArchiveLoadedRef.current = false;
      prevStatsTotalRef.current = null;
      lastScopedStatsTotalRef.current = null;
      exactTotalCountRef.current = null;
      setExactTotalCount(null);
      contiguousTailCreatedAtRef.current = '';
      statsBootstrapAttemptedRef.current = false;
      totalCountVerifiedUidRef.current = null;
      scopedTailCursorIdsRef.current = {};
      scopedArchiveCompleteRef.current = false;
      prevScopeStatCountRef.current = null;
      lastSyncedScopeStatCountRef.current = null;
      currentScopeStatCountRef.current = null;
      cacheMetaRef.current = { newestCreatedAt: '', lastStaySyncAt: '', fullSyncAt: 0 };
      setRealtimeToast(null);
      setLiveAlertReports([]);
    }

    if (typeof window !== 'undefined') {
      try {
        const savedTotalRaw = window.localStorage.getItem(`begu_exact_total_${scopeKey}`);
        if (savedTotalRaw !== null) {
          const parsedTotal = Number(savedTotalRaw);
          if (Number.isFinite(parsedTotal) && parsedTotal >= 0) {
            exactTotalCountRef.current = Math.floor(parsedTotal);
            setExactTotalCount(Math.floor(parsedTotal));
          }
        }
      } catch {
        // Ignore storage parse failures
      }
    }

    let fullSyncCompleted = false;
    const USERS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
    const WANTED_CACHE_TTL_MS = profile.role === 'receptionist' ? 12 * 60 * 60 * 1000 : 4 * 60 * 60 * 1000;
    const CONTACTS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
    const PRE_USERS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
    const ANNOUNCEMENTS_CACHE_TTL_MS = 60 * 60 * 1000;
    const SCOPED_REPORTS_TTL_MS =
      profile.role === 'receptionist' ? 4 * 60 * 60 * 1000 : 30 * 60 * 1000;

    // 0ms Instant IndexedDB Hydration (loads cached reports, users, & queued outbox immediately with 0 Firestore reads)
    const cacheHydrationPromise = Promise.all([
      getCachedReportSnapshot(scopeKey),
      getCachedUsersSnapshot(scopeKey),
      getPendingReportOutbox(user?.uid || ''),
      getPendingStayUpdatesOutbox(user?.uid || ''),
    ]).then(([cachedReportsSnap, cachedUsersSnap, pendingOutboxReports, pendingStayUpdates]) => {
      if (isEffectCancelled) return { cachedReportsSnap: null, cachedUsersSnap: null };
      if (cachedUsersSnap?.users?.length) {
        setAllUsers((prev) => (prev.length === 0 ? cachedUsersSnap.users : prev));
        if (profile.role === 'regional_police') {
          setPoliceUsers((prev) =>
            prev.length === 0
              ? cachedUsersSnap.users.filter((u: any) =>
                  ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(u.role)
                )
              : prev
          );
        }
      }

      if (cachedReportsSnap?.statsTotalAtSync !== undefined && cachedReportsSnap?.statsTotalAtSync !== null) {
        lastScopedStatsTotalRef.current = cachedReportsSnap.statsTotalAtSync;
      }
      if (cachedReportsSnap?.scopeCountAtSync !== undefined && cachedReportsSnap?.scopeCountAtSync !== null) {
        lastSyncedScopeStatCountRef.current = cachedReportsSnap.scopeCountAtSync;
      }
      if (cachedReportsSnap?.scopedTailCursorIds && typeof cachedReportsSnap.scopedTailCursorIds === 'object') {
        scopedTailCursorIdsRef.current = { ...cachedReportsSnap.scopedTailCursorIds };
      }
      if (cachedReportsSnap?.archiveComplete) {
        if (profile.role === 'regional_police') {
          allArchiveLoadedRef.current = true;
        } else {
          scopedArchiveCompleteRef.current = true;
        }
      }
      if (cachedReportsSnap?.exactTotalCount !== undefined && cachedReportsSnap?.exactTotalCount !== null) {
        const cachedExact = Number(cachedReportsSnap.exactTotalCount);
        if (Number.isFinite(cachedExact) && cachedExact >= 0 && cachedExact > (exactTotalCountRef.current ?? -1)) {
          updateExactTotalCount(cachedExact);
        }
      }
      if (cachedReportsSnap?.contiguousTailCreatedAt && !contiguousTailCreatedAtRef.current) {
        contiguousTailCreatedAtRef.current = cachedReportsSnap.contiguousTailCreatedAt;
      }

      if ((cachedReportsSnap?.reports?.length || pendingOutboxReports.length > 0) && !fullSyncCompleted) {
        cacheMetaRef.current = {
          newestCreatedAt: cachedReportsSnap?.newestCreatedAt || '',
          lastStaySyncAt: cachedReportsSnap?.lastStaySyncAt || '',
          fullSyncAt: cachedReportsSnap?.fullSyncAt || 0,
        };
        const map = new Map<string, any>();
        (cachedReportsSnap?.reports || [])
          .filter((r: any) => Boolean(r?.id))
          .forEach((r: any) => {
            map.set(r.id, r);
          });

        // Overlay locally queued reports from persistent Outbox so nothing submitted is ever lost on reload
        pendingOutboxReports.forEach((item) => {
          if (!item?.id || !item.payload) return;
          if (typeof item.payload.idCardUrl === 'string' && item.payload.idCardUrl.startsWith('data:image/')) {
            reportPhotoMapRef.current.set(item.id, item.payload.idCardUrl);
            saveCachedReportPhoto(item.id, item.payload.idCardUrl);
          }
          const { lightReport } = stripReportForListCache({
            id: item.id,
            _hasPendingWrites: true,
            ...item.payload,
          });
          map.set(item.id, lightReport);
        });

        // Overlay locally queued stay updates (extensions / checkouts / reactivations)
        pendingStayUpdates.forEach((stayItem) => {
          const existing = map.get(stayItem.reportId);
          if (!existing) return;
          const patched = { ...existing, ...stayItem.fields };
          if (Array.isArray(stayItem.deleteFields)) {
            stayItem.deleteFields.forEach((k) => {
              delete patched[k];
            });
          }
          map.set(stayItem.reportId, patched);
        });

        const sortedRawCached = Array.from(map.values()).sort((a: any, b: any) =>
          compareReportsChronological(a, b, 'desc')
        );
        if (profile.role === 'regional_police') {
          sortedRawCached.forEach((r: any) => {
            allArchiveMapRef.current.set(r.id, r);
          });
        }
        reportsMapRef.current = map;
        seenReportIdsRef.current = new Set(map.keys());
        reportsCountRef.current = sortedRawCached.length;
        isFirstLoad.current = false;
        setReports(sortedRawCached);
        if (profile.role !== 'receptionist') {
          setNotifications(sortedRawCached.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
        }
      }
      return { cachedReportsSnap, cachedUsersSnap };
    });

    const ingestLightReports = (docsData: any[]) => {
      const photoBatch: { id: string; idCardUrl: string }[] = [];
      const lightDocs = docsData.map((raw) => {
        const { lightReport, extractedPhoto } = stripReportForListCache(raw);
        if (extractedPhoto && raw.id) {
          reportPhotoMapRef.current.set(raw.id, extractedPhoto);
          photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
        }
        return lightReport;
      });
      if (photoBatch.length > 0) {
        saveCachedReportPhotosBatch(photoBatch);
      }
      return lightDocs;
    };

    const commitSortedReportsToStateAndCache = (
      sortedData: any[],
      opts?: { fullSyncAt?: number; lastStaySyncAt?: string }
    ) => {
      if (isEffectCancelled) return;
      reportsCountRef.current = sortedData.length;
      setReports(sortedData);
      if (profile.role !== 'receptionist') {
        setNotifications(sortedData.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
      }
      const newestCreatedAt =
        sortedData[0]?.createdAt || cacheMetaRef.current.newestCreatedAt || new Date().toISOString();
      const nextStaySync =
        opts?.lastStaySyncAt || cacheMetaRef.current.lastStaySyncAt || new Date().toISOString();
      const nextFullSync = opts?.fullSyncAt ?? cacheMetaRef.current.fullSyncAt;
      cacheMetaRef.current = {
        newestCreatedAt,
        lastStaySyncAt: nextStaySync,
        fullSyncAt: nextFullSync,
      };
      saveCachedReportSnapshot(scopeKey, {
        reports: sortedData,
        newestCreatedAt,
        lastStaySyncAt: nextStaySync,
        fullSyncAt: nextFullSync,
        statsTotalAtSync: dailyStatsTotalRef.current,
        exactTotalCount: exactTotalCountRef.current,
        archiveComplete: scopedArchiveCompleteRef.current,
        scopedTailCursorIds: { ...scopedTailCursorIdsRef.current },
        scopeCountAtSync: lastSyncedScopeStatCountRef.current,
      });
    };

    // Track scoped hotel users so kebele_police discovers all matching kebele strings & newly registered hotels
    let latestScopedHotelUsers: any[] = [];
    const localJur = profile.policeJurisdiction || profile.jurisdiction || {};

    const syncOfficerContactDoc = (officer: any) => {
      const uid = officer?.uid || officer?.id;
      if (
        !uid ||
        !['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(officer?.role)
      ) {
        return;
      }
      const cleanName = (officer.fullName || 'Police Officer').trim().slice(0, 100);
      const cleanPhone = (officer.phoneNumber || '').trim().slice(0, 30);
      const jur = officer.policeJurisdiction || officer.jurisdiction || {};
      const sig = `${cleanName}|${cleanPhone}|${officer.role}|${JSON.stringify(jur)}`;
      if (syncedPoliceContactKeysRef.current[uid] === sig) return;
      if (isServerWriteQuotaPaused()) return;
      syncedPoliceContactKeysRef.current[uid] = sig;
      setDoc(
        doc(db, 'police_contacts', uid),
        {
          uid,
          fullName: cleanName,
          phoneNumber: cleanPhone,
          role: officer.role,
          policeJurisdiction: jur,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      ).catch((err) => {
        delete syncedPoliceContactKeysRef.current[uid];
        if (isQuotaExceededError(err)) {
          markServerWriteQuotaPaused();
          return;
        }
        console.warn('police_contacts sync error:', err);
      });
    };

    if (
      user?.uid &&
      ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(profile.role)
    ) {
      syncOfficerContactDoc({ uid: user.uid, ...profile, policeJurisdiction: localJur });
    }

    // Users list: TTL-cached paginated getDocs (single-field index only; no composite index required)
    let scopedUsersReadyPromise: Promise<any[]> = Promise.resolve([]);
    if (profile.role === 'regional_police') {
      void (async () => {
        const { cachedUsersSnap } = await cacheHydrationPromise;
        if (isEffectCancelled) return;
        if (cachedUsersSnap?.users?.length && isTimestampFresh(cachedUsersSnap.updatedAt, USERS_CACHE_TTL_MS)) {
          return;
        }
        if (!canRunOptionalReadSync(profile.role)) return;
        if (!claimQueryCooldown(`users_fetch_${scopeKey}`, 60_000)) return;
        try {
          const snapshot = await getDocs(query(collection(db, 'users'), limit(500)));
          if (isEffectCancelled) return;
          recordFirestoreReads(snapshot.size, profile.role);
          const usersData = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
          setAllUsers(usersData);
          void saveCachedUsersSnapshot(scopeKey, usersData);
          const officers = usersData.filter((u: any) =>
            ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(u.role)
          );
          setPoliceUsers(officers);
          officers.forEach(syncOfficerContactDoc);
        } catch (error) {
          handleReadErrorSafely(error, OperationType.LIST, 'users');
        }
      })();
    } else if (['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(profile.role)) {
      let userJurKey = '';
      let userJurVal = '';

      if (profile.role === 'zone_police') {
        userJurKey = 'hotelAddress.zone';
        userJurVal = String(localJur.zone || '').trim();
      } else if (profile.role === 'city_police') {
        userJurKey = 'hotelAddress.city';
        userJurVal = String(localJur.city || '').trim();
      } else if (profile.role === 'wereda_police' || profile.role === 'kebele_police') {
        if (localJur.city) {
          userJurKey = 'hotelAddress.city';
          userJurVal = String(localJur.city).trim();
        } else if (localJur.zone) {
          userJurKey = 'hotelAddress.zone';
          userJurVal = String(localJur.zone).trim();
        } else if (profile.role === 'kebele_police' && localJur.kebele) {
          userJurKey = 'hotelAddress.kebele';
          userJurVal = String(localJur.kebele).trim();
        } else if (localJur.wereda) {
          userJurKey = 'hotelAddress.wereda';
          userJurVal = String(localJur.wereda).trim();
        }
      }

      const fetchScopedUsersOnce = async (trigger: 'initial' | 'auto' | 'manual' = 'initial'): Promise<any[]> => {
        if (isEffectCancelled) return latestScopedHotelUsers;
        const { cachedUsersSnap } = await cacheHydrationPromise;
        if (isEffectCancelled) return latestScopedHotelUsers;
        if (cachedUsersSnap?.users?.length && latestScopedHotelUsers.length === 0) {
          latestScopedHotelUsers = cachedUsersSnap.users;
        }
        if (!userJurKey || !userJurVal) {
          setAllUsers([]);
          return [];
        }
        if (trigger === 'initial') {
          if (cachedUsersSnap?.users?.length && isTimestampFresh(cachedUsersSnap.updatedAt, USERS_CACHE_TTL_MS)) {
            return cachedUsersSnap.users;
          }
          if (!canRunOptionalReadSync(profile.role)) return latestScopedHotelUsers;
          if (!claimQueryCooldown(`users_fetch_${scopeKey}`, 45_000)) return latestScopedHotelUsers;
        } else if (trigger === 'auto') {
          if (!canRunAutoSync(profile.role)) return latestScopedHotelUsers;
          if (!claimQueryCooldown(`users_auto_${scopeKey}`, 60_000)) return latestScopedHotelUsers;
        } else if (trigger === 'manual') {
          if (!canRunOptionalReadSync(profile.role)) return latestScopedHotelUsers;
        }

        try {
          const collectedDocs: any[] = [];
          let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;
          const MAX_USER_PAGES = 3;
          for (let page = 0; page < MAX_USER_PAGES; page += 1) {
            if (page > 0 && !canRunOptionalReadSync(profile.role)) break;
            const q = lastDoc
              ? query(collection(db, 'users'), where(userJurKey, '==', userJurVal), startAfter(lastDoc), limit(250))
              : query(collection(db, 'users'), where(userJurKey, '==', userJurVal), limit(250));
            const snapshot = await getDocs(q);
            if (isEffectCancelled) return latestScopedHotelUsers;
            recordFirestoreReads(snapshot.size, profile.role);
            snapshot.docs.forEach((d) => collectedDocs.push({ id: d.id, ...d.data() }));
            if (snapshot.docs.length < 250) break;
            lastDoc = snapshot.docs[snapshot.docs.length - 1];
          }

          const usersData = collectedDocs.filter(
            (u: any) =>
              u.role === 'receptionist' &&
              doesAddressMatchJurisdiction(u.hotelAddress, profile.role, localJur)
          );
          latestScopedHotelUsers = usersData;
          setAllUsers(usersData);
          void saveCachedUsersSnapshot(scopeKey, usersData);
          return usersData;
        } catch (error) {
          handleReadErrorSafely(error, OperationType.LIST, 'users');
          return latestScopedHotelUsers;
        }
      };

      scopedUsersRefreshRef.current = (trigger = 'auto') => {
        void fetchScopedUsersOnce(trigger);
      };
      scopedUsersReadyPromise = fetchScopedUsersOnce('initial');
    }

    // Scoped Reports (Receptionist / Local Police): paginated getDocs + where + limit, triggered on login & stats/daily updates
    let scopedInterval: ReturnType<typeof setInterval> | null = null;
    if (profile.role !== 'regional_police') {
      const fetchPaginatedByField = async (
        field: string,
        value: string,
        maxPages = 2,
        startAfterDocId?: string
      ): Promise<{ docs: any[]; hitPageLimit: boolean }> => {
        const docs: any[] = [];
        const queryKey = `${field}::${value}`;
        let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
        let hitPageLimit = false;
        let lastFetchedDocId = '';
        const safeMaxPages = Math.min(maxPages, 2);
        for (let page = 0; page < safeMaxPages; page += 1) {
          if (!canRunOptionalReadSync(profile.role)) {
            hitPageLimit = true;
            break;
          }
          const pageQuery = cursor
            ? query(
                collection(db, 'reports'),
                where(field, '==', value),
                orderBy(documentId()),
                startAfter(cursor),
                limit(400)
              )
            : startAfterDocId
              ? query(
                  collection(db, 'reports'),
                  where(field, '==', value),
                  orderBy(documentId()),
                  startAfter(startAfterDocId),
                  limit(400)
                )
              : query(
                  collection(db, 'reports'),
                  where(field, '==', value),
                  orderBy(documentId()),
                  limit(400)
                );
          const snap = await getDocs(pageQuery);
          if (isEffectCancelled) break;
          recordUniqueDocumentReads(
            snap.docs.map((d) => `report::${d.id}`),
            profile.role
          );
          snap.docs.forEach((d) =>
            docs.push({
              id: d.id,
              _hasPendingWrites: false,
              ...d.data(),
            })
          );
          if (snap.docs.length > 0) {
            lastFetchedDocId = snap.docs[snap.docs.length - 1].id;
          }
          if (snap.docs.length < 400) break;
          if (page === safeMaxPages - 1) {
            hitPageLimit = true;
          }
          cursor = snap.docs[snap.docs.length - 1];
        }
        if (lastFetchedDocId) {
          scopedTailCursorIdsRef.current[queryKey] = computeSafeTailCursorId(
            lastFetchedDocId,
            scopedTailCursorIdsRef.current[queryKey]
          );
        }
        return { docs, hitPageLimit };
      };

      const fetchScopedReportsOnce = async (
        trigger: 'initial' | 'background' | 'manual' | 'stats' | 'wake' = 'initial',
        allowFullCatchUpRetry = true
      ) => {
        if (isEffectCancelled) return;
        const { cachedReportsSnap } = await cacheHydrationPromise;
        if (isEffectCancelled) return;

        const hasCompleteArchive = Boolean(
          scopedArchiveCompleteRef.current || cachedReportsSnap?.archiveComplete
        );
        const myScopeKey = getUserScopeStatKey(profile, user?.uid);
        const serverScopeCount = currentScopeStatCountRef.current;
        const scopeChangedSinceSync =
          serverScopeCount !== null
            ? lastSyncedScopeStatCountRef.current === null ||
              serverScopeCount > lastSyncedScopeStatCountRef.current
            : dailyStatsTotalRef.current !== null &&
              (lastScopedStatsTotalRef.current === null ||
                dailyStatsTotalRef.current > lastScopedStatsTotalRef.current);

        if (trigger === 'initial') {
          const hasFreshCache = Boolean(
            cachedReportsSnap?.reports?.length &&
              hasCompleteArchive &&
              lastSyncedScopeStatCountRef.current !== null &&
              isTimestampFresh(cachedReportsSnap.fullSyncAt, 3 * 60 * 1000)
          );
          const statsHasNewerReports =
            dailyStatsTotalRef.current !== null &&
            (cachedReportsSnap?.statsTotalAtSync === undefined ||
              cachedReportsSnap?.statsTotalAtSync === null ||
              dailyStatsTotalRef.current > cachedReportsSnap.statsTotalAtSync);
          if (hasFreshCache && !statsHasNewerReports && !scopeChangedSinceSync) {
            return;
          }
          if (!claimQueryCooldown(`scoped_reports_${scopeKey}`, 1_500)) return;
        } else if (trigger === 'wake') {
          if (
            hasCompleteArchive &&
            !scopeChangedSinceSync &&
            isTimestampFresh(cacheMetaRef.current.fullSyncAt, 10_000)
          ) {
            return;
          }
          if (!scopeChangedSinceSync && !claimQueryCooldown(`scoped_reports_wake_${scopeKey}`, 4_000)) {
            return;
          }
        } else if (trigger === 'background' || trigger === 'stats') {
          if (hasCompleteArchive && !scopeChangedSinceSync) {
            return;
          }
          if (
            !(trigger === 'stats' && scopeChangedSinceSync) &&
            !claimQueryCooldown(
              trigger === 'stats' ? `scoped_reports_stats_${scopeKey}` : `scoped_reports_bg_${scopeKey}`,
              trigger === 'stats' ? 800 : 30_000
            )
          ) {
            return;
          }
        }

        const useIncrementalCursor =
          hasCompleteArchive && trigger !== 'manual' && reportsMapRef.current.size > 0;

        setIsSyncingScopedReports(true);
        try {
          let rawData: any[] = [];
          let hitPaginationCap = false;

          // Verify exact lifetime total count via 1-read aggregation for unambiguous scopes
          const verifyScopedExactCount = async (field: string, value: string) => {
            if (!field || !value || !canRunOptionalReadSync(profile.role)) return;
            try {
              const aggSnap = await getCountFromServer(
                query(collection(db, 'reports'), where(field, '==', value))
              );
              if (isEffectCancelled) return;
              const serverCount = aggSnap.data().count || 0;
              recordFirestoreReads(Math.max(1, Math.ceil(serverCount / 1000)), profile.role);
              updateExactTotalCount(serverCount);
            } catch {
              // Non-fatal; fallback to full paginated length
            }
          };

          if (profile.role === 'receptionist') {
            if (!user?.uid) return;
            // Receptionists focus on Today's Report Only — never dump full historical archives on login.
            const hasFreshReceptionistCache =
              Boolean(cachedReportsSnap?.reports?.length) &&
              isTimestampFresh(cachedReportsSnap?.fullSyncAt, 2 * 60 * 60 * 1000);
            if (trigger !== 'manual' && hasFreshReceptionistCache) {
              return;
            }
            if (!canRunOptionalReadSync(profile.role)) {
              return;
            }
            const receptionistSnap = await getDocs(
              query(
                collection(db, 'reports'),
                where('receptionistUid', '==', user.uid),
                orderBy(documentId(), 'desc'),
                limit(25)
              )
            );
            if (isEffectCancelled) return;
            recordUniqueDocumentReads(
              receptionistSnap.docs.map((d) => `report::${d.id}`),
              profile.role
            );
            rawData = receptionistSnap.docs.map((d) => ({
              id: d.id,
              _hasPendingWrites: false,
              ...d.data(),
            }));
            hitPaginationCap = true;
            totalCountVerifiedUidRef.current = user.uid;
          } else if (profile.role === 'kebele_police') {
            const knownHotels = await Promise.race([
              scopedUsersReadyPromise,
              new Promise<any[]>((resolve) => setTimeout(() => resolve(latestScopedHotelUsers), 1500)),
            ]);
            const rawKebele = String(localJur.kebele || '').trim();
            const canonicalKebele = canonicalizeKebeleInput(rawKebele);
            const hasVariantKebeleHotel = knownHotels.some((h: any) => {
              const hk = String(h?.hotelAddress?.kebele || '').trim();
              return (
                hk &&
                hk !== rawKebele &&
                doesAddressMatchJurisdiction(h.hotelAddress, 'kebele_police', localJur)
              );
            });

            if (!rawKebele && !localJur.city && !localJur.zone) {
              setReports([]);
              return;
            }

            const dedupMap = new Map<string, any>();
            if (rawKebele) {
              const cursorId = useIncrementalCursor
                ? scopedTailCursorIdsRef.current[`hotelAddress.kebele::${rawKebele}`]
                : undefined;
              const res = await fetchPaginatedByField(
                'hotelAddress.kebele',
                rawKebele,
                100,
                cursorId
              );
              hitPaginationCap = hitPaginationCap || res.hitPageLimit;
              res.docs.forEach((d) => {
                if (d?.id) dedupMap.set(d.id, d);
              });
            }

            let scopedMatches = Array.from(dedupMap.values()).filter((r: any) =>
              doesAddressMatchJurisdiction(r.hotelAddress, profile.role, localJur)
            );

            // Fallback by city/zone (rules-compliant) if kebele naming differs across hotels/officer or returned empty
            const needsCityZoneFallback =
              (localJur.city || localJur.zone) &&
              canRunOptionalReadSync(profile.role) &&
              (scopedMatches.length === 0 ||
                hasVariantKebeleHotel ||
                (Boolean(canonicalKebele) && canonicalKebele !== rawKebele));
            if (needsCityZoneFallback) {
              const fallbackField = localJur.city ? 'hotelAddress.city' : 'hotelAddress.zone';
              const fallbackVal = String(localJur.city || localJur.zone).trim();
              if (fallbackVal) {
                const fbCursorId = useIncrementalCursor
                  ? scopedTailCursorIdsRef.current[`${fallbackField}::${fallbackVal}`]
                  : undefined;
                const fallbackRes = await fetchPaginatedByField(
                  fallbackField,
                  fallbackVal,
                  100,
                  fbCursorId
                );
                hitPaginationCap = hitPaginationCap || fallbackRes.hitPageLimit;
                fallbackRes.docs.forEach((d) => {
                  if (d?.id) dedupMap.set(d.id, d);
                });
                scopedMatches = Array.from(dedupMap.values()).filter((r: any) =>
                  doesAddressMatchJurisdiction(r.hotelAddress, profile.role, localJur)
                );
              }
            }
            rawData = scopedMatches;
          } else if (profile.role === 'wereda_police') {
            const knownHotels = await Promise.race([
              scopedUsersReadyPromise,
              new Promise<any[]>((resolve) => setTimeout(() => resolve(latestScopedHotelUsers), 1500)),
            ]);
            const rawCity = String(localJur.city || '').trim();
            const rawZone = String(localJur.zone || '').trim();
            const rawWereda = String(localJur.wereda || '').trim();

            if (!rawCity && !rawZone && !rawWereda) {
              setReports([]);
              return;
            }

            const dedupMap = new Map<string, any>();
            const primaryField = rawCity
              ? 'hotelAddress.city'
              : rawZone
                ? 'hotelAddress.zone'
                : 'hotelAddress.wereda';
            const primaryVal = rawCity || rawZone || rawWereda;

            if (primaryField && primaryVal) {
              const cursorId = useIncrementalCursor
                ? scopedTailCursorIdsRef.current[`${primaryField}::${primaryVal}`]
                : undefined;
              const primaryRes = await fetchPaginatedByField(primaryField, primaryVal, 100, cursorId);
              hitPaginationCap = hitPaginationCap || primaryRes.hitPageLimit;
              primaryRes.docs.forEach((d) => {
                if (d?.id) dedupMap.set(d.id, d);
              });
            }

            let scopedMatches = Array.from(dedupMap.values()).filter((r: any) =>
              doesAddressMatchJurisdiction(r.hotelAddress, 'wereda_police', localJur)
            );

            // Fallback to hotelAddress.wereda if any hotels in the wereda use legacy/variant city/zone strings or if primary returned empty
            const hasVariantWeredaHotel = knownHotels.some((h: any) => {
              const hc = String(h?.hotelAddress?.city || '').trim();
              const hz = String(h?.hotelAddress?.zone || '').trim();
              return (
                doesAddressMatchJurisdiction(h.hotelAddress, 'wereda_police', localJur) &&
                ((primaryField === 'hotelAddress.city' && hc !== rawCity) ||
                  (primaryField === 'hotelAddress.zone' && hz !== rawZone))
              );
            });

            if (
              rawWereda &&
              primaryField !== 'hotelAddress.wereda' &&
              canRunOptionalReadSync(profile.role) &&
              (scopedMatches.length === 0 || hasVariantWeredaHotel || trigger === 'manual')
            ) {
              const weredaCursorId = useIncrementalCursor
                ? scopedTailCursorIdsRef.current[`hotelAddress.wereda::${rawWereda}`]
                : undefined;
              const weredaRes = await fetchPaginatedByField(
                'hotelAddress.wereda',
                rawWereda,
                100,
                weredaCursorId
              );
              hitPaginationCap = hitPaginationCap || weredaRes.hitPageLimit;
              weredaRes.docs.forEach((d) => {
                if (d?.id) dedupMap.set(d.id, d);
              });
              scopedMatches = Array.from(dedupMap.values()).filter((r: any) =>
                doesAddressMatchJurisdiction(r.hotelAddress, 'wereda_police', localJur)
              );
            }

            rawData = scopedMatches;
          } else {
            let jurisdictionKey = '';
            let jurisdictionValue = '';
            if (profile.role === 'zone_police') {
              jurisdictionKey = 'hotelAddress.zone';
              jurisdictionValue = String(localJur.zone || '').trim();
            } else if (profile.role === 'city_police') {
              jurisdictionKey = 'hotelAddress.city';
              jurisdictionValue = String(localJur.city || '').trim();
            }

            if (!jurisdictionKey || !jurisdictionValue) {
              setReports([]);
              return;
            }

            const shouldCheckExactAgg =
              (profile.role === 'zone_police' || profile.role === 'city_police') &&
              (totalCountVerifiedUidRef.current !== (user?.uid || profile.role) || trigger !== 'initial');

            const cursorId = useIncrementalCursor
              ? scopedTailCursorIdsRef.current[`${jurisdictionKey}::${jurisdictionValue}`]
              : undefined;

            const [res] = await Promise.all([
              fetchPaginatedByField(jurisdictionKey, jurisdictionValue, 100, cursorId),
              shouldCheckExactAgg
                ? verifyScopedExactCount(jurisdictionKey, jurisdictionValue).then(() => {
                    totalCountVerifiedUidRef.current = user?.uid || profile.role;
                  })
                : Promise.resolve(),
            ]);
            rawData = res.docs;
            hitPaginationCap = res.hitPageLimit;
          }

          if (isEffectCancelled) return;
          if (dailyStatsTotalRef.current !== null) {
            lastScopedStatsTotalRef.current = dailyStatsTotalRef.current;
          }
          if (myScopeKey && currentScopeStatCountRef.current !== null) {
            lastSyncedScopeStatCountRef.current = currentScopeStatCountRef.current;
          }
          if (!hitPaginationCap) {
            scopedArchiveCompleteRef.current = true;
          }
          fullSyncCompleted = true;

          const scopedData =
            profile.role === 'receptionist'
              ? rawData
              : rawData.filter((r: any) =>
                  doesAddressMatchJurisdiction(r.hotelAddress, profile.role, localJur)
                );

          // If a report arrived from a newly registered hotel missing from cached users, refresh scoped hotels
          if (profile.role !== 'receptionist' && scopedData.length > 0) {
            const knownHotelUids = new Set(latestScopedHotelUsers.map((u: any) => u.uid || u.id));
            const hasUnknownHotel = scopedData.some(
              (r: any) => r.receptionistUid && r.receptionistUid !== user?.uid && !knownHotelUids.has(r.receptionistUid)
            );
            if (hasUnknownHotel) {
              scopedUsersRefreshRef.current('auto');
            }
          }

          const lightData = ingestLightReports(scopedData);
          const nextMap = new Map<string, any>();
          if (useIncrementalCursor) {
            // Merge new delta records on top of already-cached read-once records
            reportsMapRef.current.forEach((existingVal, existingId) => {
              if (existingId && existingVal) {
                nextMap.set(existingId, existingVal);
              }
            });
          } else {
            // Preserve any locally queued outbox entries until flushed to server
            reportsMapRef.current.forEach((existingVal, existingId) => {
              if (existingVal?._hasPendingWrites) {
                nextMap.set(existingId, existingVal);
              }
            });
          }
          lightData.forEach((r: any) => {
            if (r?.id) nextMap.set(r.id, r);
          });

          // Automatic catch-up: if incremental tail missed an older-ID offline-flushed report, do one full scope check
          const gainedNewDoc = lightData.some((r: any) => r?.id && !seenReportIdsRef.current.has(r.id));
          if (
            useIncrementalCursor &&
            allowFullCatchUpRetry &&
            !gainedNewDoc &&
            serverScopeCount !== null &&
            serverScopeCount > nextMap.size
          ) {
            await fetchScopedReportsOnce('manual', false);
            return;
          }

          const mergedSorted = Array.from(nextMap.values()).sort((a: any, b: any) =>
            compareReportsChronological(a, b, 'desc')
          );
          reportsMapRef.current = nextMap;

          if (!hitPaginationCap) {
            updateExactTotalCount(
              !useIncrementalCursor
                ? mergedSorted.length
                : Math.max(exactTotalCountRef.current ?? 0, mergedSorted.length)
            );
          }

          const newlyAdded = isFirstLoad.current
            ? []
            : mergedSorted.filter((r: any) => !seenReportIdsRef.current.has(r.id));

          seenReportIdsRef.current = new Set(mergedSorted.map((r: any) => r.id));

          if (!isFirstLoad.current && newlyAdded.length > 0) {
            playAlertChime();
            if (profile.role !== 'receptionist') {
              const latestReport = newlyAdded[0];
              setRealtimeToast({ report: latestReport, count: newlyAdded.length });
              if (toastTimerRef.current) {
                clearTimeout(toastTimerRef.current);
              }
              toastTimerRef.current = setTimeout(() => {
                setRealtimeToast(null);
              }, 10000);

              setLiveAlertReports((prev) => {
                const existingIds = new Set(newlyAdded.map((n: any) => n.id));
                return [...newlyAdded, ...prev.filter((p) => !existingIds.has(p.id))].slice(0, 10);
              });
            }
          }

          isFirstLoad.current = false;
          commitSortedReportsToStateAndCache(mergedSorted, {
            fullSyncAt: Date.now(),
            lastStaySyncAt: new Date().toISOString(),
          });
        } catch (error) {
          handleReadErrorSafely(error, OperationType.LIST, 'reports');
        } finally {
          if (!isEffectCancelled) {
            setIsSyncingScopedReports(false);
          }
        }
      };

      scopedRefreshRef.current = (trigger = 'manual') => {
        if (trigger === 'manual') {
          scopedUsersRefreshRef.current('manual');
        }
        void fetchScopedReportsOnce(trigger);
      };
      void fetchScopedReportsOnce('initial');
      if (profile.role !== 'receptionist') {
        scopedInterval = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
          void fetchScopedReportsOnce('background');
        }, SCOPED_REPORTS_TTL_MS);
      }
    }

    // Wanted persons: TTL-cached getDocs instead of permanent onSnapshot
    void (async () => {
      const cached = await getCachedCollectionSnapshot('wanted_persons');
      if (isEffectCancelled) return;
      if (cached?.items?.length) {
        setWantedPersons(cached.items);
      }
      if (cached && isTimestampFresh(cached.updatedAt, WANTED_CACHE_TTL_MS)) return;
      const wantedLimit = profile.role === 'receptionist' ? 20 : 80;
      if (!canRunAutoSync(profile.role)) return;
      if (!claimQueryCooldown('wanted_persons_fetch', 60_000)) return;
      try {
        const snap = await getDocs(query(collection(db, 'wanted_persons'), limit(wantedLimit)));
        if (isEffectCancelled) return;
        recordFirestoreReads(snap.size, profile.role);
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setWantedPersons(list);
        void saveCachedCollectionSnapshot('wanted_persons', list);
      } catch (error) {
        handleReadErrorSafely(error, OperationType.LIST, 'wanted_persons');
      }
    })();

    // Police contacts: TTL-cached getDocs instead of permanent onSnapshot
    void (async () => {
      const cached = await getCachedCollectionSnapshot('police_contacts');
      if (isEffectCancelled) return;
      if (cached?.items?.length) {
        setPoliceContacts(cached.items);
      }
      if (cached && isTimestampFresh(cached.updatedAt, CONTACTS_CACHE_TTL_MS)) return;
      if (!canRunAutoSync(profile.role)) return;
      if (!claimQueryCooldown('police_contacts_fetch', 60_000)) return;
      try {
        const contactsLimit = profile.role === 'receptionist' ? 25 : 60;
        const snap = await getDocs(query(collection(db, 'police_contacts'), limit(contactsLimit)));
        if (isEffectCancelled) return;
        recordFirestoreReads(snap.size, profile.role);
        const contacts = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        setPoliceContacts(contacts);
        void saveCachedCollectionSnapshot('police_contacts', contacts);
      } catch (error) {
        console.warn('police_contacts read:', error);
      }
    })();

    // Pre-registered users: TTL-cached getDocs + limit(500)

    // Pre-registered users: TTL-cached getDocs + limit(500)
    if (profile.role === 'regional_police') {
      void (async () => {
        const cached = await getCachedCollectionSnapshot('pre_registered_users');
        if (isEffectCancelled) return;
        if (cached?.items?.length) {
          setPreRegisteredList(cached.items);
        }
        if (cached && isTimestampFresh(cached.updatedAt, PRE_USERS_CACHE_TTL_MS)) return;
        if (!canRunOptionalReadSync(profile.role)) return;
        if (!claimQueryCooldown('pre_users_fetch', 60_000)) return;
        try {
          const snapshot = await getDocs(query(collection(db, 'pre_registered_users'), limit(500)));
          if (isEffectCancelled) return;
          recordFirestoreReads(snapshot.size, profile.role);
          const preData = snapshot.docs.map((d) => ({ id: d.id, isPreRegistered: true, ...d.data() }));
          setPreRegisteredList(preData);
          void saveCachedCollectionSnapshot('pre_registered_users', preData);
        } catch (error) {
          console.warn('pre_registered_users read:', error);
        }
      })();
    }

    const activeCommUid =
      profile.role === 'regional_police' ? ADMIN_DESK_UID : user?.uid || '';

    if (lastCommsUidRef.current !== (activeCommUid || null)) {
      lastCommsUidRef.current = activeCommUid || null;
      isFirstMsgLoadRef.current = true;
      seenDirectMsgIdsRef.current = new Set();
      isFirstAnnLoadRef.current = true;
      seenAnnTokensRef.current = new Set();
      setRealtimeMsgToast(null);
      setBannerAnnouncementDismissed(false);
    }

    // Scoped Direct Messages: skip permanent onSnapshot for receptionists to protect 50k read quota
    let unsubDirectMessages = () => {};
    if (activeCommUid && profile.role === 'receptionist') {
      void (async () => {
        const dmCacheKey = `direct_messages::${activeCommUid}`;
        const cached = await getCachedCollectionSnapshot<DirectMessageRecord>(dmCacheKey);
        if (isEffectCancelled) return;
        if (cached?.items?.length) {
          setDirectMessages(cached.items);
        }
        if (cached && isTimestampFresh(cached.updatedAt, 60 * 60 * 1000)) return;
        if (!canRunAutoSync(profile.role)) return;
        try {
          const dmSnap = await getDocs(
            query(
              collection(db, 'direct_messages'),
              where('participants', 'array-contains', activeCommUid),
              limit(15)
            )
          );
          if (isEffectCancelled) return;
          recordFirestoreReads(dmSnap.size, profile.role);
          const list: DirectMessageRecord[] = dmSnap.docs
            .map((d) => ({
              id: d.id,
              _hasPendingWrites: false,
              ...(d.data() as any),
            }))
            .sort((a, b) => {
              const ta = new Date(a.createdAt || 0).getTime();
              const tb = new Date(b.createdAt || 0).getTime();
              return (Number.isNaN(ta) ? 0 : ta) - (Number.isNaN(tb) ? 0 : tb);
            });
          setDirectMessages(list);
          void saveCachedCollectionSnapshot(dmCacheKey, list);
        } catch {
          // Non-fatal for receptionists
        }
      })();
    } else if (activeCommUid) {
      const dmQuery = query(
        collection(db, 'direct_messages'),
        where('participants', 'array-contains', activeCommUid),
        limit(20)
      );
      let isFirstDmServerSnap = true;
      unsubDirectMessages = onSnapshot(
        dmQuery,
        { includeMetadataChanges: true },
        (snapshot) => {
          setCommsError(null);
          if (!snapshot.metadata?.fromCache && !snapshot.metadata?.hasPendingWrites) {
            if (isFirstDmServerSnap) {
              isFirstDmServerSnap = false;
              recordFirestoreReads(snapshot.size || 1, profile.role);
            } else {
              const changeCount = snapshot.docChanges().length;
              if (changeCount > 0) {
                recordFirestoreReads(changeCount, profile.role);
              }
            }
          }
          const list: DirectMessageRecord[] = snapshot.docs
            .map((d) => ({
              id: d.id,
              _hasPendingWrites: d.metadata.hasPendingWrites,
              ...(d.data() as any),
            }))
            .sort((a, b) => {
              const ta = new Date(a.createdAt || 0).getTime();
              const tb = new Date(b.createdAt || 0).getTime();
              return (Number.isNaN(ta) ? 0 : ta) - (Number.isNaN(tb) ? 0 : tb);
            });

          const newlyArrived = isFirstMsgLoadRef.current
            ? []
            : list.filter(
                (m) =>
                  !seenDirectMsgIdsRef.current.has(m.id) &&
                  m.recipientUid === activeCommUid &&
                  !m.isRead
              );

          seenDirectMsgIdsRef.current = new Set(list.map((m) => m.id));
          isFirstMsgLoadRef.current = false;
          setDirectMessages(list);

          if (newlyArrived.length > 0) {
            playAlertChime();
            const latest = newlyArrived[newlyArrived.length - 1];
            setRealtimeMsgToast(latest);
            if (msgToastTimerRef.current) {
              clearTimeout(msgToastTimerRef.current);
            }
            msgToastTimerRef.current = setTimeout(() => {
              setRealtimeMsgToast(null);
            }, 12000);
          }
        },
        (error) => {
          if (isQuotaExceededError(error)) {
            return;
          }
          handleFirestoreError(error, OperationType.LIST, 'direct_messages');
          setCommsError(
            'የመልዕክት ሳጥኑን መጫን አልተቻለም፡ እባክዎ ገጹን ያድሱ ወይም እንደገና ይሞክሩ። / Unable to load messages.'
          );
        }
      );
    }

    const handleMergedAnnouncements = (list: AnnouncementRecord[]) => {
      const sorted = [...list].sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime();
        const tb = new Date(b.createdAt || 0).getTime();
        return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
      });
      const nowMs = getAccurateNowMs();
      const activeTokens = sorted
        .filter((a) => {
          const expMs = new Date(a.expiresAt).getTime();
          return a.isActive && !Number.isNaN(expMs) && expMs > nowMs;
        })
        .map((a) => `${a.id}:${a.updatedAt || a.createdAt}`);

      if (profile.role !== 'regional_police') {
        let storedAck: Record<string, string> = {};
        try {
          const raw = window.localStorage.getItem(`begu_ack_ann_${activeCommUid}`);
          storedAck = raw ? JSON.parse(raw) : {};
        } catch {
          storedAck = {};
        }
        const hasUnackedActive = sorted.some((a) => {
          const expMs = new Date(a.expiresAt).getTime();
          if (!a.isActive || Number.isNaN(expMs) || expMs <= nowMs) return false;
          return storedAck[a.id] !== (a.updatedAt || a.createdAt);
        });
        const hasNewRealtimeAnn =
          !isFirstAnnLoadRef.current &&
          activeTokens.some((t) => !seenAnnTokensRef.current.has(t));

        if ((isFirstAnnLoadRef.current && hasUnackedActive) || hasNewRealtimeAnn) {
          if (hasNewRealtimeAnn) {
            playAlertChime();
            setBannerAnnouncementDismissed(false);
          }
          setShowAnnouncementPopup(true);
        }
      }

      seenAnnTokensRef.current = new Set(activeTokens);
      isFirstAnnLoadRef.current = false;
      setAnnouncements(sorted);
    };

    // Announcements: converted from 2 live onSnapshot listeners -> TTL-cached getDocs + gentle 15-min background check
    const annCacheKey = `announcements::${profile.role}`;
    const fetchAnnouncementsOnce = async (trigger: 'initial' | 'background' = 'initial') => {
      if (isEffectCancelled) return;
      const cached = await getCachedCollectionSnapshot<AnnouncementRecord>(annCacheKey);
      if (isEffectCancelled) return;
      if (cached?.items?.length) {
        handleMergedAnnouncements(cached.items);
      }
      if (cached && isTimestampFresh(cached.updatedAt, ANNOUNCEMENTS_CACHE_TTL_MS)) {
        return;
      }
      if (trigger === 'background' ? !canRunAutoSync(profile.role) : !canRunOptionalReadSync(profile.role)) {
        return;
      }
      if (!claimQueryCooldown(`ann_fetch_${profile.role}`, 120_000)) return;

      try {
        let mergedList: AnnouncementRecord[] = [];
        if (profile.role === 'regional_police') {
          const snap = await getDocs(query(collection(db, 'announcements'), limit(30)));
          if (isEffectCancelled) return;
          recordFirestoreReads(snap.size, profile.role);
          mergedList = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
        } else {
          const roleAudience = profile.role === 'receptionist' ? 'hotels' : 'police';
          const annLimit = profile.role === 'receptionist' ? 10 : 20;
          const [allSnap, roleSnap] = await Promise.all([
            getDocs(query(collection(db, 'announcements'), where('targetAudience', '==', 'all'), limit(annLimit))),
            getDocs(query(collection(db, 'announcements'), where('targetAudience', '==', roleAudience), limit(annLimit))),
          ]);
          if (isEffectCancelled) return;
          recordFirestoreReads(allSnap.size + roleSnap.size, profile.role);
          const map = new Map<string, AnnouncementRecord>();
          allSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as any) }));
          roleSnap.docs.forEach((d) => map.set(d.id, { id: d.id, ...(d.data() as any) }));
          mergedList = Array.from(map.values());
        }
        handleMergedAnnouncements(mergedList);
        void saveCachedCollectionSnapshot(annCacheKey, mergedList);
      } catch (error) {
        handleReadErrorSafely(error, OperationType.LIST, 'announcements');
      }
    };

    void fetchAnnouncementsOnce('initial');
    const annInterval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      void fetchAnnouncementsOnce('background');
    }, ANNOUNCEMENTS_CACHE_TTL_MS);

    // Single-document summary counter listener (only for police roles — receptionists skip this to avoid read amplification & congestion)
    const myScopeStatKey = getUserScopeStatKey(profile, user?.uid);
    let unsubDailyStats = () => {};
    if (profile.role !== 'receptionist') {
      unsubDailyStats = onSnapshot(
        doc(db, 'stats', 'daily'),
        (statSnap) => {
          if (isEffectCancelled) return;
          const isFromCache = Boolean(statSnap.metadata?.fromCache);
          if (!isFromCache) {
            recordFirestoreReads(1, profile.role);
          }
          if (statSnap.exists()) {
            const data = statSnap.data() || {};
            const nextTotal = Number(data.totalReports || 0);
            const scopeCountsObj =
              data.scopeCounts && typeof data.scopeCounts === 'object' ? data.scopeCounts : null;
            const hasMyScopeKey =
              Boolean(myScopeStatKey) &&
              Boolean(scopeCountsObj) &&
              Object.prototype.hasOwnProperty.call(scopeCountsObj, myScopeStatKey);
            const nextScopeCount = hasMyScopeKey ? Number(scopeCountsObj[myScopeStatKey] || 0) : null;
            if (!isFromCache && nextScopeCount !== null) {
              currentScopeStatCountRef.current = nextScopeCount;
            }

            const nextDailyCounts =
              data.dailyCounts && typeof data.dailyCounts === 'object' ? data.dailyCounts : {};
            const nextLastDate = String(data.lastDate || '');
            setDailyStatsDoc({
              totalReports: nextTotal,
              dailyCounts: nextDailyCounts,
              lastDate: nextLastDate,
              loaded: true,
            });
            if (typeof window !== 'undefined') {
              try {
                window.localStorage.setItem(
                  SAVED_DAILY_COUNTS_CACHE_KEY,
                  JSON.stringify({
                    totalReports: nextTotal,
                    dailyCounts: nextDailyCounts,
                    lastDate: nextLastDate,
                  })
                );
              } catch {
                // Ignore storage quota errors
              }
            }
            if (!isFromCache) {
              if (
                profile.role === 'regional_police' &&
                ((prevStatsTotalRef.current !== null && nextTotal > prevStatsTotalRef.current) ||
                  (prevStatsTotalRef.current === null &&
                    nextTotal > reportsMapRef.current.size &&
                    Boolean(cacheMetaRef.current.newestCreatedAt)))
              ) {
                if (deltaFetchTimerRef.current) {
                  clearTimeout(deltaFetchTimerRef.current);
                }
                deltaFetchTimerRef.current = setTimeout(() => {
                  regionalDeltaSyncRef.current();
                }, 150);
              } else if (
                ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(profile.role)
              ) {
                const shouldTriggerScopedSync =
                  nextScopeCount !== null
                    ? (prevScopeStatCountRef.current !== null &&
                        nextScopeCount > prevScopeStatCountRef.current) ||
                      (prevScopeStatCountRef.current === null &&
                        (lastSyncedScopeStatCountRef.current === null
                          ? !scopedArchiveCompleteRef.current ||
                            nextScopeCount > reportsMapRef.current.size
                          : nextScopeCount > lastSyncedScopeStatCountRef.current))
                    : (prevStatsTotalRef.current !== null && nextTotal > prevStatsTotalRef.current) ||
                      (prevStatsTotalRef.current === null &&
                        (lastScopedStatsTotalRef.current === null ||
                          nextTotal > lastScopedStatsTotalRef.current ||
                          !scopedArchiveCompleteRef.current));

                if (shouldTriggerScopedSync) {
                  if (deltaFetchTimerRef.current) {
                    clearTimeout(deltaFetchTimerRef.current);
                  }
                  deltaFetchTimerRef.current = setTimeout(() => {
                    scopedRefreshRef.current('stats');
                  }, 150);
                }
              }
            }
            if (!isFromCache) {
              prevStatsTotalRef.current = nextTotal;
              dailyStatsTotalRef.current = nextTotal;
              if (nextScopeCount !== null) {
                prevScopeStatCountRef.current = nextScopeCount;
              }
              if (lastScopedStatsTotalRef.current === null) {
                lastScopedStatsTotalRef.current = nextTotal;
              }
              if (
                profile.role === 'regional_police' &&
                totalCountVerifiedUidRef.current !== (user?.uid || 'regional') &&
                canRunAutoSync(profile.role)
              ) {
                totalCountVerifiedUidRef.current = user?.uid || 'regional';
                void (async () => {
                  try {
                    const todayKey = getEthiopiaDayKey(getAccurateNow());
                    const { startIso, endIso } = getEthiopiaDayUtcRange(todayKey);
                    const [totalAgg, todayAgg] = await Promise.all([
                      getCountFromServer(collection(db, 'reports')),
                      getCountFromServer(
                        query(
                          collection(db, 'reports'),
                          where('createdAt', '>=', startIso),
                          where('createdAt', '<=', endIso)
                        )
                      ),
                    ]);
                    const serverTotal = totalAgg.data().count || 0;
                    const serverToday = todayAgg.data().count || 0;
                    recordFirestoreReads(Math.max(1, Math.ceil(serverTotal / 1000)) + 1, profile.role);
                    updateExactTotalCount(serverTotal);

                    const existingTodayCount = Number(data.dailyCounts?.[todayKey] || 0);
                    const needs12to12Migration = data.dayWindowVersion !== '12to12_v1';
                    if (
                      needs12to12Migration ||
                      serverTotal > nextTotal ||
                      serverToday > existingTodayCount ||
                      !data.seededAt
                    ) {
                      const nowIso = getAccurateNow().toISOString();
                      await setDoc(
                        doc(db, 'stats', 'daily'),
                        {
                          totalReports: Math.max(serverTotal, nextTotal),
                          lastDate: todayKey,
                          dayWindowVersion: '12to12_v1',
                          dailyCounts: {
                            [todayKey]: needs12to12Migration
                              ? serverToday
                              : Math.max(serverToday, existingTodayCount),
                          },
                          seededAt: data.seededAt || nowIso,
                          updatedAt: nowIso,
                        },
                        { merge: true }
                      );
                    }
                  } catch (reconcileErr) {
                    if (isQuotaExceededError(reconcileErr)) {
                      markServerReadQuotaPaused();
                    }
                  }
                })();
              }
            }
          } else if (!isFromCache && profile.role === 'regional_police' && !statsBootstrapAttemptedRef.current) {
            statsBootstrapAttemptedRef.current = true;
            totalCountVerifiedUidRef.current = user?.uid || 'regional';
            void (async () => {
              try {
                const todayKey = getEthiopiaDayKey(getAccurateNow());
                const { startIso, endIso } = getEthiopiaDayUtcRange(todayKey);
                const [totalAgg, todayAgg] = await Promise.all([
                  getCountFromServer(collection(db, 'reports')),
                  getCountFromServer(
                    query(
                      collection(db, 'reports'),
                      where('createdAt', '>=', startIso),
                      where('createdAt', '<=', endIso)
                    )
                  ),
                ]);
                const totalCount = totalAgg.data().count || 0;
                const todayCount = todayAgg.data().count || 0;
                recordFirestoreReads(Math.max(1, Math.ceil(totalCount / 1000)) + 1, profile.role);
                updateExactTotalCount(totalCount);
                const nowIso = getAccurateNow().toISOString();
                await setDoc(
                  doc(db, 'stats', 'daily'),
                  {
                    totalReports: totalCount,
                    lastDate: todayKey,
                    dayWindowVersion: '12to12_v1',
                    dailyCounts: { [todayKey]: todayCount },
                    seededAt: nowIso,
                    updatedAt: nowIso,
                  },
                  { merge: true }
                );
              } catch (seedErr) {
                if (isQuotaExceededError(seedErr)) {
                  markServerWriteQuotaPaused();
                } else {
                  handleReadErrorSafely(seedErr, OperationType.WRITE, 'stats/daily');
                }
              }
            })();
          }
        },
        (error) => {
          handleReadErrorSafely(error, OperationType.GET, 'stats/daily');
        }
      );
    }

    const handleMobileWakeSync = () => {
      if (isEffectCancelled) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      const now = Date.now();
      if (now - lastWakeSyncAtRef.current < 3_000) return;
      lastWakeSyncAtRef.current = now;
      if (profile.role === 'regional_police') {
        regionalDeltaSyncRef.current();
      } else {
        scopedRefreshRef.current('wake');
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleMobileWakeSync);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleMobileWakeSync);
      window.addEventListener('pageshow', handleMobileWakeSync);
      window.addEventListener('online', handleMobileWakeSync);
    }

    return () => {
      isEffectCancelled = true;
      scopedRefreshRef.current = () => {};
      scopedUsersRefreshRef.current = () => {};
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleMobileWakeSync);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleMobileWakeSync);
        window.removeEventListener('pageshow', handleMobileWakeSync);
        window.removeEventListener('online', handleMobileWakeSync);
      }
      if (scopedInterval) clearInterval(scopedInterval);
      clearInterval(annInterval);
      if (deltaFetchTimerRef.current) {
        clearTimeout(deltaFetchTimerRef.current);
      }
      unsubDailyStats();
      unsubDirectMessages();
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      if (msgToastTimerRef.current) {
        clearTimeout(msgToastTimerRef.current);
      }
    };
  }, [profile, user]);

  const syncStatsDailyFromCounts = React.useCallback(async () => {
    if (profile?.role !== 'regional_police') return;
    if (!canRunOptionalReadSync(profile.role)) return;
    setIsSyncingStatsCounter(true);
    try {
      const todayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
      const { startIso, endIso } = getEthiopiaDayUtcRange(todayKey);
      const [totalAgg, todayAgg] = await Promise.all([
        getCountFromServer(collection(db, 'reports')),
        getCountFromServer(
          query(
            collection(db, 'reports'),
            where('createdAt', '>=', startIso),
            where('createdAt', '<=', endIso)
          )
        ),
      ]);
      const totalCount = totalAgg.data().count || 0;
      const todayCount = todayAgg.data().count || 0;
      recordFirestoreReads(Math.max(1, Math.ceil(totalCount / 1000)) + 1, profile.role);
      updateExactTotalCount(totalCount);
      const nowIso = getAccurateNow().toISOString();
      await setDoc(
        doc(db, 'stats', 'daily'),
        {
          totalReports: totalCount,
          lastDate: todayKey,
          dayWindowVersion: '12to12_v1',
          dailyCounts: { [todayKey]: todayCount },
          seededAt: nowIso,
          updatedAt: nowIso,
        },
        { merge: true }
      );
    } catch (err) {
      if (!isQuotaExceededError(err)) {
        handleFirestoreError(err, OperationType.WRITE, 'stats/daily');
      }
    } finally {
      setIsSyncingStatsCounter(false);
    }
  }, [profile?.role, currentDayKey]);

  // Low-read exact aggregation backfill for EVERY day from Day 1 to Today (uses getCountFromServer = 1 read per 1,000 docs)
  const saveAllDailyCountsExact = React.useCallback(
    async (opts?: { forceAll?: boolean }) => {
      if (profile?.role !== 'regional_police') return;
      if (dailyCountsBackfillProgress.running) return;
      if (!canRunOptionalReadSync(profile.role)) {
        setDailyCountsBackfillProgress({
          running: false,
          done: 0,
          total: 0,
          error: 'የዕለቱ የሪድ ገደብ ላይ ተደርሷል። ነገ እንደገና ይሞክሩ!',
        });
        return;
      }

      const forceAll = Boolean(opts?.forceAll);
      setDailyCountsBackfillProgress({ running: true, done: 0, total: 0, error: null });

      try {
        const todayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
        const [oldestSnap, totalAgg] = await Promise.all([
          getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'asc'), limit(1))),
          getCountFromServer(collection(db, 'reports')),
        ]);
        const serverTotal = totalAgg.data().count || 0;
        recordFirestoreReads(Math.max(1, Math.ceil(serverTotal / 1000)) + (oldestSnap.size || 0), profile.role);
        updateExactTotalCount(serverTotal);

        let earliestDayKey = todayKey;
        const oldestCreated = oldestSnap.docs[0]?.data()?.createdAt;
        if (oldestCreated) {
          const parsed = new Date(oldestCreated);
          if (!Number.isNaN(parsed.getTime())) {
            earliestDayKey = getEthiopiaDayKey(parsed);
          }
        }
        Object.keys(dailyStatsDoc.dailyCounts || {}).forEach((dk) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(dk) && dk < earliestDayKey) {
            earliestDayKey = dk;
          }
        });

        const startDate = new Date(parseEthiopiaDayKeyToNoonUtc(earliestDayKey));
        const endDate = new Date(parseEthiopiaDayKeyToNoonUtc(todayKey));
        const spanDays = Math.max(
          1,
          Math.min(1500, Math.ceil((endDate.getTime() - startDate.getTime()) / 86400000) + 1)
        );
        const allDays = enumerateCalendarDaysDescending(startDate, endDate, spanDays);

        const existingCounts = dailyStatsDoc.dailyCounts || {};
        const daysToCount = allDays.filter((d) => {
          if (forceAll) return true;
          if (d.dateKey === todayKey) return true;
          return !Object.prototype.hasOwnProperty.call(existingCounts, d.dateKey);
        });

        const mergedCounts: Record<string, number> = { ...existingCounts };
        setDailyCountsBackfillProgress({ running: true, done: 0, total: daysToCount.length, error: null });

        const BATCH_SIZE = 6;
        for (let i = 0; i < daysToCount.length; i += BATCH_SIZE) {
          if (!canRunOptionalReadSync(profile.role)) {
            setDailyCountsBackfillProgress({
              running: false,
              done: i,
              total: daysToCount.length,
              error: 'የዕለቱ የሪድ ገደብ ላይ ስለደረሰ የተቆጠሩት ቀናት ብቻ ተቀምጠዋል!',
            });
            return;
          }
          const slice = daysToCount.slice(i, i + BATCH_SIZE);
          const batchPatch: Record<string, number> = {};
          let batchReads = 0;

          const results = await Promise.all(
            slice.map(async (day) => {
              const { startIso, endIso } = getEthiopiaDayUtcRange(day.dateKey);
              const agg = await getCountFromServer(
                query(
                  collection(db, 'reports'),
                  where('createdAt', '>=', startIso),
                  where('createdAt', '<=', endIso)
                )
              );
              const cnt = agg.data().count || 0;
              batchReads += Math.max(1, Math.ceil(cnt / 1000));
              return { dateKey: day.dateKey, count: cnt };
            })
          );

          recordFirestoreReads(batchReads, profile.role);
          results.forEach(({ dateKey, count }) => {
            mergedCounts[dateKey] = count;
            batchPatch[dateKey] = count;
          });

          const nowIso = getAccurateNow().toISOString();
          await setDoc(
            doc(db, 'stats', 'daily'),
            {
              totalReports: serverTotal,
              lastDate: todayKey,
              dayWindowVersion: '12to12_v1',
              dailyCounts: batchPatch,
              updatedAt: nowIso,
            },
            { merge: true }
          );

          const nextState = {
            totalReports: serverTotal,
            dailyCounts: { ...mergedCounts },
            lastDate: todayKey,
            loaded: true,
          };
          setDailyStatsDoc(nextState);
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.setItem(SAVED_DAILY_COUNTS_CACHE_KEY, JSON.stringify(nextState));
            } catch {
              // Ignore storage quota errors
            }
          }

          setDailyCountsBackfillProgress({
            running: true,
            done: Math.min(i + slice.length, daysToCount.length),
            total: daysToCount.length,
            error: null,
          });
        }

        setDailyCountsBackfillProgress({
          running: false,
          done: daysToCount.length,
          total: daysToCount.length,
          error: null,
        });
      } catch (err: any) {
        setDailyCountsBackfillProgress({
          running: false,
          done: 0,
          total: 0,
          error: isQuotaExceededError(err)
            ? 'የዕለቱ የሪድ ገደብ ላይ ተደርሷል።'
            : 'የቀናት ድምር ማስቀመጥ አልተቻለም። እባክዎ ደግመው ይሞክሩ።',
        });
      }
    },
    [profile?.role, currentDayKey, dailyStatsDoc.dailyCounts, dailyCountsBackfillProgress.running, updateExactTotalCount]
  );

  const loadAllReportsArchive = React.useCallback(
    async (opts?: { forceRefresh?: boolean }) => {
      if (profile?.role !== 'regional_police') return;
      const forceRefresh = Boolean(opts?.forceRefresh);

      if (allArchiveLoadedRef.current && !forceRefresh) {
        allArchiveMapRef.current.forEach((val, key) => {
          reportsMapRef.current.set(key, val);
          seenReportIdsRef.current.add(key);
        });
        const merged = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
          compareReportsChronological(a, b, 'desc')
        );
        reportsCountRef.current = merged.length;
        setReports(merged);
        setNotifications(merged.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
        setHasMoreReports(false);
        if (
          dailyStatsTotalRef.current !== null &&
          dailyStatsTotalRef.current > merged.length &&
          cacheMetaRef.current.newestCreatedAt
        ) {
          regionalDeltaSyncRef.current();
        }
        return;
      }

      if (archiveLoadingPromiseRef.current && !forceRefresh) {
        return archiveLoadingPromiseRef.current;
      }

      if (!canRunOptionalReadSync(profile.role)) {
        setSparkQuotaNotice(
          isServerReadQuotaPaused()
            ? 'የሰርቨር ሪድ ገደብ በመጠበቅ ላይ ስለሆነ ተጨማሪ ንባብ ለጊዜው ታግዷል። የተጫኑት ሪፖርቶች እና አዳዲስ መላክ ይቀጥላሉ!'
            : `የዕለቱ የሪድ ገደብ (${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()}) ላይ ስለደረሰ ተጨማሪ የቆዩ መዝገቦችን መጫን ታግዷል። የተላኩ አዳዲስ ሪፖርቶች ግን ያለችግር ይገባሉ!`
        );
        return;
      }

      const run = (async () => {
        setIsLoadingAllReports(true);
        try {
          if (forceRefresh) {
            allArchiveMapRef.current.clear();
            allArchiveLoadedRef.current = false;
            setSparkQuotaNotice(null);
          }

          if (
            !forceRefresh &&
            dailyStatsTotalRef.current !== null &&
            dailyStatsTotalRef.current > 0 &&
            allArchiveMapRef.current.size >= dailyStatsTotalRef.current
          ) {
            allArchiveMapRef.current.forEach((val, key) => {
              reportsMapRef.current.set(key, val);
              seenReportIdsRef.current.add(key);
            });
            const merged = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
              compareReportsChronological(a, b, 'desc')
            );
            allArchiveLoadedRef.current = true;
            reportsCountRef.current = merged.length;
            setReports(merged);
            setNotifications(merged.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
            setHasMoreReports(false);
            return;
          }

          const scopeKey = buildReportScopeKey(user?.uid, profile);
          const BATCH_SIZE = 250;
          let cursor: QueryDocumentSnapshot<DocumentData> | null = forceRefresh
            ? null
            : oldestReportCursorRef.current;
          const oldestCachedCreatedAt =
            !forceRefresh && !cursor ? contiguousTailCreatedAtRef.current : '';

          let keepGoing = true;
          let pausedByBudget = false;
          let batchesLoaded = 0;
          while (keepGoing) {
            if (!canRunOptionalReadSync(profile.role)) {
              pausedByBudget = true;
              setSparkQuotaNotice(
                `የዕለቱን ${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()} የሪድ ገደብ ለመጠበቅ ተጨማሪ የቆዩ መዝገቦችን መጫን ታግዷል። የተጫኑት መዝገቦች ተቀምጠዋል፣ አዳዲስ ሪፖርቶችም ያለችግር ይገባሉ!`
              );
              break;
            }
            const batchQuery: Query<DocumentData> = cursor
              ? query(
                  collection(db, 'reports'),
                  orderBy('createdAt', 'desc'),
                  startAfter(cursor),
                  limit(BATCH_SIZE)
                )
              : oldestCachedCreatedAt
                ? query(
                    collection(db, 'reports'),
                    where('createdAt', '<', oldestCachedCreatedAt),
                    orderBy('createdAt', 'desc'),
                    limit(BATCH_SIZE)
                  )
                : query(
                    collection(db, 'reports'),
                    orderBy('createdAt', 'desc'),
                    limit(BATCH_SIZE)
                  );

            const snap = await getDocs(batchQuery);
            recordUniqueDocumentReads(
              snap.docs.map((d) => `report::${d.id}`),
              profile.role
            );
            if (snap.empty) {
              keepGoing = false;
              break;
            }

            const photoBatch: { id: string; idCardUrl: string }[] = [];
            snap.docs.forEach((d) => {
              const raw = { id: d.id, ...d.data() };
              const { lightReport, extractedPhoto } = stripReportForListCache(raw);
              if (extractedPhoto && raw.id) {
                reportPhotoMapRef.current.set(raw.id, extractedPhoto);
                photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
              }
              allArchiveMapRef.current.set(d.id, lightReport);
              reportsMapRef.current.set(d.id, lightReport);
              seenReportIdsRef.current.add(d.id);
            });
            if (photoBatch.length > 0) {
              saveCachedReportPhotosBatch(photoBatch);
            }

            const sortedBatch = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
              compareReportsChronological(a, b, 'desc')
            );
            reportsCountRef.current = sortedBatch.length;
            setReports(sortedBatch);
            setNotifications(sortedBatch.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));

            cursor = snap.docs[snap.docs.length - 1];
            oldestReportCursorRef.current = cursor;
            const tailCreatedAt = String(cursor.data()?.createdAt || '');
            if (tailCreatedAt) {
              contiguousTailCreatedAtRef.current = tailCreatedAt;
            }
            batchesLoaded += 1;

            if (batchesLoaded % 4 === 0 && sortedBatch.length > 0) {
              const nowIso = new Date().toISOString();
              void saveCachedReportSnapshot(scopeKey, {
                reports: sortedBatch,
                newestCreatedAt: sortedBatch[0]?.createdAt || nowIso,
                lastStaySyncAt: nowIso,
                fullSyncAt: Date.now(),
                contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
                exactTotalCount: exactTotalCountRef.current,
                archiveComplete: false,
              });
            }

            if (snap.docs.length < BATCH_SIZE) {
              keepGoing = false;
            }
          }

          if (!keepGoing && !pausedByBudget) {
            allArchiveLoadedRef.current = true;
            setHasMoreReports(false);
          } else if (pausedByBudget) {
            setHasMoreReports(true);
          }
          hasLoadedMorePagesRef.current = true;

          const finalSorted = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
            compareReportsChronological(a, b, 'desc')
          );
          if (finalSorted.length > 0) {
            if (!keepGoing && !pausedByBudget && (exactTotalCountRef.current === null || finalSorted.length > exactTotalCountRef.current)) {
              updateExactTotalCount(finalSorted.length);
            }
            const newest = finalSorted[0]?.createdAt || new Date().toISOString();
            const nowIso = new Date().toISOString();
            cacheMetaRef.current = { newestCreatedAt: newest, lastStaySyncAt: nowIso, fullSyncAt: Date.now() };
            void saveCachedReportSnapshot(scopeKey, {
              reports: finalSorted,
              newestCreatedAt: newest,
              lastStaySyncAt: nowIso,
              fullSyncAt: Date.now(),
              contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
              exactTotalCount: exactTotalCountRef.current,
              archiveComplete: allArchiveLoadedRef.current,
            });
          }
        } catch (err) {
          handleReadErrorSafely(err, OperationType.LIST, 'reports/allArchive');
        } finally {
          setIsLoadingAllReports(false);
          archiveLoadingPromiseRef.current = null;
        }
      })();

      archiveLoadingPromiseRef.current = run;
      return run;
    },
    [profile, user?.uid, handleReadErrorSafely]
  );

  // Delta-synced getDocs report feed for regional_police (ZERO permanent onSnapshot listener on reports)
  useEffect(() => {
    if (!profile || profile.role !== 'regional_police') return;

    let cancelled = false;
    const scopeKey = buildReportScopeKey(user?.uid, profile);
    const isExplicitForceSync = archiveSyncTrigger !== lastArchiveSyncTriggerHandledRef.current;
    lastArchiveSyncTriggerHandledRef.current = archiveSyncTrigger;

    const stripAndCacheBatch = (rawDocs: any[]) => {
      const photoBatch: { id: string; idCardUrl: string }[] = [];
      const lightDocs = rawDocs.map((raw) => {
        const { lightReport, extractedPhoto } = stripReportForListCache(raw);
        if (extractedPhoto && raw.id) {
          reportPhotoMapRef.current.set(raw.id, extractedPhoto);
          photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
        }
        return lightReport;
      });
      if (photoBatch.length > 0) {
        saveCachedReportPhotosBatch(photoBatch);
      }
      return lightDocs;
    };

    const commitMapAndCache = (opts?: { notifyNew?: any[] }) => {
      if (cancelled) return;
      if (opts?.notifyNew && opts.notifyNew.length > 0) {
        playAlertChime();
        const latestReport = opts.notifyNew[0];
        setRealtimeToast({ report: latestReport, count: opts.notifyNew.length });
        if (toastTimerRef.current) {
          clearTimeout(toastTimerRef.current);
        }
        toastTimerRef.current = setTimeout(() => {
          setRealtimeToast(null);
        }, 10000);
        setLiveAlertReports((prev) => {
          const existingIds = new Set(opts.notifyNew!.map((n: any) => n.id));
          return [...opts.notifyNew!, ...prev.filter((p) => !existingIds.has(p.id))].slice(0, 10);
        });
      }

      isFirstLoad.current = false;
      const sorted = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
        compareReportsChronological(a, b, 'desc')
      );
      reportsCountRef.current = sorted.length;
      setReports(sorted);
      setNotifications(sorted.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
      const newestCreatedAt =
        sorted[0]?.createdAt || cacheMetaRef.current.newestCreatedAt || new Date().toISOString();
      const nowIso = new Date().toISOString();
      cacheMetaRef.current = {
        newestCreatedAt,
        lastStaySyncAt: nowIso,
        fullSyncAt: cacheMetaRef.current.fullSyncAt || Date.now(),
      };
      void saveCachedReportSnapshot(scopeKey, {
        reports: sorted,
        newestCreatedAt,
        lastStaySyncAt: nowIso,
        fullSyncAt: Date.now(),
        contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
        exactTotalCount: exactTotalCountRef.current,
        archiveComplete: allArchiveLoadedRef.current,
      });
    };

    const runDeltaSyncFromStats = async () => {
      if (cancelled) return;
      if (!canRunAutoSync(profile.role)) return;
      const newestCursor = cacheMetaRef.current.newestCreatedAt;
      if (!newestCursor) return;
      if (!claimQueryCooldown('regional_delta_sync', 350)) return;
      try {
        const deltaSnap = await getDocs(
          query(
            collection(db, 'reports'),
            where('createdAt', '>', newestCursor),
            orderBy('createdAt', 'desc'),
            limit(100)
          )
        );
        recordUniqueDocumentReads(
          deltaSnap.docs.map((d) => `report::${d.id}`),
          profile.role
        );
        if (cancelled || deltaSnap.empty) return;
        const rawDocs = deltaSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const lightDocs = stripAndCacheBatch(rawDocs);
        const newlyAdded = lightDocs.filter((r: any) => !seenReportIdsRef.current.has(r.id));
        lightDocs.forEach((r) => {
          if (r?.id) {
            reportsMapRef.current.set(r.id, r);
            allArchiveMapRef.current.set(r.id, r);
            seenReportIdsRef.current.add(r.id);
          }
        });
        const deltaTodayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
        fetchedDayKeysRef.current.set(deltaTodayKey, {
          statsTotalAtFetch: dailyStatsTotalRef.current,
          fetchedAt: Date.now(),
        });
        commitMapAndCache({ notifyNew: newlyAdded });
      } catch (err) {
        handleReadErrorSafely(err, OperationType.LIST, 'reports/delta');
      }
    };

    regionalDeltaSyncRef.current = () => {
      void runDeltaSyncFromStats();
    };

    void (async () => {
      const cachedSnap = await getCachedReportSnapshot(scopeKey);
      if (cancelled) return;

      if (reportFeedMode === 'today') {
        const todayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
        const { startIso, endIso } = getEthiopiaDayUtcRange(todayKey);
        const fetchedTodayInfo = fetchedDayKeysRef.current.get(todayKey);
        const alreadyFetchedCurrentToday =
          Boolean(fetchedTodayInfo) &&
          (dailyStatsTotalRef.current === null ||
            fetchedTodayInfo?.statsTotalAtFetch === null ||
            dailyStatsTotalRef.current <= (fetchedTodayInfo?.statsTotalAtFetch ?? 0));

        // Hydrate today's reports into cumulative map without discarding already-cached past days
        const mergeSourceIntoMaps = (list: any[]) => {
          list.forEach((r) => {
            if (r?.id) {
              if (!reportsMapRef.current.has(r.id)) {
                reportsMapRef.current.set(r.id, r);
              }
              if (!allArchiveMapRef.current.has(r.id)) {
                allArchiveMapRef.current.set(r.id, r);
              }
              seenReportIdsRef.current.add(r.id);
            }
          });
        };
        mergeSourceIntoMaps(Array.from(allArchiveMapRef.current.values()));
        mergeSourceIntoMaps(cachedSnap?.reports || []);
        if (reportsMapRef.current.size > 0) {
          const preSorted = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
            compareReportsChronological(a, b, 'desc')
          );
          reportsCountRef.current = preSorted.length;
          setReports(preSorted);
        }

        const shouldFetchToday =
          isExplicitForceSync ||
          (!allArchiveLoadedRef.current &&
            !alreadyFetchedCurrentToday &&
            claimQueryCooldown(`regional_today_${todayKey}`, 45_000));

        if (!shouldFetchToday) {
          if (
            allArchiveLoadedRef.current &&
            dailyStatsTotalRef.current !== null &&
            dailyStatsTotalRef.current > reportsMapRef.current.size &&
            cacheMetaRef.current.newestCreatedAt
          ) {
            void runDeltaSyncFromStats();
          }
          setHasMoreReports(false);
          return;
        }
        if (!canRunOptionalReadSync(profile.role)) {
          setSparkQuotaNotice(
            `የዕለቱን ${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()} የሪድ ገደብ ለመጠበቅ ተጨማሪ ንባብ ታግዷል። የተቀመጡት እና አዳዲስ መላክ ይቀጥላሉ!`
          );
          setHasMoreReports(false);
          return;
        }
        try {
          const todaySnap = await getDocs(
            query(
              collection(db, 'reports'),
              where('createdAt', '>=', startIso),
              where('createdAt', '<=', endIso),
              orderBy('createdAt', 'desc'),
              limit(120)
            )
          );
          recordUniqueDocumentReads(
            todaySnap.docs.map((d) => `report::${d.id}`),
            profile.role
          );
          if (cancelled) return;
          const rawDocs = todaySnap.docs.map((d) => ({ id: d.id, ...d.data() }));
          const lightDocs = stripAndCacheBatch(rawDocs);
          lightDocs.forEach((r) => {
            if (r?.id) {
              reportsMapRef.current.set(r.id, r);
              allArchiveMapRef.current.set(r.id, r);
              seenReportIdsRef.current.add(r.id);
            }
          });
          fetchedDayKeysRef.current.set(todayKey, {
            statsTotalAtFetch: dailyStatsTotalRef.current,
            fetchedAt: Date.now(),
          });
          setHasMoreReports(false);
          isFirstLoad.current = false;
          commitMapAndCache();
        } catch (err) {
          handleReadErrorSafely(err, OperationType.LIST, 'reports/today');
        }
        return;
      }

      if (reportFeedMode === 'all') {
        await loadAllReportsArchive({ forceRefresh: isExplicitForceSync });
        return;
      }

      // Default 'latest' (Recent) mode: Delta Sync if cached, else bounded getDocs(limit(100))
      const cachedReports = cachedSnap?.reports || [];
      const newestCachedAt = cacheMetaRef.current.newestCreatedAt || cachedSnap?.newestCreatedAt || '';
      const lastStaySyncAt = cacheMetaRef.current.lastStaySyncAt || cachedSnap?.lastStaySyncAt || '';

      if (cachedReports.length > 0 && newestCachedAt && !isExplicitForceSync) {
        if (canRunAutoSync(profile.role) && claimQueryCooldown('regional_recent_delta', 2_000)) {
          try {
            const [newSnap, staySnap] = await Promise.all([
              getDocs(
                query(
                  collection(db, 'reports'),
                  where('createdAt', '>', newestCachedAt),
                  orderBy('createdAt', 'desc'),
                  limit(REPORTS_FETCH_LIMIT)
                )
              ),
              lastStaySyncAt
                ? getDocs(
                    query(
                      collection(db, 'reports'),
                      where('stayUpdatedAt', '>', lastStaySyncAt),
                      orderBy('stayUpdatedAt', 'desc'),
                      limit(100)
                    )
                  )
                : Promise.resolve(null),
            ]);
            recordUniqueDocumentReads(
              [
                ...newSnap.docs.map((d) => `report::${d.id}`),
                ...(staySnap ? staySnap.docs.map((d) => `report::${d.id}`) : []),
              ],
              profile.role
            );
            if (cancelled) return;

            const newRaw = newSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
            const stayRaw = staySnap ? staySnap.docs.map((d) => ({ id: d.id, ...d.data() })) : [];
            const newLight = stripAndCacheBatch(newRaw);
            const stayLight = stripAndCacheBatch(stayRaw);

            const newlyAdded = newLight.filter((r: any) => !seenReportIdsRef.current.has(r.id));
            [...newLight, ...stayLight].forEach((r) => {
              if (r?.id) {
                reportsMapRef.current.set(r.id, r);
                allArchiveMapRef.current.set(r.id, r);
                seenReportIdsRef.current.add(r.id);
              }
            });
            setHasMoreReports(
              dailyStatsTotalRef.current !== null
                ? reportsMapRef.current.size < dailyStatsTotalRef.current
                : reportsMapRef.current.size >= REPORTS_FETCH_LIMIT
            );
            commitMapAndCache({ notifyNew: newlyAdded });
          } catch (err) {
            handleReadErrorSafely(err, OperationType.LIST, 'reports/recentDelta');
          }
        } else if (!canRunAutoSync(profile.role)) {
          setHasMoreReports(
            dailyStatsTotalRef.current !== null
              ? reportsMapRef.current.size < dailyStatsTotalRef.current
              : reportsMapRef.current.size >= REPORTS_FETCH_LIMIT
          );
        }
        return;
      }

      // Cold cache or explicit refresh: load bounded recent batch only (never auto-dump full archive)
      if (!isExplicitForceSync && !claimQueryCooldown('regional_recent_cold', 2_000)) {
        return;
      }
      if (!canRunOptionalReadSync(profile.role)) {
        setSparkQuotaNotice(
          `የዕለቱን ${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()} የሪድ ገደብ ለመጠበቅ ተጨማሪ ንባብ ታግዷል። የተቀመጡት መዝገቦች ብቻ ይታያሉ፣ አዳዲስ መላክ ይቀጥላሉ!`
        );
        return;
      }
      try {
        const snap = await getDocs(
          query(
            collection(db, 'reports'),
            orderBy('createdAt', 'desc'),
            limit(REPORTS_FETCH_LIMIT)
          )
        );
        recordUniqueDocumentReads(
          snap.docs.map((d) => `report::${d.id}`),
          profile.role
        );
        if (cancelled) return;
        const rawDocs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const lightDocs = stripAndCacheBatch(rawDocs);
        if (!hasLoadedMorePagesRef.current && !allArchiveLoadedRef.current) {
          oldestReportCursorRef.current =
            snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
          if (oldestReportCursorRef.current) {
            const tailCreatedAt = String(oldestReportCursorRef.current.data()?.createdAt || '');
            if (tailCreatedAt) {
              contiguousTailCreatedAtRef.current = tailCreatedAt;
            }
          }
          setHasMoreReports(snap.docs.length >= REPORTS_FETCH_LIMIT);
        }
        const nextMap = new Map<string, any>();
        reportsMapRef.current.forEach((existingVal, existingId) => {
          if (existingVal?._hasPendingWrites) {
            nextMap.set(existingId, existingVal);
          }
        });
        lightDocs.forEach((r) => {
          if (r?.id) {
            nextMap.set(r.id, r);
            allArchiveMapRef.current.set(r.id, r);
            seenReportIdsRef.current.add(r.id);
          }
        });
        reportsMapRef.current = nextMap;
        commitMapAndCache();
        if (snap.docs.length < REPORTS_FETCH_LIMIT) {
          allArchiveLoadedRef.current = true;
          setHasMoreReports(false);
        }
      } catch (err) {
        handleReadErrorSafely(err, OperationType.LIST, 'reports/recent');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [profile?.role, user?.uid, reportFeedMode, archiveSyncTrigger, currentDayKey, loadAllReportsArchive]);

  // Instant targeted Firestore search by Guest Name, Phone Number (with Ethiopian format variants), ID Number, or Hotel Name
  useEffect(() => {
    if (profile?.role !== 'regional_police') return;
    const rawTrimmed = reportSearchQuery.trim();
    if (rawTrimmed.length < 2) {
      setIsTargetedSearching(false);
      return;
    }
    const qLower = rawTrimmed.toLowerCase();

    // Merge already-cached archive hits into active list immediately (0 reads)
    if (allArchiveMapRef.current.size > reportsMapRef.current.size) {
      allArchiveMapRef.current.forEach((val, key) => {
        reportsMapRef.current.set(key, val);
        seenReportIdsRef.current.add(key);
      });
      const merged = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
        compareReportsChronological(a, b, 'desc')
      );
      reportsCountRef.current = merged.length;
      setReports(merged);
    }

    if (allArchiveLoadedRef.current) return;

    const searchCacheKey = `targeted_search_v2::${qLower}`;
    if (targetedSearchCacheRef.current.has(searchCacheKey)) return;
    if (!canRunOptionalReadSync(profile.role)) return;

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled || !canRunOptionalReadSync(profile.role)) return;
      if (!claimQueryCooldown(`regional_search_${qLower}`, 3_000)) return;
      targetedSearchCacheRef.current.add(searchCacheKey);

      void (async () => {
        setIsTargetedSearching(true);
        try {
          const queriesToRun: Query<DocumentData>[] = [];
          const { phoneVariants, idVariants, namePrefixes } = buildReportSearchVariants(rawTrimmed);

          // 1. Phone number exact variants (09..., +2519..., 2519..., 07...)
          phoneVariants.forEach((pv) => {
            queriesToRun.push(
              query(collection(db, 'reports'), where('phoneNumber', '==', pv), limit(30))
            );
          });

          // 2. ID Number exact variants (trimmed, UPPER, lower, compact)
          idVariants.forEach((iv) => {
            queriesToRun.push(
              query(collection(db, 'reports'), where('idNumber', '==', iv), limit(30))
            );
          });

          // 3. Guest Name prefix range lookups (Amharic & Latin case variants)
          namePrefixes.forEach((prefix) => {
            queriesToRun.push(
              query(
                collection(db, 'reports'),
                where('guestName', '>=', prefix),
                where('guestName', '<=', `${prefix}\uf8ff`),
                limit(30)
              )
            );
          });

          // 4. Exact hotelName lookup if the query matches any registered hotel
          const matchedHotel = allUsers.find(
            (u: any) =>
              u.role === 'receptionist' &&
              u.hotelName &&
              String(u.hotelName).toLowerCase().includes(qLower)
          );
          if (matchedHotel?.hotelName) {
            queriesToRun.push(
              query(
                collection(db, 'reports'),
                where('hotelName', '==', matchedHotel.hotelName),
                limit(30)
              )
            );
          }

          if (queriesToRun.length === 0) return;

          const snaps = await Promise.all(queriesToRun.map((q) => getDocs(q).catch(() => null)));
          if (cancelled) return;

          const seenReadIds: string[] = [];
          const photoBatch: { id: string; idCardUrl: string }[] = [];
          let addedNew = false;

          snaps.forEach((snap) => {
            if (!snap || snap.empty) return;
            snap.docs.forEach((d) => {
              seenReadIds.push(`report::${d.id}`);
              const raw = { id: d.id, ...d.data() };
              const { lightReport, extractedPhoto } = stripReportForListCache(raw);
              if (extractedPhoto && raw.id) {
                reportPhotoMapRef.current.set(raw.id, extractedPhoto);
                photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
              }
              if (!reportsMapRef.current.has(d.id)) {
                addedNew = true;
              }
              reportsMapRef.current.set(d.id, lightReport);
              allArchiveMapRef.current.set(d.id, lightReport);
              seenReportIdsRef.current.add(d.id);
            });
          });

          if (seenReadIds.length > 0) {
            recordUniqueDocumentReads(seenReadIds, profile.role);
          }
          if (photoBatch.length > 0) {
            saveCachedReportPhotosBatch(photoBatch);
          }
          if (addedNew) {
            const sortedAll = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
              compareReportsChronological(a, b, 'desc')
            );
            reportsCountRef.current = sortedAll.length;
            setReports(sortedAll);
            setNotifications(sortedAll.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
            if (activeScopeKeyRef.current) {
              const nowIso = new Date().toISOString();
              void saveCachedReportSnapshot(activeScopeKeyRef.current, {
                reports: sortedAll,
                newestCreatedAt: sortedAll[0]?.createdAt || nowIso,
                lastStaySyncAt: cacheMetaRef.current.lastStaySyncAt || nowIso,
                fullSyncAt: cacheMetaRef.current.fullSyncAt || Date.now(),
                contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
                exactTotalCount: exactTotalCountRef.current,
                archiveComplete: allArchiveLoadedRef.current,
              });
            }
          }
        } catch (err) {
          handleReadErrorSafely(err, OperationType.LIST, 'reports/targetedSearch');
        } finally {
          if (!cancelled) setIsTargetedSearching(false);
        }
      })();
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reportSearchQuery, profile?.role, allUsers, handleReadErrorSafely]);

  const handleLoadMoreReports = React.useCallback(async () => {
    if (profile?.role !== 'regional_police' || isLoadingMoreReports || !hasMoreReports) return;
    if (!canRunOptionalReadSync(profile.role)) {
      setSparkQuotaNotice(
        `የዕለቱን ${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()} የሪድ ገደብ ለመጠበቅ ተጨማሪ ንባብ ታግዷል። አዳዲስ ሪፖርቶች ግን ያለችግር ይገባሉ!`
      );
      return;
    }
    setIsLoadingMoreReports(true);
    try {
      let pageQuery: Query<DocumentData>;
      if (oldestReportCursorRef.current) {
        pageQuery = query(
          collection(db, 'reports'),
          orderBy('createdAt', 'desc'),
          startAfter(oldestReportCursorRef.current),
          limit(REPORTS_FETCH_LIMIT)
        );
      } else {
        const sortedExisting = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
          compareReportsChronological(a, b, 'desc')
        );
        const oldestItem = sortedExisting[sortedExisting.length - 1];
        pageQuery = oldestItem?.createdAt
          ? query(
              collection(db, 'reports'),
              where('createdAt', '<', oldestItem.createdAt),
              orderBy('createdAt', 'desc'),
              limit(REPORTS_FETCH_LIMIT)
            )
          : query(
              collection(db, 'reports'),
              orderBy('createdAt', 'desc'),
              limit(REPORTS_FETCH_LIMIT)
            );
      }

      const pageSnap = await getDocs(pageQuery);
      recordUniqueDocumentReads(
        pageSnap.docs.map((d) => `report::${d.id}`),
        profile.role
      );
      if (!pageSnap.empty) {
        hasLoadedMorePagesRef.current = true;
        oldestReportCursorRef.current = pageSnap.docs[pageSnap.docs.length - 1];
        const tailCreatedAt = String(oldestReportCursorRef.current.data()?.createdAt || '');
        if (tailCreatedAt) {
          contiguousTailCreatedAtRef.current = tailCreatedAt;
        }
        const photoBatch: { id: string; idCardUrl: string }[] = [];
        pageSnap.docs.forEach((d) => {
          const raw = { id: d.id, ...d.data() };
          const { lightReport, extractedPhoto } = stripReportForListCache(raw);
          if (extractedPhoto && raw.id) {
            reportPhotoMapRef.current.set(raw.id, extractedPhoto);
            photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
          }
          reportsMapRef.current.set(d.id, lightReport);
          allArchiveMapRef.current.set(d.id, lightReport);
          seenReportIdsRef.current.add(d.id);
        });
        if (photoBatch.length > 0) {
          saveCachedReportPhotosBatch(photoBatch);
        }
        const sortedAll = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
          compareReportsChronological(a, b, 'desc')
        );
        reportsCountRef.current = sortedAll.length;
        setReports(sortedAll);
        setNotifications(sortedAll.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
        if (activeScopeKeyRef.current) {
          void saveCachedReportSnapshot(activeScopeKeyRef.current, {
            reports: sortedAll,
            newestCreatedAt: sortedAll[0]?.createdAt || new Date().toISOString(),
            lastStaySyncAt: new Date().toISOString(),
            fullSyncAt: Date.now(),
            contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
            exactTotalCount: exactTotalCountRef.current,
            archiveComplete: allArchiveLoadedRef.current,
          });
        }
      }
      setHasMoreReports(pageSnap.docs.length === REPORTS_FETCH_LIMIT);
    } catch (err) {
      handleReadErrorSafely(err, OperationType.LIST, 'reports/loadMore');
    } finally {
      setIsLoadingMoreReports(false);
    }
  }, [profile?.role, isLoadingMoreReports, hasMoreReports]);

  // Targeted server query when filtering by Arrival Date range (fetches once per unique range & serves from cache thereafter)
  useEffect(() => {
    if (profile?.role !== 'regional_police') return;
    if (!arrivalDateRange.from && !arrivalDateRange.to) return;
    if (allArchiveLoadedRef.current) return;

    const todayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
    const fromKey = arrivalDateRange.from || '';
    const toKey = arrivalDateRange.to || fromKey;
    const rangeKey = `${fromKey}|${toKey}`;
    const includesToday = !toKey || toKey >= todayKey;
    if (fetchedDateRangesRef.current.has(rangeKey) && !includesToday) {
      return;
    }

    if (!canRunOptionalReadSync(profile.role)) {
      setSparkQuotaNotice(
        `የዕለቱን ${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()} የሪድ ገደብ ለመጠበቅ የቀን ፍለጋ ለጊዜው ታግዷል።`
      );
      return;
    }

    let cancelled = false;
    setIsFetchingDateFilter(true);
    const { startIso, endIso } = getEthiopiaDayUtcRange(arrivalDateRange.from, arrivalDateRange.to);

    const rangeQuery = query(
      collection(db, 'reports'),
      where('createdAt', '>=', startIso),
      where('createdAt', '<=', endIso),
      orderBy('createdAt', 'desc'),
      limit(200)
    );

    getDocs(rangeQuery)
      .then((snap) => {
        if (cancelled) return;
        recordUniqueDocumentReads(
          snap.docs.map((d) => `report::${d.id}`),
          profile.role
        );
        fetchedDateRangesRef.current.add(rangeKey);
        const photoBatch: { id: string; idCardUrl: string }[] = [];
        snap.docs.forEach((d) => {
          const raw = { id: d.id, ...d.data() };
          const { lightReport, extractedPhoto } = stripReportForListCache(raw);
          if (extractedPhoto && raw.id) {
            reportPhotoMapRef.current.set(raw.id, extractedPhoto);
            photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
          }
          reportsMapRef.current.set(d.id, lightReport);
          allArchiveMapRef.current.set(d.id, lightReport);
          seenReportIdsRef.current.add(d.id);
        });
        if (photoBatch.length > 0) {
          saveCachedReportPhotosBatch(photoBatch);
        }
        const sortedAll = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
          compareReportsChronological(a, b, 'desc')
        );
        reportsCountRef.current = sortedAll.length;
        setReports(sortedAll);
      })
      .catch((err) => {
        handleReadErrorSafely(err, OperationType.LIST, 'reports/dateRange');
      })
      .finally(() => {
        if (!cancelled) setIsFetchingDateFilter(false);
      });

    return () => {
      cancelled = true;
    };
  }, [arrivalDateRange.from, arrivalDateRange.to, profile?.role, currentDayKey]);

  // Read-once / cache-first loader for Daily Hotel Compliance (Today, Yesterday, or any selected calendar day)
  useEffect(() => {
    if (!profile || profile.role !== 'regional_police') return;
    const todayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
    const targetDayKey =
      selectedComplianceDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedComplianceDate) && selectedComplianceDate <= todayKey
        ? selectedComplianceDate
        : todayKey;

    if (allArchiveLoadedRef.current) return;
    if (complianceDayFetchInFlightRef.current.has(targetDayKey)) return;

    const isPastDay = targetDayKey < todayKey;
    const prevFetchInfo = fetchedDayKeysRef.current.get(targetDayKey);
    if (isPastDay && prevFetchInfo) {
      return;
    }
    if (!isPastDay && prevFetchInfo) {
      if (
        dailyStatsTotalRef.current === null ||
        prevFetchInfo.statsTotalAtFetch === null ||
        dailyStatsTotalRef.current <= prevFetchInfo.statsTotalAtFetch
      ) {
        return;
      }
    }

    // If stats/daily already matches what we have locally for Today, skip extra Firestore query
    if (!isPastDay && dailyStatsDoc.loaded) {
      const expectedTodayCount = Number(dailyStatsDoc.dailyCounts?.[todayKey] || 0);
      let localTodayCount = 0;
      reportsMapRef.current.forEach((r) => {
        if (r?.createdAt && getEthiopiaDayKey(r.createdAt) === todayKey) {
          localTodayCount += 1;
        }
      });
      if (localTodayCount >= expectedTodayCount) {
        fetchedDayKeysRef.current.set(todayKey, {
          statsTotalAtFetch: dailyStatsTotalRef.current,
          fetchedAt: Date.now(),
        });
        return;
      }
    }

    let cancelled = false;
    const scopeKey = buildReportScopeKey(user?.uid, profile);

    void (async () => {
      if (isPastDay) {
        const cachedDay = await getCachedDayReports(scopeKey, targetDayKey);
        if (cancelled) return;
        if (cachedDay && Array.isArray(cachedDay.items)) {
          let mergedNew = false;
          cachedDay.items.forEach((r: any) => {
            if (r?.id && !reportsMapRef.current.has(r.id)) {
              reportsMapRef.current.set(r.id, r);
              allArchiveMapRef.current.set(r.id, r);
              seenReportIdsRef.current.add(r.id);
              mergedNew = true;
            }
          });
          fetchedDayKeysRef.current.set(targetDayKey, {
            statsTotalAtFetch: dailyStatsTotalRef.current,
            fetchedAt: cachedDay.updatedAt || Date.now(),
          });
          if (mergedNew) {
            const sortedAll = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
              compareReportsChronological(a, b, 'desc')
            );
            reportsCountRef.current = sortedAll.length;
            setReports(sortedAll);
          }
          return;
        }
      }

      // Guard daily compliance reads under the shared 50,000 Spark daily read limit
      if (!canRunOptionalReadSync(profile.role)) {
        return;
      }
      complianceDayFetchInFlightRef.current.add(targetDayKey);
      setIsLoadingComplianceDate(true);
      try {
        const { startIso, endIso } = getEthiopiaDayUtcRange(targetDayKey);
        const snap = await getDocs(
          query(
            collection(db, 'reports'),
            where('createdAt', '>=', startIso),
            where('createdAt', '<=', endIso),
            orderBy('createdAt', 'desc'),
            limit(150)
          )
        );
        if (cancelled) return;
        recordUniqueDocumentReads(
          snap.docs.map((d) => `report::${d.id}`),
          profile.role
        );
        const allDayDocs = snap.docs;

        const photoBatch: { id: string; idCardUrl: string }[] = [];
        const lightDocs: any[] = [];
        allDayDocs.forEach((d) => {
          const raw = { id: d.id, ...d.data() };
          const { lightReport, extractedPhoto } = stripReportForListCache(raw);
          lightDocs.push(lightReport);
          if (extractedPhoto && raw.id) {
            reportPhotoMapRef.current.set(raw.id, extractedPhoto);
            photoBatch.push({ id: raw.id, idCardUrl: extractedPhoto });
          }
          reportsMapRef.current.set(d.id, lightReport);
          allArchiveMapRef.current.set(d.id, lightReport);
          seenReportIdsRef.current.add(d.id);
        });
        if (photoBatch.length > 0) {
          saveCachedReportPhotosBatch(photoBatch);
        }

        fetchedDayKeysRef.current.set(targetDayKey, {
          statsTotalAtFetch: dailyStatsTotalRef.current,
          fetchedAt: Date.now(),
        });

        if (isPastDay) {
          void saveCachedDayReports(scopeKey, targetDayKey, lightDocs);
        }

        const sortedAll = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
          compareReportsChronological(a, b, 'desc')
        );
        reportsCountRef.current = sortedAll.length;
        setReports(sortedAll);
        setNotifications(sortedAll.filter((r: any) => !r.isReadByPolice && r.isWantedMatch));
        if (activeScopeKeyRef.current) {
          const nowIso = new Date().toISOString();
          void saveCachedReportSnapshot(activeScopeKeyRef.current, {
            reports: sortedAll,
            newestCreatedAt: sortedAll[0]?.createdAt || cacheMetaRef.current.newestCreatedAt || nowIso,
            lastStaySyncAt: cacheMetaRef.current.lastStaySyncAt || nowIso,
            fullSyncAt: cacheMetaRef.current.fullSyncAt || Date.now(),
            contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
            exactTotalCount: exactTotalCountRef.current,
            archiveComplete: allArchiveLoadedRef.current,
            scopedTailCursorIds: { ...scopedTailCursorIdsRef.current },
            scopeCountAtSync: lastSyncedScopeStatCountRef.current,
          });
        }
      } catch (err) {
        handleReadErrorSafely(err, OperationType.LIST, 'reports/complianceDay');
      } finally {
        complianceDayFetchInFlightRef.current.delete(targetDayKey);
        if (!cancelled) setIsLoadingComplianceDate(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    selectedComplianceDate,
    currentDayKey,
    profile,
    user?.uid,
    dailyStatsDoc.loaded,
    dailyStatsDoc.dailyCounts,
    handleReadErrorSafely,
  ]);

  // Keep complianceStoreRef synchronized for incremental syncs
  useEffect(() => {
    complianceStoreRef.current = complianceStore;
  }, [complianceStore]);

  // Quota-protected Compliance History sync (manual trigger only — never auto-scans full archive on mount)
  const runComplianceHistorySync = React.useCallback(
    async (forceFullRescan = false) => {
      if (!user || !profile || profile.role === 'receptionist') return;
      if (!canRunOptionalReadSync(profile.role)) {
        setComplianceSyncProgress((prev) => ({
          ...prev,
          isRunning: false,
          error: 'የዕለቱን የ50,000 ሪድ ገደብ ለመጠበቅ ተጨማሪ ንባብ ለጊዜው ታግዷል። የተቀመጡት መረጃዎች ብቻ ይታያሉ!',
        }));
        return;
      }
      const scopeKey = buildReportScopeKey(user.uid, profile);
      const runId = ++complianceSyncRunIdRef.current;

      try {
        let baseStore = complianceStoreRef.current;
        if (!baseStore || baseStore.scopeKey !== scopeKey) {
          const cached = await loadCachedComplianceHistory(scopeKey);
          if (complianceSyncRunIdRef.current !== runId) return;
          if (cached) {
            baseStore = cached;
            complianceStoreRef.current = cached;
            setComplianceStore(cached);
          }
        }

        const budgetRemaining = Math.max(
          0,
          Math.min(1_000, getDailyReadBudgetStatus(profile.role).remainingReads)
        );
        if (budgetRemaining <= 0) {
          setComplianceSyncProgress((prev) => ({
            ...prev,
            isRunning: false,
            error: 'የዕለቱ የሪድ ገደብ ላይ ተደርሷል። ነገ እንደገና ይሞክሩ!',
          }));
          return;
        }

        await syncComplianceHistoryFromFirestore({
          scopeKey,
          role: profile.role,
          jurisdiction: profile.policeJurisdiction || null,
          existingStore: forceFullRescan ? null : baseStore,
          forceFullRescan,
          maxDocsPerRun: budgetRemaining,
          shouldContinue: () => canRunOptionalReadSync(profile.role),
          onDocsRead: (docIds) => recordUniqueDocumentReads(docIds, profile.role),
          isCancelled: () => complianceSyncRunIdRef.current !== runId,
          onProgress: (partialStore, progress) => {
            if (complianceSyncRunIdRef.current !== runId) return;
            complianceStoreRef.current = partialStore;
            setComplianceStore(partialStore);
            setComplianceSyncProgress(progress);
          },
        });
      } catch (err: any) {
        if (complianceSyncRunIdRef.current !== runId) return;
        setComplianceSyncProgress((prev) => ({
          ...prev,
          isRunning: false,
          error: String(err?.message || 'Compliance sync error'),
        }));
      }
    },
    [user, profile]
  );

  // Hydrate cached compliance history from local IndexedDB ONLY (0 Firestore reads on mount)
  useEffect(() => {
    if (!user || !profile || profile.role === 'receptionist') return;
    const scopeKey = buildReportScopeKey(user.uid, profile);
    const syncKey = `${scopeKey}::${currentDayKey || ''}`;
    if (complianceAutoSyncKeyRef.current === syncKey) return;
    complianceAutoSyncKeyRef.current = syncKey;

    let cancelled = false;
    void (async () => {
      const cached = await loadCachedComplianceHistory(scopeKey);
      if (cancelled) return;
      if (cached) {
        complianceStoreRef.current = cached;
        setComplianceStore(cached);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, profile, currentDayKey]);

  const handleSendDirectMessage = async (recipient: MessagingContact, body: string) => {
    if (!user || !profile || !myCommUid) {
      throw new Error('Authentication required');
    }
    const cleanBody = body.trim().slice(0, 2000);
    if (!cleanBody || recipient.uid === myCommUid) return;
    const rawSenderName =
      profile.role === 'regional_police'
        ? 'የክልል ፖሊስ አድሚን / Regional Admin'
        : profile.role === 'receptionist'
          ? profile.hotelName || profile.fullName || 'Hotel Reception'
          : profile.fullName || 'Police Officer';
    const senderDisplayName = (String(rawSenderName).trim() || 'User').slice(0, 100);
    const recipientDisplayName = (String(recipient.name || '').trim() || 'User').slice(0, 100);
    const senderRoleStr = (String(profile.role || '').trim() || 'user').slice(0, 40);
    const recipientRoleStr = (String(recipient.role || '').trim() || 'user').slice(0, 40);
    const nowIso = getAccurateNow().toISOString();
    try {
      await addDoc(collection(db, 'direct_messages'), {
        senderUid: myCommUid,
        senderName: senderDisplayName,
        senderRole: senderRoleStr,
        recipientUid: recipient.uid.slice(0, 128),
        recipientName: recipientDisplayName,
        recipientRole: recipientRoleStr,
        participants: [myCommUid, recipient.uid],
        body: cleanBody,
        isRead: false,
        createdAt: nowIso,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'direct_messages');
      throw err;
    }
  };

  const handleSendBulkDirectMessage = async (
    recipients: MessagingContact[],
    body: string
  ): Promise<number> => {
    if (!user || !profile || profile.role !== 'regional_police') {
      throw new Error('Only Regional Police Admin can broadcast direct messages');
    }
    const cleanBody = body.trim().slice(0, 2000);
    if (!cleanBody || recipients.length === 0) return 0;

    const nowIso = getAccurateNow().toISOString();
    const senderName = 'የክልል ፖሊስ አድሚን / Regional Admin';
    let sent = 0;
    const chunkSize = 400;
    for (let i = 0; i < recipients.length; i += chunkSize) {
      const chunk = recipients.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((recipient) => {
        if (!recipient.uid || recipient.uid === ADMIN_DESK_UID) return;
        const msgRef = doc(collection(db, 'direct_messages'));
        batch.set(msgRef, {
          senderUid: ADMIN_DESK_UID,
          senderName,
          senderRole: 'regional_police',
          recipientUid: recipient.uid.slice(0, 128),
          recipientName: (String(recipient.name || '').trim() || 'User').slice(0, 100),
          recipientRole: (String(recipient.role || '').trim() || 'user').slice(0, 40),
          participants: [ADMIN_DESK_UID, recipient.uid],
          body: cleanBody,
          isRead: false,
          createdAt: nowIso,
        });
        sent += 1;
      });
      await batch.commit();
    }
    return sent;
  };

  const handleMarkMessagesRead = async (messageIds: string[]) => {
    if (!user || messageIds.length === 0) return;
    const nowIso = getAccurateNow().toISOString();
    const chunkSize = 400;
    for (let i = 0; i < messageIds.length; i += chunkSize) {
      const chunk = messageIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((id) => {
        batch.update(doc(db, 'direct_messages', id), {
          isRead: true,
          readAt: nowIso,
        });
      });
      await batch.commit();
    }
  };

  const handleDeleteDirectMessage = async (messageId: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'direct_messages', messageId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `direct_messages/${messageId}`);
    }
  };

  const handleCreateAnnouncement = async (payload: {
    title: string;
    body: string;
    targetAudience: 'all' | 'hotels' | 'police';
    priority: 'normal' | 'urgent';
    durationDays: number;
  }) => {
    if (!user || profile?.role !== 'regional_police') {
      throw new Error('Only Regional Police Admin can post announcements');
    }
    const cleanDays = Math.max(1, Math.min(365, Math.floor(payload.durationDays || 1)));
    const nowDate = getAccurateNow();
    const nowIso = nowDate.toISOString();
    const expiresAt = new Date(nowDate.getTime() + cleanDays * 86400000).toISOString();
    const annPayload = {
      title: payload.title.trim().slice(0, 140),
      body: payload.body.trim().slice(0, 3000),
      targetAudience: payload.targetAudience,
      priority: payload.priority,
      durationDays: cleanDays,
      expiresAt,
      isActive: true,
      createdByUid: user.uid,
      createdByName: (profile.fullName || 'የክልል ፖሊስ አድሚን / Regional Admin').slice(0, 100),
      createdAt: nowIso,
    };
    try {
      const createdRef = await addDoc(collection(db, 'announcements'), annPayload);
      const newAnn: AnnouncementRecord = { id: createdRef.id, ...annPayload };
      setAnnouncements((prev) => {
        const next = [newAnn, ...prev];
        void saveCachedCollectionSnapshot(`announcements::${profile.role}`, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'announcements');
      throw err;
    }
  };

  const handleToggleAnnouncementActive = async (ann: AnnouncementRecord) => {
    if (!user || profile?.role !== 'regional_police') return;
    const updatedAt = getAccurateNow().toISOString();
    const nextActive = !ann.isActive;
    try {
      await updateDoc(doc(db, 'announcements', ann.id), {
        isActive: nextActive,
        updatedAt,
      });
      setAnnouncements((prev) => {
        const next = prev.map((a) =>
          a.id === ann.id ? { ...a, isActive: nextActive, updatedAt } : a
        );
        void saveCachedCollectionSnapshot(`announcements::${profile.role}`, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `announcements/${ann.id}`);
    }
  };

  const handleUpdateAnnouncementDuration = async (
    ann: AnnouncementRecord,
    newDays: number
  ) => {
    if (!user || profile?.role !== 'regional_police') return;
    const cleanDays = Math.max(1, Math.min(365, Math.floor(newDays || 1)));
    const nowDate = getAccurateNow();
    const nextExpiresAt = new Date(nowDate.getTime() + cleanDays * 86400000).toISOString();
    const updatedAt = nowDate.toISOString();
    try {
      await updateDoc(doc(db, 'announcements', ann.id), {
        durationDays: cleanDays,
        expiresAt: nextExpiresAt,
        isActive: true,
        updatedAt,
      });
      setAnnouncements((prev) => {
        const next = prev.map((a) =>
          a.id === ann.id
            ? { ...a, durationDays: cleanDays, expiresAt: nextExpiresAt, isActive: true, updatedAt }
            : a
        );
        void saveCachedCollectionSnapshot(`announcements::${profile.role}`, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `announcements/${ann.id}`);
    }
  };

  const handleDeleteAnnouncement = async (announcementId: string) => {
    if (!user || profile?.role !== 'regional_police') return;
    try {
      await deleteDoc(doc(db, 'announcements', announcementId));
      setAnnouncements((prev) => {
        const next = prev.filter((a) => a.id !== announcementId);
        void saveCachedCollectionSnapshot(`announcements::${profile.role}`, next);
        return next;
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `announcements/${announcementId}`);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith('image/') || file.type.toLowerCase().includes('svg')) {
      setReportFormError('እባክዎ ትክክለኛ የመታወቂያ ፎቶ (PNG/JPG/WebP) ይምረጡ! / Please choose a valid PNG/JPG/WebP photo.');
      return;
    }

    try {
      setReportFormError(null);
      setIsUploading(true);
      
      // Lightweight mobile-friendly compression (< 80KB) to save bandwidth & speed up sync
      const options = {
        maxSizeMB: 0.08,
        maxWidthOrHeight: 680,
        initialQuality: 0.75,
        useWebWorker: true
      };
      let compressedFile: Blob = file;
      try {
        compressedFile = await imageCompression(file, options);
      } catch {
        compressedFile = await imageCompression(file, { ...options, useWebWorker: false });
      }

      // Convert to Base64 string for instant preview & offline fallback
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = typeof reader.result === 'string' ? reader.result : '';
        if (base64data) {
          setFormData(prev => ({ ...prev, idCardUrl: base64data }));
        } else {
          setReportFormError("ፎቶውን ማዘጋጀት አልተቻለም። እባክዎ ደግመው ይሞክሩ። / Failed to process image.");
        }
        setIsUploading(false);
      };
      reader.onerror = () => {
        setReportFormError("ፎቶውን ማዘጋጀት አልተቻለም። እባክዎ ደግመው ይሞክሩ። / Failed to process image.");
        setIsUploading(false);
      };
      reader.readAsDataURL(compressedFile);
    } catch (err) {
      console.error("Upload error:", err);
      setReportFormError("ፎቶውን ማዘጋጀት አልተቻለም። እባክዎ ደግመው ይሞክሩ። / Failed to process image.");
      setIsUploading(false);
    }
  };

  const handleAddReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportFormError(null);
    if (!formData.idCardUrl) {
      setReportFormError('እባክዎ የእንግዳውን መታወቂያ ፎቶ ያንሱ ወይም ይጫኑ! / Please upload the guest ID card photo.');
      return;
    }

    const cleanGuestName = String(formData.guestName || '').trim().slice(0, 100);
    const cleanPhoneNumber = String(formData.phoneNumber || '').trim().slice(0, 30);
    const cleanOrigin = String(formData.origin || '').trim().slice(0, 100);
    const cleanPurpose = String(formData.purpose || '').trim().slice(0, 100);
    const cleanNationality = String(formData.nationality || '').trim().slice(0, 100);
    const cleanRoomNumber = String(formData.roomNumber || '').trim().slice(0, 20);
    const cleanIdNumber = String(formData.idNumber || '').trim().slice(0, 60);

    if (!cleanGuestName || !cleanPhoneNumber || !cleanOrigin || !cleanPurpose || !cleanNationality || !cleanRoomNumber) {
      setReportFormError('እባክዎ አስፈላጊ የእንግዳ መረጃዎችን በሙሉ ይሙሉ! / Please fill in all required guest details.');
      return;
    }

    const isPoliceRecorder = profile?.role !== 'receptionist';
    const selectedHotelObj = isPoliceRecorder
      ? scopedRegisteredHotels.find((h) => (h.uid || h.id) === formData.targetHotelUid)
      : null;

    const resolvedHotelName = (
      isPoliceRecorder
        ? selectedHotelObj?.hotelName || formData.manualHotelName.trim() || ''
        : profile?.hotelName || profile?.fullName || ''
    )
      .trim()
      .slice(0, 100);

    if (!resolvedHotelName) {
      setReportFormError('እባክዎ አልጋ ቤቱን / ሆቴሉን ይምረጡ ወይም ስሙን ያስገቡ! / Please select or enter the hotel name.');
      return;
    }

    const fallbackHotelAddress = {
      region: REGION_NAME,
      locationType: 'city_admin',
      zone: '',
      city: 'አሶሳ ከተማ',
      wereda: '',
      kebele: '',
    };
    const rawHotelAddress = isPoliceRecorder
      ? selectedHotelObj?.hotelAddress || profile?.policeJurisdiction || profile?.jurisdiction
      : profile?.hotelAddress;
    const baseHotelAddress =
      rawHotelAddress && typeof rawHotelAddress === 'object'
        ? rawHotelAddress
        : fallbackHotelAddress;
    const resolvedHotelAddress = {
      ...baseHotelAddress,
      kebele:
        canonicalizeKebeleInput(baseHotelAddress.kebele) ||
        String(baseHotelAddress.kebele || '').trim(),
    };

    const resolvedReceptionistUid = isPoliceRecorder
      ? selectedHotelObj
        ? selectedHotelObj.uid || selectedHotelObj.id
        : user?.uid || ''
      : user?.uid || '';

    try {
      setIsSubmittingReport(true);
      // Check for wanted match safely
      const normalizedGuestName = cleanGuestName.toLowerCase();
      const isWanted = normalizedGuestName
        ? wantedPersons.some((p) =>
            String(p?.fullName || '').toLowerCase().includes(normalizedGuestName)
          )
        : false;

      const isCurrentlyOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const canTryImmediateServerWrite = !isCurrentlyOffline;
      // Stamp exact server-calibrated UTC/Ethiopia timestamp immediately without stalling on slow HEAD
      const submissionTime = await Promise.race([
        getAccurateSubmissionDate().catch(() => getAccurateNow()),
        new Promise<Date>((resolve) => setTimeout(() => resolve(getAccurateNow()), 350)),
      ]);
      const tsPart = Math.max(0, Math.floor(submissionTime.getTime())).toString(36).padStart(9, '0');
      const randPart = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
      const newReportRef = doc(collection(db, 'reports'), `zzz_${tsPart}_${randPart}`);

      // Keep local photo cached immediately & try fast Storage upload only when online and quota allows
      let finalIdCardUrl = formData.idCardUrl;
      if (finalIdCardUrl.startsWith('data:image/')) {
        reportPhotoMapRef.current.set(newReportRef.id, finalIdCardUrl);
        void saveCachedReportPhoto(newReportRef.id, finalIdCardUrl);
        if (canTryImmediateServerWrite) {
          try {
            const res = await fetch(finalIdCardUrl);
            const blob = await res.blob();
            const storageRef = ref(storage, `report_id_cards/${resolvedReceptionistUid}_${newReportRef.id}.jpg`);
            const uploadTask = uploadBytes(storageRef, blob, { contentType: blob.type || 'image/jpeg' })
              .then((snap) => getDownloadURL(snap.ref))
              .catch(() => null);
            const uploadedUrl = await Promise.race([
              uploadTask,
              new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))
            ]);
            if (uploadedUrl) {
              finalIdCardUrl = uploadedUrl;
            }
          } catch {
            // Fall back to compact Base64 automatically
          }
        }
      }

      if (finalIdCardUrl.length >= 790000) {
        setReportFormError('የመታወቂያው ፎቶ በጣም ትልቅ ነው። እባክዎ ሌላ ፎቶ ያንሱ። / ID photo is too large.');
        return;
      }

      const checkInIso = submissionTime.toISOString();
      const reportDateKey = getEthiopiaDayKey(submissionTime);
      const plannedDays = Math.max(1, Math.min(365, Math.floor(Number(formData.stayDays) || 1)));
      const expectedCheckOutIso = new Date(
        submissionTime.getTime() + plannedDays * 86400000
      ).toISOString();

      const reportPayload = {
        guestName: cleanGuestName,
        idNumber: cleanIdNumber,
        phoneNumber: cleanPhoneNumber,
        origin: cleanOrigin,
        purpose: cleanPurpose,
        nationality: cleanNationality,
        roomNumber: cleanRoomNumber,
        idCardUrl: finalIdCardUrl,
        receptionistUid: resolvedReceptionistUid,
        hotelName: resolvedHotelName,
        hotelAddress: resolvedHotelAddress,
        isWantedMatch: isWanted,
        isReadByPolice: false,
        stayDays: plannedDays,
        checkInAt: checkInIso,
        expectedCheckOutAt: expectedCheckOutIso,
        stayStatus: 'active',
        extendedDays: 0,
        date: reportDateKey,
        createdAt: checkInIso
      };

      // Always persist to Outbox first so submissions NEVER bounce or disappear even if server/quota is unavailable
      if (user?.uid) {
        try {
          const outboxItem: PendingReportOutboxItem = {
            id: newReportRef.id,
            payload: reportPayload,
            reportDateKey,
            scopeKey: activeScopeKeyRef.current || '',
            createdAt: checkInIso,
            queuedAt: Date.now(),
          };
          await upsertPendingReportOutbox(user.uid, outboxItem);
        } catch {
          // Local cache fallback still guarantees immediate registration
        }
      }

      const fireStatsIncrementInBackground = () => {
        if (!claimStatsIncrementOnce(newReportRef.id)) return;
        const scopeKeys = buildScopeStatKeys(resolvedHotelAddress, resolvedReceptionistUid);
        const scopeCountsPatch: Record<string, any> = {};
        scopeKeys.forEach((k) => {
          scopeCountsPatch[k] = increment(1);
        });
        void setDoc(
          doc(db, 'stats', 'daily'),
          {
            totalReports: increment(1),
            lastDate: reportDateKey,
            dailyCounts: { [reportDateKey]: increment(1) },
            ...(scopeKeys.length > 0 ? { scopeCounts: scopeCountsPatch } : {}),
            updatedAt: checkInIso,
          },
          { merge: true }
        ).catch(() => {
          releaseStatsIncrementClaim(newReportRef.id);
        });
      };

      let queuedLocally = !canTryImmediateServerWrite;
      if (canTryImmediateServerWrite) {
        // Never block report delivery behind shared stats/daily document contention
        const writePromise = setDoc(newReportRef, reportPayload);
        const syncAttempt = writePromise
          .then(() => 'synced' as const)
          .catch((err) => err);

        const outcome = await Promise.race([
          syncAttempt,
          new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 8000))
        ]);

        if (outcome === 'synced') {
          queuedLocally = false;
          clearServerWriteQuotaPause();
          fireStatsIncrementInBackground();
          if (user?.uid) {
            void removePendingReportOutbox(user.uid, newReportRef.id);
            void flushPendingOutbox({ ignorePause: true });
          }
        } else if (outcome === 'timeout') {
          queuedLocally = true;
          void writePromise
            .then(() => {
              clearServerWriteQuotaPause();
              fireStatsIncrementInBackground();
              if (user?.uid) {
                void removePendingReportOutbox(user.uid, newReportRef.id);
              }
              upsertLocalReportCache(newReportRef.id, { _hasPendingWrites: false });
            })
            .catch((asyncErr) => {
              if (isQuotaExceededError(asyncErr)) {
                markServerWriteQuotaPaused(10 * 60 * 1000);
              } else if (isTransientWriteError(asyncErr)) {
                markServerWriteQuotaPaused(45 * 1000);
              }
            });
        } else {
          if (isQuotaExceededError(outcome)) {
            markServerWriteQuotaPaused(10 * 60 * 1000);
          } else if (isTransientWriteError(outcome)) {
            markServerWriteQuotaPaused(45 * 1000);
          }
          // Even when backend reports unavailable / quota / transient issues, accept & queue locally instead of bouncing
          queuedLocally = true;
        }
      }

      const createdRaw = {
        id: newReportRef.id,
        _hasPendingWrites: queuedLocally,
        ...reportPayload,
      };
      const { lightReport } = stripReportForListCache(createdRaw);
      reportsMapRef.current.set(newReportRef.id, lightReport);
      if (profile?.role === 'regional_police') {
        allArchiveMapRef.current.set(newReportRef.id, lightReport);
      }
      seenReportIdsRef.current.add(newReportRef.id);
      const updatedList = Array.from(reportsMapRef.current.values()).sort((a: any, b: any) =>
        compareReportsChronological(a, b, 'desc')
      );
      reportsCountRef.current = updatedList.length;
      setReports(updatedList);
      if (profile?.role !== 'receptionist' && lightReport.isWantedMatch) {
        setNotifications((prev) => [lightReport, ...prev.filter((n) => n.id !== lightReport.id)]);
      }
      if (exactTotalCountRef.current !== null) {
        updateExactTotalCount(exactTotalCountRef.current + 1);
      } else {
        updateExactTotalCount(updatedList.length);
      }
      if (queuedLocally) {
        setDailyStatsDoc((prev) => ({
          ...prev,
          totalReports: prev.totalReports + 1,
          lastDate: reportDateKey,
          dailyCounts: {
            ...prev.dailyCounts,
            [reportDateKey]: (prev.dailyCounts[reportDateKey] || 0) + 1,
          },
          loaded: true,
        }));
      }
      if (activeScopeKeyRef.current) {
        cacheMetaRef.current.newestCreatedAt = updatedList[0]?.createdAt || checkInIso;
        void saveCachedReportSnapshot(activeScopeKeyRef.current, {
          reports: updatedList,
          newestCreatedAt: cacheMetaRef.current.newestCreatedAt,
          lastStaySyncAt: cacheMetaRef.current.lastStaySyncAt || checkInIso,
          fullSyncAt: cacheMetaRef.current.fullSyncAt || Date.now(),
          contiguousTailCreatedAt: contiguousTailCreatedAtRef.current,
          exactTotalCount: exactTotalCountRef.current,
          archiveComplete:
            profile?.role === 'regional_police'
              ? allArchiveLoadedRef.current
              : scopedArchiveCompleteRef.current,
          scopedTailCursorIds: { ...scopedTailCursorIdsRef.current },
          scopeCountAtSync: lastSyncedScopeStatCountRef.current,
        });
      }

      setOfflineQueuedNotice(queuedLocally);
      closeTopOverlay('showReportModal', () => setShowReportModal(false));
      setShowSuccessToast(true);
      setTimeout(() => {
        setShowSuccessToast(false);
        setOfflineQueuedNotice(false);
      }, 5500);
      setFormData({
        guestName: '',
        idNumber: '',
        phoneNumber: '',
        origin: '',
        purpose: '',
        nationality: '',
        roomNumber: '',
        stayDays: 1,
        idCardUrl: '',
        targetHotelUid: '',
        manualHotelName: ''
      });
    } catch (err: any) {
      console.error(err);
      setReportFormError('ሪፖርቱን ማዘጋጀት አልተቻለም። እባክዎ የእንግዳውን መረጃ አረጋግጠው እንደገና ይሞክሩ።');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleExtendGuestStay = async (report: any, extraDaysRaw: number) => {
    const extraDays = Math.max(1, Math.min(365, Math.floor(Number(extraDaysRaw) || 0)));
    if (!report?.id || extraDays < 1) return;
    try {
      setIsUpdatingStay(true);
      setStayActionFeedback(null);
      const now = await Promise.race([
        getAccurateSubmissionDate().catch(() => getAccurateNow()),
        new Promise<Date>((resolve) => setTimeout(() => resolve(getAccurateNow()), 600)),
      ]);
      const checkInMs = new Date(report.checkInAt || report.createdAt).getTime();
      const prevDays = typeof report.stayDays === 'number' && report.stayDays >= 1 ? report.stayDays : 1;
      const prevExpectedMs = report.expectedCheckOutAt
        ? new Date(report.expectedCheckOutAt).getTime()
        : checkInMs + prevDays * 86400000;
      const baseMs = Math.max(prevExpectedMs, now.getTime());
      const newExpectedIso = new Date(baseMs + extraDays * 86400000).toISOString();
      const newTotalDays = Math.min(
        3650,
        Math.max(prevDays + extraDays, Math.ceil((new Date(newExpectedIso).getTime() - checkInMs) / 86400000))
      );
      const newExtendedDays = Math.min(3650, (Number(report.extendedDays) || 0) + extraDays);
      const stayUpdatedAt = now.toISOString();

      const updateFields = {
        stayDays: newTotalDays,
        expectedCheckOutAt: newExpectedIso,
        stayStatus: 'extended' as const,
        extendedDays: newExtendedDays,
        stayUpdatedAt,
      };
      if (user?.uid) {
        await upsertPendingStayUpdateOutbox(user.uid, {
          reportId: report.id,
          fields: updateFields,
          updatedAt: stayUpdatedAt,
        });
      }

      const canTryImmediateServerWrite =
        !(typeof navigator !== 'undefined' && !navigator.onLine) && !isServerWriteQuotaPaused();
      let queuedOffline = !canTryImmediateServerWrite;
      if (canTryImmediateServerWrite) {
        const updatePromise = updateDoc(doc(db, 'reports', report.id), updateFields);
        const res = await Promise.race([
          updatePromise.then(() => 'synced' as const).catch((err) => err),
          new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 2000))
        ]);
        if (res === 'synced') {
          queuedOffline = false;
          clearServerWriteQuotaPause();
          if (user?.uid) {
            void removePendingStayUpdateOutbox(user.uid, report.id);
          }
        } else if (res === 'timeout') {
          queuedOffline = true;
          void updatePromise
            .then(() => {
              clearServerWriteQuotaPause();
              if (user?.uid) {
                void removePendingStayUpdateOutbox(user.uid, report.id);
              }
            })
            .catch((e) => {
              if (isQuotaExceededError(e)) markServerWriteQuotaPaused(10 * 60 * 1000);
              else if (isTransientWriteError(e)) markServerWriteQuotaPaused(45 * 1000);
            });
        } else {
          if (isQuotaExceededError(res)) markServerWriteQuotaPaused(10 * 60 * 1000);
          else if (isTransientWriteError(res)) markServerWriteQuotaPaused(45 * 1000);
          queuedOffline = true;
        }
      }

      upsertLocalReportCache(report.id, updateFields);
      setSelectedReport((prev: any) => (prev?.id === report.id ? { ...prev, ...updateFields } : prev));
      setExtendDaysInput(1);
      setStayActionFeedback({
        type: 'success',
        text: queuedOffline
          ? `የቆይታ ቀን (+${extraDays} ቀን) በስልክዎ ተመዝግቧል — ኮታ/ኢንተርኔት ሲመቻች ይላካል። / Saved locally (+${extraDays}d), will sync automatically.`
          : `የቆይታ ቀን በ+${extraDays} ቀን ተራዝሟል! / Stay extended by +${extraDays} day(s).`,
      });
    } catch (err) {
      console.error('Extend stay failed:', err);
      setStayActionFeedback({
        type: 'error',
        text: 'የቆይታ ቀኑን ማራዘም አልተቻለም። እባክዎ ደግመው ይሞክሩ።',
      });
    } finally {
      setIsUpdatingStay(false);
    }
  };

  const canManageReportStay = (report: any) =>
    Boolean(
      report?.id &&
        ((profile?.role === 'receptionist' && report.receptionistUid === user?.uid) ||
          (profile?.role && profile.role !== 'receptionist'))
    );

  const handleCheckOutGuest = async (report: any) => {
    if (!report?.id) return;
    try {
      setIsUpdatingStay(true);
      setUpdatingStayId(report.id);
      setStayActionFeedback(null);
      const now = await Promise.race([
        getAccurateSubmissionDate().catch(() => getAccurateNow()),
        new Promise<Date>((resolve) => setTimeout(() => resolve(getAccurateNow()), 600)),
      ]);
      const nowIso = now.toISOString();
      const checkInMs = new Date(report.checkInAt || report.createdAt).getTime();
      const prevDays = typeof report.stayDays === 'number' && report.stayDays >= 1 ? report.stayDays : null;
      const expectedMs = report.expectedCheckOutAt
        ? new Date(report.expectedCheckOutAt).getTime()
        : prevDays
          ? checkInMs + prevDays * 86400000
          : null;

      const checkOutType: 'early' | 'on_time' | 'overdue' =
        expectedMs === null
          ? 'on_time'
          : now.getTime() < expectedMs
            ? 'early'
            : now.getTime() > expectedMs
              ? 'overdue'
              : 'on_time';

      const updateFields = {
        stayStatus: 'checked_out' as const,
        actualCheckOutAt: nowIso,
        checkOutType,
        stayUpdatedAt: nowIso,
      };
      if (user?.uid) {
        await upsertPendingStayUpdateOutbox(user.uid, {
          reportId: report.id,
          fields: updateFields,
          updatedAt: nowIso,
        });
      }

      const canTryImmediateServerWrite =
        !(typeof navigator !== 'undefined' && !navigator.onLine) && !isServerWriteQuotaPaused();
      let queuedOffline = !canTryImmediateServerWrite;
      if (canTryImmediateServerWrite) {
        const updatePromise = updateDoc(doc(db, 'reports', report.id), updateFields);
        const res = await Promise.race([
          updatePromise.then(() => 'synced' as const).catch((err) => err),
          new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 2000))
        ]);
        if (res === 'synced') {
          queuedOffline = false;
          clearServerWriteQuotaPause();
          if (user?.uid) {
            void removePendingStayUpdateOutbox(user.uid, report.id);
          }
        } else if (res === 'timeout') {
          queuedOffline = true;
          void updatePromise
            .then(() => {
              clearServerWriteQuotaPause();
              if (user?.uid) {
                void removePendingStayUpdateOutbox(user.uid, report.id);
              }
            })
            .catch((e) => {
              if (isQuotaExceededError(e)) markServerWriteQuotaPaused(10 * 60 * 1000);
              else if (isTransientWriteError(e)) markServerWriteQuotaPaused(45 * 1000);
            });
        } else {
          if (isQuotaExceededError(res)) markServerWriteQuotaPaused(10 * 60 * 1000);
          else if (isTransientWriteError(res)) markServerWriteQuotaPaused(45 * 1000);
          queuedOffline = true;
        }
      }

      upsertLocalReportCache(report.id, updateFields);
      setSelectedReport((prev: any) => (prev?.id === report.id ? { ...prev, ...updateFields } : prev));
      setStayActionFeedback({
        type: 'success',
        text: queuedOffline
          ? 'መውጣቱ በስልክዎ ላይ ተመዝግቧል — ኮታ/ኢንተርኔት ሲመቻች በራሱ ይላካል። / Checked out locally, will sync automatically.'
          : checkOutType === 'early'
            ? 'እንግዳው ከተባለው ቀን ቀድሞ እንደወጣ ተመዝግቧል! / Guest marked as checked out early.'
            : checkOutType === 'overdue'
              ? 'መውጫ ቀኑ ያለፈበት እንግዳ እንደወጣ ተመዝግቧል! / Overdue guest marked as checked out.'
              : 'እንግዳው እንደወጣ ተመዝግቧል! / Guest marked as checked out.',
      });
    } catch (err) {
      console.error('Check-out update failed:', err);
      setStayActionFeedback({
        type: 'error',
        text: 'መውጣቱን መመዝገብ አልተቻለም። እባክዎ ደግመው ይሞክሩ።',
      });
    } finally {
      setIsUpdatingStay(false);
      setUpdatingStayId(null);
    }
  };

  const handleReactivateGuest = async (report: any) => {
    if (!report?.id) return;
    try {
      setIsUpdatingStay(true);
      setUpdatingStayId(report.id);
      setStayActionFeedback(null);
      const nowDate = await Promise.race([
        getAccurateSubmissionDate().catch(() => getAccurateNow()),
        new Promise<Date>((resolve) => setTimeout(() => resolve(getAccurateNow()), 600)),
      ]);
      const nowIso = nowDate.toISOString();
      if (user?.uid) {
        await upsertPendingStayUpdateOutbox(user.uid, {
          reportId: report.id,
          fields: { stayStatus: 'active', stayUpdatedAt: nowIso },
          deleteFields: ['actualCheckOutAt', 'checkOutType'],
          updatedAt: nowIso,
        });
      }

      const canTryImmediateServerWrite =
        !(typeof navigator !== 'undefined' && !navigator.onLine) && !isServerWriteQuotaPaused();
      let queuedOffline = !canTryImmediateServerWrite;
      if (canTryImmediateServerWrite) {
        const updatePromise = updateDoc(doc(db, 'reports', report.id), {
          stayStatus: 'active',
          actualCheckOutAt: deleteField(),
          checkOutType: deleteField(),
          stayUpdatedAt: nowIso,
        });
        const res = await Promise.race([
          updatePromise.then(() => 'synced' as const).catch((err) => err),
          new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 2000))
        ]);
        if (res === 'synced') {
          queuedOffline = false;
          clearServerWriteQuotaPause();
          if (user?.uid) {
            void removePendingStayUpdateOutbox(user.uid, report.id);
          }
        } else if (res === 'timeout') {
          queuedOffline = true;
          void updatePromise
            .then(() => {
              clearServerWriteQuotaPause();
              if (user?.uid) {
                void removePendingStayUpdateOutbox(user.uid, report.id);
              }
            })
            .catch((e) => {
              if (isQuotaExceededError(e)) markServerWriteQuotaPaused(10 * 60 * 1000);
              else if (isTransientWriteError(e)) markServerWriteQuotaPaused(45 * 1000);
            });
        } else {
          if (isQuotaExceededError(res)) markServerWriteQuotaPaused(10 * 60 * 1000);
          else if (isTransientWriteError(res)) markServerWriteQuotaPaused(45 * 1000);
          queuedOffline = true;
        }
      }

      upsertLocalReportCache(
        report.id,
        { stayStatus: 'active', stayUpdatedAt: nowIso },
        ['actualCheckOutAt', 'checkOutType']
      );
      setSelectedReport((prev: any) => {
        if (prev?.id !== report.id) return prev;
        const copy = { ...prev, stayStatus: 'active', stayUpdatedAt: nowIso };
        delete copy.actualCheckOutAt;
        delete copy.checkOutType;
        return copy;
      });
      setStayActionFeedback({
        type: 'success',
        text: queuedOffline
          ? 'እንግዳው በስልክዎ ላይ እንደ አክቲቭ ተመልሷል — ኮታ/ኢንተርኔት ሲመቻች ይላካል።'
          : 'እንግዳው ሆቴሉ ውስጥ እንዳለ (Active) ተመዝግቧል! / Guest marked as present in hotel.',
      });
    } catch (err) {
      console.error('Reactivate stay failed:', err);
      setStayActionFeedback({
        type: 'error',
        text: 'ሁኔታውን መመለስ አልተቻለም። እባክዎ ደግመው ይሞክሩ።',
      });
    } finally {
      setIsUpdatingStay(false);
      setUpdatingStayId(null);
    }
  };

  const handleCheckOutAllOverdue = async (targetReports: any[]) => {
    const overdueList = targetReports.filter((r) => getGuestStayInfo(r).isOverdue && r.id);
    if (overdueList.length === 0) {
      setConfirmBulkOverdueScope('none');
      return;
    }

    try {
      setIsBulkCheckingOutOverdue(true);
      const nowIso = (await getAccurateSubmissionDate()).toISOString();
      const chunks: any[][] = [];
      for (let i = 0; i < overdueList.length; i += 400) {
        chunks.push(overdueList.slice(i, i + 400));
      }

      const canTryImmediateServerWrite =
        !(typeof navigator !== 'undefined' && !navigator.onLine) && !isServerWriteQuotaPaused();
      let queuedOffline = !canTryImmediateServerWrite;

      if (user?.uid) {
        await Promise.all(
          overdueList.map((r) =>
            upsertPendingStayUpdateOutbox(user.uid, {
              reportId: r.id,
              fields: {
                stayStatus: 'checked_out',
                actualCheckOutAt: nowIso,
                checkOutType: 'overdue',
                stayUpdatedAt: nowIso,
              },
              updatedAt: nowIso,
            })
          )
        );
      }

      if (canTryImmediateServerWrite) {
        for (const chunk of chunks) {
          const batch = writeBatch(db);
          chunk.forEach((r) => {
            batch.update(doc(db, 'reports', r.id), {
              stayStatus: 'checked_out',
              actualCheckOutAt: nowIso,
              checkOutType: 'overdue',
              stayUpdatedAt: nowIso,
            });
          });
          const commitPromise = batch.commit();
          const res = await Promise.race([
            commitPromise.then(() => 'synced' as const).catch((err) => err),
            new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), 2500))
          ]);
          if (res === 'synced') {
            clearServerWriteQuotaPause();
            if (user?.uid) {
              chunk.forEach((r) => {
                void removePendingStayUpdateOutbox(user.uid, r.id);
              });
            }
          } else if (res === 'timeout') {
            queuedOffline = true;
            void commitPromise
              .then(() => {
                clearServerWriteQuotaPause();
                if (user?.uid) {
                  chunk.forEach((r) => {
                    void removePendingStayUpdateOutbox(user.uid, r.id);
                  });
                }
              })
              .catch((e) => {
                if (isQuotaExceededError(e)) markServerWriteQuotaPaused();
              });
          } else if (isTransientWriteError(res)) {
            if (isQuotaExceededError(res)) markServerWriteQuotaPaused();
            queuedOffline = true;
            break;
          } else {
            throw res;
          }
        }
      }

      overdueList.forEach((r) => {
        upsertLocalReportCache(r.id, {
          stayStatus: 'checked_out',
          actualCheckOutAt: nowIso,
          checkOutType: 'overdue',
          stayUpdatedAt: nowIso,
        });
      });

      setConfirmBulkOverdueScope('none');
      setStayActionFeedback({
        type: 'success',
        text: queuedOffline
          ? `መውጫ ቀናቸው ያለፈባቸው ${overdueList.length} እንግዶች በስልክዎ ላይ እንደወጡ ተመዝግበዋል! / Marked ${overdueList.length} overdue guests left locally.`
          : `መውጫ ቀናቸው ያለፈባቸው ${overdueList.length} እንግዶች ሁሉ እንደወጡ ተመዝግበዋል! / Marked ${overdueList.length} overdue guests as checked out.`,
      });
    } catch (err) {
      console.error('Bulk overdue checkout failed:', err);
      setStayActionFeedback({
        type: 'error',
        text: 'ጊዜያቸው ያለፈባቸውን በአንድነት መዝጋት አልተቻለም። እባክዎ ደግመው ይሞክሩ።',
      });
    } finally {
      setIsBulkCheckingOutOverdue(false);
    }
  };

  const markAsRead = async (reportId: string) => {
    if (!reportId) return;
    setLiveAlertReports((prev) => prev.filter((r) => r.id !== reportId));
    setRealtimeToast((prev) => (prev?.report?.id === reportId ? null : prev));

    // Persistent view-once / count-once guard: reopening an already-viewed report never re-counts or rewrites Firestore
    const existing = reportsMapRef.current.get(reportId);
    if (
      viewedOnceIdsRef.current.has(reportId) ||
      hasDocumentBeenCounted(`viewed::${reportId}`) ||
      existing?.isReadByPolice === true
    ) {
      viewedOnceIdsRef.current.add(reportId);
      return;
    }
    viewedOnceIdsRef.current.add(reportId);
    markDocumentCountedOnce(`viewed::${reportId}`, profile?.role);
    upsertLocalReportCache(reportId, { isReadByPolice: true });
    try {
      await updateDoc(doc(db, 'reports', reportId), { isReadByPolice: true });
    } catch (err) {
      if (!isQuotaExceededError(err)) {
        console.error(err);
      }
    }
  };

  const renderOverview = () => {
    const daysCount = chartRange === '7d' ? 7 : chartRange === '14d' ? 14 : 30;
    const todayDate = getAccurateNow();
    const dayBuckets = Array.from({ length: daysCount }, (_, i) => {
      const d = shiftEthiopiaDays(todayDate, -(daysCount - 1 - i));
      return {
        isoKey: getEthiopiaDayKey(d),
        label: formatEthiopiaShortDate(d),
        fullDate: formatEthiopiaDate(d),
      };
    });

    const { reportsByDay, dailyGroupsMap, overviewEarliestMs: memoEarliestMs } = overviewDailyStats;
    let overviewEarliestMs = memoEarliestMs;
    if (dailyStatsDoc.dailyCounts) {
      Object.keys(dailyStatsDoc.dailyCounts).forEach((dk) => {
        if (/^\d{4}-\d{2}-\d{2}$/.test(dk)) {
          const dMs = parseEthiopiaDayKeyToNoonUtc(dk);
          if (!Number.isNaN(dMs)) {
            overviewEarliestMs = Math.min(overviewEarliestMs, dMs);
          }
        }
      });
    }

    const chartData = dayBuckets.map((bucket) => {
      const stats = reportsByDay.get(bucket.isoKey) || { total: 0, wanted: 0 };
      const savedDayTotal =
        profile?.role === 'regional_police' && dailyStatsDoc.loaded
          ? Number(dailyStatsDoc.dailyCounts?.[bucket.isoKey] || 0)
          : 0;
      return {
        name: bucket.label,
        fullDate: bucket.fullDate,
        entries: Math.max(stats.total, savedDayTotal),
        wanted: stats.wanted,
      };
    });

    const periodTotalEntries = chartData.reduce((sum, d) => sum + d.entries, 0);
    const dailyAverage = (periodTotalEntries / daysCount).toFixed(1);
    const todayKey = currentDayKey || getEthiopiaDayKey(todayDate);
    const todayEntries = reportsByDay.get(todayKey)?.total || 0;
    const peakDay = chartData.reduce(
      (max, curr) => (curr.entries > max.entries ? curr : max),
      chartData[0] || { name: '-', entries: 0, fullDate: '-' }
    );

    const overviewStartDate = Number.isFinite(overviewEarliestMs)
      ? new Date(overviewEarliestMs)
      : shiftEthiopiaDays(todayDate, -6);
    const allCalendarDays = enumerateCalendarDaysDescending(overviewStartDate, todayDate, 1500);

    const hasComplianceAreaScope = Boolean(
      complianceAreaFilter.area || complianceAreaFilter.wereda || complianceAreaFilter.kebele
    );
    const areaScopedHotels = hasComplianceAreaScope
      ? hotelCompliance.areaFilteredEntries.map((e) => e.hotel)
      : scopedRegisteredHotels;

    const dailyCollectedList = allCalendarDays.map((calDay) => {
      const group = dailyGroupsMap.get(calDay.dateKey);
      let total = group?.total || 0;
      const wantedCount = group?.wantedCount || 0;
      const unreadCount = group?.unreadCount || 0;
      let hotelsCount = group?.hotels.size || 0;
      const latestTime = group?.latestTime || '—';

      let missedHotelsCount = 0;
      let missedHotelNames: string[] = [];
      let reportedHotelNames: string[] = [];
      let reportedHotelsList: any[] = [];
      let missedHotelsList: any[] = [];
      let expectedHotelsCount = 1;

      if (profile?.role !== 'receptionist') {
        const dayEndMs = getEthiopiaDayEndMs(calDay.dateKey);
        const expectedHotels = areaScopedHotels.filter((h) => {
          if (!h.createdAt) return true;
          const ms = new Date(h.createdAt).getTime();
          return Number.isNaN(ms) || ms <= dayEndMs;
        });
        const complianceBucket = complianceStore?.days?.[calDay.dateKey];
        const didHotelReport = (h: any) => {
          const hUid = h.uid || h.id;
          if (group?.hotelUids.has(hUid)) return true;
          if (!complianceBucket) return false;
          return resolveHotelDayCompliance(
            complianceBucket,
            hUid,
            h.hotelName || h.fullName || ''
          ).count > 0;
        };
        expectedHotelsCount = expectedHotels.length;
        reportedHotelsList = expectedHotels.filter(didHotelReport);
        missedHotelsList = expectedHotels.filter((h) => !didHotelReport(h));
        if (hasComplianceAreaScope || complianceBucket) {
          hotelsCount = Math.max(hotelsCount, reportedHotelsList.length);
          const scopedTotal = reportedHotelsList.reduce((sum, h) => {
            const comp = hotelCompliance.byUid.get(h.uid || h.id);
            const dayLog = comp?.dailyLog.find((d) => d.dateKey === calDay.dateKey);
            return sum + (dayLog?.count || 0);
          }, 0);
          total = hasComplianceAreaScope ? scopedTotal : Math.max(total, scopedTotal);
        }
        reportedHotelNames = reportedHotelsList.map((h) => h.hotelName || h.fullName || 'Unnamed');
        missedHotelsCount = missedHotelsList.length;
        missedHotelNames = missedHotelsList.map((h) => h.hotelName || h.fullName || 'Unnamed');
      } else {
        missedHotelsCount = total === 0 ? 1 : 0;
      }

      if (
        !hasComplianceAreaScope &&
        profile?.role === 'regional_police' &&
        dailyStatsDoc.loaded
      ) {
        total = Math.max(total, Number(dailyStatsDoc.dailyCounts?.[calDay.dateKey] || 0));
      }

      const dayStatus: 'reported' | 'partial' | 'missed' =
        total === 0
          ? 'missed'
          : profile?.role !== 'receptionist' && missedHotelsCount > 0
            ? 'partial'
            : 'reported';

      return {
        dateKey: calDay.dateKey,
        displayDate: calDay.displayDate,
        relativeLabel: calDay.relativeLabel,
        total,
        wantedCount,
        unreadCount,
        hotelsCount,
        latestTime,
        expectedHotelsCount,
        reportedHotelNames,
        missedHotelsCount,
        missedHotelNames,
        reportedHotelsList,
        missedHotelsList,
        dayStatus,
      };
    });

    const reportedCalendarDaysCount = dailyCollectedList.filter((d) => d.total > 0).length;
    const missedCalendarDaysCount = dailyCollectedList.filter((d) =>
      profile?.role !== 'receptionist'
        ? d.total === 0 || d.missedHotelsCount > 0
        : d.total === 0
    ).length;

    const filteredDailyCollectedList = dailyCollectedList.filter((d) => {
      if (dashboardDailyStatusFilter === 'reported') return d.total > 0;
      if (dashboardDailyStatusFilter === 'missed') {
        return profile?.role !== 'receptionist'
          ? d.total === 0 || d.missedHotelsCount > 0
          : d.total === 0;
      }
      return true;
    });

    const visibleDailyList = showAllDashboardDays
      ? filteredDailyCollectedList
      : filteredDailyCollectedList.slice(0, 10);

    const activeDayKey =
      selectedDashboardDay === 'today' ? todayKey : selectedDashboardDay;

    const overviewSearchTrimmed = reportSearchQuery.toLowerCase().trim();
    const liveTableReports = reports.filter((r) => {
      // When searching by text without an explicit day lock (or while searching across archive), match everywhere unless day is explicitly locked
      if (activeDayKey !== 'all' && !overviewSearchTrimmed) {
        if (!r.createdAt) return false;
        if (getEthiopiaDayKey(r.createdAt) !== activeDayKey) return false;
      }
      if (overviewSearchTrimmed) {
        if (!reportMatchesSearchText(r, reportSearchQuery, formatAddressSummary(r.hotelAddress))) {
          return false;
        }
      }
      return true;
    });

    const isExpandedLiveList =
      showAllLiveRows ||
      reportFeedMode === 'all' ||
      Boolean(overviewSearchTrimmed) ||
      profile?.role !== 'regional_police';
    const liveTotalPages = Math.max(1, Math.ceil(liveTableReports.length / REPORTS_PAGE_SIZE));
    const safeLivePage = Math.min(Math.max(1, liveOverviewPage), liveTotalPages);
    const liveStartIdx = (safeLivePage - 1) * REPORTS_PAGE_SIZE;
    const visibleLiveReports = isExpandedLiveList
      ? liveTableReports.slice(liveStartIdx, liveStartIdx + REPORTS_PAGE_SIZE)
      : liveTableReports.slice(0, 15);

    const statusData = [
      { name: 'Clear / ንጹህ', value: reports.filter(r => !r.isWantedMatch).length, color: '#10b981' },
      { name: 'Wanted / ተፈላጊ', value: reports.filter(r => r.isWantedMatch).length, color: '#ef4444' }
    ];

    return (
      <div className="space-y-6">
        {/* Mobile Quick Action Bar: Open Full Reports or Sync Immediately */}
        <div className="md:hidden grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => selectTab('reports')}
            className="flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl bg-slate-900 text-white text-xs font-extrabold shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <FileText className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">ሁሉም ሪፖርቶች ({displayTotalReportsCount.toLocaleString()})</span>
          </button>
          <button
            type="button"
            disabled={isSyncingScopedReports || isLoadingAllReports}
            onClick={() => {
              void flushPendingOutbox({ ignorePause: true });
              if (profile?.role === 'regional_police') {
                allArchiveLoadedRef.current = false;
                allArchiveMapRef.current.clear();
                setArchiveSyncTrigger((n) => n + 1);
                void syncStatsDailyFromCounts();
              } else {
                scopedRefreshRef.current('manual');
              }
            }}
            className="flex items-center justify-center gap-2 px-3.5 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-sm active:scale-[0.98] disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={cn('w-4 h-4 shrink-0', (isSyncingScopedReports || isLoadingAllReports) && 'animate-spin')} />
            <span>{isSyncingScopedReports || isLoadingAllReports ? 'በመጫን ላይ...' : 'አዲስ አምጣ / Sync'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
          <StatCard 
            label="Total Reports / አጠቃላይ የተላከ ሪፖርት" 
            value={
              <span className="tabular-nums">
                {displayTotalReportsCount.toLocaleString()}
              </span>
            }
            subtext={
              displayTotalReportsCount > reports.length
                ? `ሁሉንም ለማየት ይጫኑ · የተጫኑ: ${reports.length.toLocaleString()}`
                : 'ሁሉንም ለማየት ይጫኑ'
            }
            icon={FileText} 
            color="bg-blue-600"
            active={profile?.role === 'regional_police' && reportFeedMode === 'all' && selectedDashboardDay === 'all'}
            onClick={() => {
              if (profile?.role === 'regional_police') {
                setReportFeedMode('all');
              }
              setSelectedDashboardDay('all');
              setShowAllLiveRows(true);
              setLiveOverviewPage(1);
              setTimeout(() => {
                liveReportsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 80);
            }}
          />
          <StatCard 
            label="Today's Reports / የዛሬ ሪፖርቶች" 
            value={
              <span className="tabular-nums text-amber-700">
                {profile?.role === 'regional_police' && dailyStatsDoc.loaded
                  ? Math.max(Number(dailyStatsDoc.dailyCounts?.[todayKey] || 0), todayEntries).toLocaleString()
                  : todayEntries.toLocaleString()}
              </span>
            }
            subtext={`${todayKey} · ጠዋት 12:00 – ንጋት 12:00`}
            icon={Calendar} 
            color="bg-amber-600"
            active={selectedDashboardDay === 'today' || reportFeedMode === 'today'}
            onClick={() => {
              if (profile?.role === 'regional_police') {
                setReportFeedMode('today');
              }
              setSelectedComplianceDate(todayKey);
              setSelectedDashboardDay(todayKey);
              setDailyBreakdownTab('all_guests');
              setDailySelectedHotelUid('all');
              setDailyBreakdownSearch('');
              setShowAllLiveRows(false);
              setLiveOverviewPage(1);
              setTimeout(() => {
                dailyBreakdownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 80);
            }}
          />
          <StatCard 
            label="In Hotel Now / ሆቴሉ ውስጥ ያሉ" 
            value={<span className="tabular-nums text-emerald-700">{guestPresenceSummary.presentCount}</span>} 
            subtext={`የወጡ / Left: ${guestPresenceSummary.leftCount}`}
            icon={UserCheck} 
            color="bg-emerald-600" 
          />
          <StatCard 
            label="Expired Stay / ቀኑ ያለፈባቸው" 
            value={<span className={cn("tabular-nums", guestPresenceSummary.overdueCount > 0 ? "text-rose-700" : "text-slate-900")}>{guestPresenceSummary.overdueCount}</span>} 
            subtext={guestPresenceSummary.overdueCount > 0 ? 'እርምጃ ያስፈልጋል' : 'ሁሉም በጊዜው ነው'}
            icon={Clock} 
            color={guestPresenceSummary.overdueCount > 0 ? "bg-rose-600" : "bg-slate-700"} 
          />
          {profile?.role !== 'receptionist' && (
            <>
              <StatCard 
                label="Registered Hotels / የተመዘገቡ ሆቴሎች" 
                value={<span className="tabular-nums">{scopedRegisteredHotels.length}</span>} 
                icon={Hotel} 
                color="bg-teal-600" 
              />
              <StatCard 
                label="Not Reported Today / ዛሬ ያልላኩ" 
                value={<span className="tabular-nums text-rose-700">{hotelCompliance.notReportedToday.length}</span>} 
                icon={ShieldAlert} 
                color="bg-rose-600" 
                onClick={() => {
                  setSelectedComplianceDate(hotelCompliance.todayKey);
                  setOverviewComplianceTab('not_reported');
                  dailyCompliancePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              />
              {profile?.role === 'regional_police' && (
                <StatCard 
                  label="Police Users / የፖሊስ ተጠቃሚዎች" 
                  value={<span className="tabular-nums">{allUsers.filter(u => ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(u.role)).length}</span>} 
                  icon={Shield} 
                  color="bg-amber-600" 
                />
              )}
              <StatCard 
                label="Wanted Matches / የተገኙ ተፈላጊዎች" 
                value={<span className="tabular-nums">{reports.filter(r => r.isWantedMatch).length}</span>} 
                icon={ShieldAlert} 
                color="bg-red-600" 
              />
              <StatCard 
                label="Unread Alerts / ያልተነበቡ ማስጠንቀቂያዎች" 
                value={<span className="tabular-nums">{notifications.length}</span>} 
                icon={Bell} 
                color="bg-indigo-600" 
              />
            </>
          )}
        </div>

        {/* Guest Presence Tracker: Present in Hotel vs Overdue vs Checked Out */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  የእንግዶች መገኘት ክትትል / Guest Presence (ያሉ vs የወጡ)
                </h3>
                <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-extrabold rounded-full tabular-nums">
                  ያሉ: {guestPresenceSummary.presentCount}
                </span>
                {guestPresenceSummary.overdueCount > 0 && (
                  <span className="px-2.5 py-0.5 bg-rose-600 text-white text-xs font-extrabold rounded-full tabular-nums">
                    ቀኑ ያለፈባቸው: {guestPresenceSummary.overdueCount}
                  </span>
                )}
                <span className="px-2.5 py-0.5 bg-slate-200 text-slate-800 text-xs font-extrabold rounded-full tabular-nums">
                  የወጡ (የሌሉ): {guestPresenceSummary.leftCount}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                ሆቴሉ ውስጥ ያሉትንና የወጡትን በግልጽ ይለዩ፤ የመውጫ ቀናቸው ያለፈባቸውን ወይም የወጡ እንግዶችን በአንድ ንኪ «ወጥቷል» ብለው ይዝጉ
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'present', label: `ሆቴሉ ውስጥ ያሉ (${guestPresenceSummary.presentCount})` },
                  { id: 'overdue', label: `ቀኑ ያለፈባቸው (${guestPresenceSummary.overdueCount})` },
                  { id: 'left', label: `የወጡ / የሌሉ (${guestPresenceSummary.leftCount})` },
                  { id: 'all', label: `ሁሉም (${reports.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOverviewPresenceFilter(tab.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer tabular-nums',
                    overviewPresenceFilter === tab.id
                      ? tab.id === 'overdue'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : tab.id === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {guestPresenceSummary.overdueCount > 0 && (
            <div className="px-4 sm:px-6 py-3 bg-rose-50 border-b border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 text-xs text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">
                    መውጫ ቀናቸው ተሞልቶ ያለፈባቸው {guestPresenceSummary.overdueCount} እንግዶች አሉ!
                  </p>
                  <p className="text-[11px] text-rose-700 font-medium">
                    ከሆቴሉ ወጥተው ከሆነ «ወጥቷል / Mark Left» ይጫኑ፤ አሁንም የሚቆዩ ከሆነ ክሊክ አድርገው ቀን ያራዝሙ።
                  </p>
                </div>
              </div>
              {confirmBulkOverdueScope === 'overview' ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isBulkCheckingOutOverdue}
                    onClick={() => handleCheckOutAllOverdue(reports)}
                    className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition disabled:opacity-50 cursor-pointer"
                  >
                    {isBulkCheckingOutOverdue ? 'በመዝጋት ላይ...' : `አረጋግጥ (${guestPresenceSummary.overdueCount}ቱን እንደወጡ መዝግብ)`}
                  </button>
                  <button
                    type="button"
                    disabled={isBulkCheckingOutOverdue}
                    onClick={() => setConfirmBulkOverdueScope('none')}
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    ተው / Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkOverdueScope('overview')}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ሁሉንም ጊዜያቸው ያለፈባቸውን እንደወጡ መዝግብ ({guestPresenceSummary.overdueCount})
                </button>
              )}
            </div>
          )}

          {stayActionFeedback && activeTab === 'overview' && (
            <div
              className={cn(
                'mx-4 sm:mx-6 mt-3 p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2',
                stayActionFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              )}
            >
              <span>{stayActionFeedback.text}</span>
              <button type="button" onClick={() => setStayActionFeedback(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {(() => {
            const list =
              overviewPresenceFilter === 'present'
                ? guestPresenceSummary.presentReports
                : overviewPresenceFilter === 'overdue'
                  ? guestPresenceSummary.overdueReports
                  : overviewPresenceFilter === 'left'
                    ? guestPresenceSummary.leftReports
                    : reports;

            if (list.length === 0) {
              return (
                <div className="p-6 text-center text-xs text-slate-400 font-semibold">
                  በዚህ ምርጫ ውስጥ እንግዳ የለም / No guests in this status filter.
                </div>
              );
            }

            return (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto custom-scrollbar">
                {list.slice(0, 24).map((report) => {
                  const stay = getGuestStayInfo(report);
                  const isBusy = updatingStayId === report.id;
                  return (
                    <div
                      key={report.id}
                      onClick={() => {
                        setStayActionFeedback(null);
                        setSelectedReport(report);
                        if (profile?.role !== 'receptionist') markAsRead(report.id);
                      }}
                      className={cn(
                        'p-3.5 rounded-2xl border transition flex flex-col justify-between gap-2.5 cursor-pointer',
                        stay.isCheckedOut
                          ? 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                          : stay.isOverdue
                            ? 'bg-rose-50/60 border-rose-300 hover:border-rose-400'
                            : 'bg-emerald-50/35 border-emerald-200 hover:border-emerald-400'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                'w-2 h-2 rounded-full shrink-0',
                                stay.isCheckedOut
                                  ? 'bg-slate-400'
                                  : stay.isOverdue
                                    ? 'bg-rose-600 animate-pulse'
                                    : 'bg-emerald-500'
                              )}
                            />
                            <p className="text-xs font-extrabold text-slate-900 truncate">{report.guestName}</p>
                          </div>
                          <p className="text-[11px] text-slate-600 truncate mt-0.5">
                            {report.hotelName} {report.roomNumber ? `· ክፍል ${report.roomNumber}` : ''}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                            {stay.actualCheckOutDate
                              ? `የወጡበት: ${formatEthiopiaShortDate(stay.actualCheckOutDate)}, ${formatEthiopiaTime(stay.actualCheckOutDate)}`
                              : stay.expectedCheckOutDate
                                ? `መውጫ: ${formatEthiopiaDate(stay.expectedCheckOutDate)}${stay.overdueLabel ? ` (${stay.overdueLabel})` : ''}`
                                : `ገብቷል: ${formatEthiopiaShortDate(report.createdAt)}`}
                          </p>
                        </div>
                        <span className={cn('px-2 py-0.5 rounded-md border text-[10px] font-extrabold whitespace-nowrap shrink-0', stay.badgeTone)}>
                          {stay.presenceLabel}
                        </span>
                      </div>

                      {canManageReportStay(report) && (
                        <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-200/70" onClick={(e) => e.stopPropagation()}>
                          {!stay.isCheckedOut ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCheckOutGuest(report)}
                              className={cn(
                                'px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-white transition flex items-center gap-1 cursor-pointer disabled:opacity-50',
                                stay.isOverdue
                                  ? 'bg-rose-600 hover:bg-rose-700'
                                  : 'bg-slate-900 hover:bg-slate-800'
                              )}
                            >
                              <LogOut className="w-3 h-3" />
                              {isBusy ? 'በመዝጋት ላይ...' : 'ወጥቷል / Mark Left'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReactivateGuest(report)}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 transition cursor-pointer disabled:opacity-50"
                            >
                              {isBusy ? '...' : 'ሆቴሉ ውስጥ አለ / Re-activate'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className={cn(
            "bg-white p-6 md:p-7 rounded-3xl border border-slate-200/90 shadow-sm min-w-0",
            profile?.role === 'receptionist' ? "lg:col-span-3" : "lg:col-span-2"
          )}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="text-lg font-extrabold text-slate-900">Daily Guest Entries / የዕለት እንግዶች ፍሰት</h3>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium mt-1">
                  <span>Foot traffic trend</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Today: <strong className="text-slate-800">{todayEntries}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Avg/day: <strong className="text-slate-800">{dailyAverage}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Peak: <strong className="text-slate-800">{peakDay.entries}</strong> ({peakDay.name})</span>
                </div>
              </div>

              {/* Interactive Range & Chart Type Controls */}
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/70">
                  {(['7d', '14d', '30d'] as const).map((range) => (
                    <button
                      key={range}
                      type="button"
                      onClick={() => setChartRange(range)}
                      className={cn(
                        "px-2.5 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0",
                        chartRange === range
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {range === '7d' ? '7 Days' : range === '14d' ? '14 Days' : '30 Days'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setChartType('area')}
                    className={cn(
                      "px-2.5 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0",
                      chartType === 'area'
                        ? "bg-white text-amber-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Trend
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('bar')}
                    className={cn(
                      "px-2.5 py-1 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0",
                      chartType === 'bar'
                        ? "bg-white text-amber-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    Bars
                  </button>
                </div>
              </div>
            </div>

            <div className="h-[260px] sm:h-[300px] w-full min-w-0">
              <ResponsiveContainer width="100%" height={260} minWidth={0}>
                {chartType === 'area' ? (
                  <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="guestEntriesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#d97706" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#d97706" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      minTickGap={16}
                      tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="bg-slate-950 text-white px-3.5 py-2.5 rounded-xl border border-slate-800 shadow-xl text-xs space-y-1">
                            <p className="font-bold text-amber-300">{row.fullDate}</p>
                            <p className="tabular-nums font-semibold">
                              Guest Entries / እንግዶች: <span className="font-extrabold text-white">{row.entries}</span>
                            </p>
                            {profile?.role !== 'receptionist' && row.wanted > 0 && (
                              <p className="tabular-nums font-semibold text-rose-400">
                                Wanted Alerts / ተፈላጊ: {row.wanted}
                              </p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="entries"
                      name="Daily Guest Entries"
                      stroke="#d97706"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#guestEntriesFill)"
                      activeDot={{ r: 5, fill: '#b45309', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      minTickGap={16}
                      tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="bg-slate-950 text-white px-3.5 py-2.5 rounded-xl border border-slate-800 shadow-xl text-xs space-y-1">
                            <p className="font-bold text-amber-300">{row.fullDate}</p>
                            <p className="tabular-nums font-semibold">
                              Guest Entries / እንግዶች: <span className="font-extrabold text-white">{row.entries}</span>
                            </p>
                            {profile?.role !== 'receptionist' && row.wanted > 0 && (
                              <p className="tabular-nums font-semibold text-rose-400">
                                Wanted Alerts / ተፈላጊ: {row.wanted}
                              </p>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="entries" name="Daily Guest Entries" fill="#d97706" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {profile?.role !== 'receptionist' && (
            <div className="bg-white p-6 md:p-7 rounded-3xl border border-slate-200/90 shadow-sm flex flex-col justify-between min-w-0">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">Status Distribution</h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">የሁኔታዎች ስርጭት · Real-time</p>
                  </div>
                </div>
                <div className="h-[220px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height={220} minWidth={0}>
                    <PieChart cx="50%" cy="50%">
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={6}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="space-y-2.5 mt-4 pt-4 border-t border-slate-100">
                {statusData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50/80 border border-slate-100">
                    <div className="flex items-center">
                      <div className="w-3.5 h-3.5 rounded-full mr-2.5 shadow-xs" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-bold text-slate-700">{item.name}</span>
                    </div>
                    <span className="text-xs font-black text-slate-900 tabular-nums px-2 py-0.5 bg-white rounded-lg border border-slate-200 shadow-2xs">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Daily Hotel Reporting Compliance Panel (All Police Roles) */}
        {profile?.role !== 'receptionist' && (
          <div ref={dailyCompliancePanelRef} className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden scroll-mt-4">
            <div className="p-4 sm:p-6 border-b border-slate-100 space-y-3 bg-slate-50/70">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Building2 className="w-5 h-5 text-amber-600 shrink-0" />
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      የዕለቱ የአልጋ ቤቶች ሪፖርት ክትትል / Daily Hotel Reporting Status
                    </h3>
                    <span className="px-2.5 py-0.5 bg-slate-900 text-white text-xs font-bold rounded-full tabular-nums">
                      {hotelCompliance.areaFilteredEntries.length} ሆቴሎች
                    </span>
                    {isLoadingComplianceDate && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-bold">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        በመጫን ላይ...
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {hotelCompliance.selectedDateKey === hotelCompliance.todayKey
                      ? `ዛሬ (${hotelCompliance.selectedDateKey})`
                      : hotelCompliance.selectedDateKey === hotelCompliance.yesterdayKey
                        ? `ትናንትና (${hotelCompliance.selectedDateKey})`
                        : `ቀን ${hotelCompliance.selectedDateKey}`}{' '}
                    · {ETHIOPIA_OPERATIONAL_DAY_WINDOW_LABEL} · ክሊክ አድርገው ፎልደራቸውን ይመልከቱ
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOverviewComplianceTab('not_reported')}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer tabular-nums',
                      overviewComplianceTab === 'not_reported'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                    )}
                  >
                    ያልላኩ ({hotelCompliance.notReportedOnSelectedDate.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverviewComplianceTab('reported')}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer tabular-nums',
                      overviewComplianceTab === 'reported'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    )}
                  >
                    የላኩ ({hotelCompliance.reportingOnSelectedDate.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHotelDailyFilter(overviewComplianceTab === 'not_reported' ? 'not_reported' : 'reported');
                      setHotelViewMode('folders');
                      setSelectedHotelFolder(null);
                      setActiveTab('hotels');
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 transition cursor-pointer"
                  >
                    ፎልደሮችን ክፈት / Folders →
                  </button>
                </div>
              </div>

              {/* Date Selector (Today / Yesterday / Any Date) + Jurisdiction/Area Filter */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 pt-2 border-t border-slate-200/70">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-600 mr-1">ቀን / Date:</span>
                  <button
                    type="button"
                    onClick={() => setSelectedComplianceDate(hotelCompliance.todayKey)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer',
                      hotelCompliance.selectedDateKey === hotelCompliance.todayKey
                        ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                    )}
                  >
                    ዛሬ / Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedComplianceDate(hotelCompliance.yesterdayKey)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer',
                      hotelCompliance.selectedDateKey === hotelCompliance.yesterdayKey
                        ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                    )}
                  >
                    ትናንትና / Yesterday
                  </button>
                  <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <input
                      type="date"
                      max={hotelCompliance.todayKey}
                      value={hotelCompliance.selectedDateKey}
                      onChange={(e) => {
                        if (e.target.value) {
                          setSelectedComplianceDate(e.target.value);
                        }
                      }}
                      aria-label="በየቀኑ ቀን ይምረጡ"
                      className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer tabular-nums"
                    />
                  </div>
                </div>

                {complianceAreaOptions.areas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <select
                      value={complianceAreaFilter.area}
                      onChange={(e) =>
                        setComplianceAreaFilter({
                          area: e.target.value,
                          wereda: '',
                          kebele: '',
                        })
                      }
                      aria-label="ክልል / ከተማ / ዞን ማጣሪያ"
                      className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      <option value="">
                        {profile?.role === 'regional_police'
                          ? 'ሁሉም ክልል / All Region'
                          : 'ሁሉም አድራሻ / All Area'}
                      </option>
                      {complianceAreaOptions.areas.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {complianceAreaOptions.weredas.length > 0 && (
                      <select
                        value={complianceAreaFilter.wereda}
                        onChange={(e) =>
                          setComplianceAreaFilter((prev) => ({
                            ...prev,
                            wereda: e.target.value,
                            kebele: '',
                          }))
                        }
                        aria-label="ወረዳ ማጣሪያ"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                      >
                        <option value="">ሁሉም ወረዳ / All Weredas</option>
                        {complianceAreaOptions.weredas.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}

                    {complianceAreaOptions.kebeles.length > 0 && (
                      <select
                        value={complianceAreaFilter.kebele}
                        onChange={(e) =>
                          setComplianceAreaFilter((prev) => ({
                            ...prev,
                            kebele: e.target.value,
                          }))
                        }
                        aria-label="ቀበሌ ማጣሪያ"
                        className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                      >
                        <option value="">ሁሉም ቀበሌ / All Kebeles</option>
                        {complianceAreaOptions.kebeles.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    )}

                    {(complianceAreaFilter.area ||
                      complianceAreaFilter.wereda ||
                      complianceAreaFilter.kebele) && (
                      <button
                        type="button"
                        onClick={() =>
                          setComplianceAreaFilter({ area: '', wereda: '', kebele: '' })
                        }
                        className="px-2 py-1.5 rounded-xl text-[11px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition cursor-pointer"
                      >
                        አጽዳ / Reset
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {(() => {
              const activeList =
                overviewComplianceTab === 'not_reported'
                  ? hotelCompliance.notReportedOnSelectedDate
                  : hotelCompliance.reportingOnSelectedDate;
              const selectedDayDisplay =
                hotelCompliance.selectedDateKey === hotelCompliance.todayKey
                  ? 'ዛሬ'
                  : hotelCompliance.selectedDateKey === hotelCompliance.yesterdayKey
                    ? 'ትናንትና'
                    : hotelCompliance.selectedDateKey;

              if (hotelCompliance.areaFilteredEntries.length === 0) {
                return (
                  <div className="p-8 text-center text-xs text-slate-400 font-medium">
                    በዚህ አድራሻ ውስጥ የተመዘገበ አልጋ ቤት የለም / No registered hotels in your selected area.
                  </div>
                );
              }

              if (activeList.length === 0) {
                return (
                  <div className="p-6 text-center text-xs font-semibold text-emerald-700 bg-emerald-50/40">
                    {overviewComplianceTab === 'not_reported'
                      ? `${selectedDayDisplay} (${hotelCompliance.selectedDateKey}) ሁሉም የተመዘገቡ አልጋ ቤቶች ሪፖርት ልከዋል! / All registered hotels reported.`
                      : `${selectedDayDisplay} (${hotelCompliance.selectedDateKey}) ሪፖርት የላከ አልጋ ቤት የለም / No hotel submitted a report on this day.`}
                  </div>
                );
              }

              return (
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto custom-scrollbar">
                  {activeList.map((entry) => {
                    const openFolder = () => {
                      setSelectedHotelFolder(entry.hotel);
                      setSelectedFolderDayFilter(
                        entry.hasReportedOnSelectedDate ? hotelCompliance.selectedDateKey : 'all'
                      );
                      setFolderDailyStatusFilter(
                        entry.hasReportedOnSelectedDate ? 'all' : 'missed'
                      );
                      setShowAllFolderDays(false);
                      setActiveTab('hotels');
                    };
                    const phoneCopyKey = `ov-${entry.uid}`;
                    const isPhoneCopied = copiedField === `phone-${phoneCopyKey}`;
                    return (
                      <div
                        key={entry.uid}
                        role="button"
                        tabIndex={0}
                        onClick={openFolder}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openFolder();
                          }
                        }}
                        className={cn(
                          'text-left p-3.5 rounded-2xl border transition flex items-start justify-between gap-2.5 cursor-pointer group outline-none focus:ring-2 focus:ring-amber-500/40',
                          entry.hasReportedOnSelectedDate
                            ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50/80'
                            : 'bg-rose-50/60 border-rose-200 hover:border-rose-400 hover:bg-rose-50'
                        )}
                      >
                        <div className="min-w-0 flex items-start gap-2.5">
                          <div
                            className={cn(
                              'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                              entry.hasReportedOnSelectedDate
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            )}
                          >
                            <FolderClosed className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 truncate group-hover:text-amber-800">
                              {entry.hotel.hotelName || entry.hotel.fullName}
                            </p>
                            <p className="text-[11px] text-slate-600 truncate">
                              {formatAddressSummary(entry.hotel.hotelAddress)}
                            </p>
                            <div
                              className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="text-slate-600 truncate max-w-[120px]">
                                ኃላፊ: {entry.hotel.fullName || '—'}
                              </span>
                              {entry.hotel.phoneNumber ? (
                                <span className="inline-flex items-center gap-1">
                                  <a
                                    href={`tel:${sanitizePhoneHref(entry.hotel.phoneNumber)}`}
                                    className="inline-flex items-center gap-0.5 font-bold text-amber-800 hover:underline tabular-nums"
                                    title="ይደውሉ / Call Hotel"
                                  >
                                    <Phone className="w-3 h-3 shrink-0" />
                                    {entry.hotel.phoneNumber}
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyPhoneNumber(entry.hotel.phoneNumber, phoneCopyKey)}
                                    className="p-0.5 rounded text-slate-400 hover:text-amber-700 hover:bg-amber-100/70 transition cursor-pointer"
                                    title="ስልክ ኮፒ / Copy Phone"
                                  >
                                    {isPhoneCopied ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                </span>
                              ) : (
                                <span className="text-slate-400">ስልክ የለም</span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 tabular-nums mt-0.5">
                              <span className="text-emerald-700 font-bold">የላኩበት: {entry.reportedDaysCount} ቀን</span>
                              {' · '}
                              <span className={cn('font-bold', entry.missedDaysCount > 0 ? 'text-rose-700' : 'text-slate-500')}>
                                ያልላኩበት: {entry.missedDaysCount} ቀን
                              </span>
                              {' · '}ጠቅላላ {entry.totalCount}
                            </p>
                            {entry.missedDaysCount > 0 && (
                              <p className="text-[10px] text-rose-700 font-semibold truncate mt-0.5 tabular-nums">
                                ያልላኩባቸው ቀናት: {entry.missedDays.slice(0, 2).map((d) => d.dateKey).join(', ')}
                                {entry.missedDaysCount > 2 ? ` (+${entry.missedDaysCount - 2})` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                        <span
                          className={cn(
                            'px-2 py-1 rounded-lg text-[10px] font-extrabold whitespace-nowrap shrink-0 tabular-nums',
                            entry.hasReportedOnSelectedDate
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white'
                          )}
                        >
                          {entry.hasReportedOnSelectedDate
                            ? `የላከ (${entry.selectedDateCount})`
                            : 'ያልላከ'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* Daily Collected Reports Section on Dashboard (Every Single Day: ጠዋት 12:00 – ንጋት 12:00 Ethiopian Clock) */}
        {(() => {
          const openDayInspection = (
            dateKey: string,
            tab: 'all_guests' | 'wanted' | 'reported_hotels' | 'missed_hotels' = 'all_guests',
            toggleIfSame = false
          ) => {
            const isSame = activeDayKey === dateKey;
            if (toggleIfSame && isSame) {
              setSelectedDashboardDay('all');
              setDailySelectedHotelUid('all');
              setDailyBreakdownSearch('');
              setShowAllLiveRows(false);
              return;
            }
            setSelectedComplianceDate(dateKey);
            setSelectedDashboardDay(dateKey);
            setDailyBreakdownTab(tab);
            setDailySelectedHotelUid('all');
            setDailyBreakdownSearch('');
            setShowAllLiveRows(false);
            setTimeout(() => {
              dailyBreakdownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 80);
          };

          const selectedDayObj =
            activeDayKey !== 'all'
              ? dailyCollectedList.find((d) => d.dateKey === activeDayKey) || null
              : null;

          const dayAllReports =
            activeDayKey !== 'all'
              ? reports.filter((r) => {
                  if (!r.createdAt || getEthiopiaDayKey(r.createdAt) !== activeDayKey) return false;
                  if (
                    hasComplianceAreaScope &&
                    profile?.role !== 'receptionist' &&
                    r.receptionistUid &&
                    !hotelCompliance.areaFilteredHotelUidSet.has(r.receptionistUid)
                  ) {
                    return false;
                  }
                  return true;
                })
              : [];

          const dayWantedReports = dayAllReports.filter((r) => Boolean(r.isWantedMatch));
          const daySearchLower = dailyBreakdownSearch.toLowerCase().trim();
          const daySelectedHotelEntry =
            dailySelectedHotelUid !== 'all'
              ? hotelCompliance.byUid.get(dailySelectedHotelUid)?.hotel ||
                selectedDayObj?.reportedHotelsList.find((h) => (h.uid || h.id) === dailySelectedHotelUid) ||
                null
              : null;

          const filteredDayReports = (dailyBreakdownTab === 'wanted' ? dayWantedReports : dayAllReports).filter(
            (r) => {
              if (dailySelectedHotelUid !== 'all' && r.receptionistUid !== dailySelectedHotelUid) {
                return false;
              }
              if (daySearchLower) {
                const hay = [
                  r.guestName,
                  r.phoneNumber,
                  r.idNumber,
                  r.hotelName,
                  r.roomNumber,
                  r.origin,
                  formatAddressSummary(r.hotelAddress),
                ]
                  .filter(Boolean)
                  .join(' ')
                  .toLowerCase();
                if (!hay.includes(daySearchLower)) return false;
              }
              return true;
            }
          );

          const filteredDayReportedHotels = (selectedDayObj?.reportedHotelsList || []).filter((h) => {
            if (!daySearchLower) return true;
            const hay = [h.hotelName, h.fullName, h.phoneNumber, formatAddressSummary(h.hotelAddress)]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return hay.includes(daySearchLower);
          });

          const filteredDayMissedHotels = (selectedDayObj?.missedHotelsList || []).filter((h) => {
            if (!daySearchLower) return true;
            const hay = [h.hotelName, h.fullName, h.phoneNumber, formatAddressSummary(h.hotelAddress)]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return hay.includes(daySearchLower);
          });

          const dayGrandTotal = selectedDayObj
            ? Math.max(selectedDayObj.total, dayAllReports.length)
            : dayAllReports.length;

          return (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/60">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Calendar className="w-5 h-5 text-amber-600 shrink-0" />
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      በየቀኑ የተላኩና ያልተላኩ ሪፖርቶች / Daily Reported & Missed Dates
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-extrabold">
                      <Clock className="w-3 h-3 shrink-0" />
                      {ETHIOPIA_OPERATIONAL_DAY_WINDOW_LABEL}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    እያንዳንዱ ቀን ከጠዋት 12:00 እስከ ንጋት 12:00 (በኢትዮጵያ አቆጣጠር) ተደምሮ ይቀመጣል — ቀኑን፣ ተፈላጊውን ወይም አልጋ ቤቱን ክሊክ አድርገው እዛው ውስጥ ይመልከቱ
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => openDayInspection(hotelCompliance.todayKey, 'all_guests', false)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer',
                      activeDayKey === hotelCompliance.todayKey
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                    )}
                  >
                    ዛሬ / Today
                  </button>
                  <button
                    type="button"
                    onClick={() => openDayInspection(hotelCompliance.yesterdayKey, 'all_guests', false)}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer',
                      activeDayKey === hotelCompliance.yesterdayKey
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50'
                    )}
                  >
                    ትናንትና / Yesterday
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDashboardDailyStatusFilter('all');
                      setShowAllDashboardDays(false);
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer tabular-nums',
                      dashboardDailyStatusFilter === 'all'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    )}
                  >
                    ሁሉም ቀናት ({dailyCollectedList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDashboardDailyStatusFilter('reported');
                      setShowAllDashboardDays(false);
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer tabular-nums',
                      dashboardDailyStatusFilter === 'reported'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    )}
                  >
                    የላኩበት ቀን ({reportedCalendarDaysCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDashboardDailyStatusFilter('missed');
                      setShowAllDashboardDays(false);
                    }}
                    className={cn(
                      'px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer tabular-nums',
                      dashboardDailyStatusFilter === 'missed'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                    )}
                  >
                    ያልላኩበት ቀን ({missedCalendarDaysCount})
                  </button>
                  {profile?.role === 'regional_police' && (
                    <button
                      type="button"
                      disabled={dailyCountsBackfillProgress.running}
                      onClick={() => void saveAllDailyCountsExact({ forceAll: true })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 border border-slate-700 rounded-xl text-xs font-extrabold transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      title="የእያንዳንዱን ቀን ትክክለኛ የሪፖርት ድምር አስልቶ ያስቀምጣል (getCountFromServer — በጣም አነስተኛ ሪድ)"
                    >
                      <RefreshCw className={cn('w-3.5 h-3.5', dailyCountsBackfillProgress.running && 'animate-spin')} />
                      {dailyCountsBackfillProgress.running
                        ? `በመደመር ላይ (${dailyCountsBackfillProgress.done}/${dailyCountsBackfillProgress.total})`
                        : 'የሁሉንም ቀናት ድምር አስቀምጥ'}
                    </button>
                  )}
                  {selectedDashboardDay !== 'all' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDashboardDay('all');
                        setDailySelectedHotelUid('all');
                        setDailyBreakdownSearch('');
                        setShowAllLiveRows(false);
                      }}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      All Live / ሁሉንም ሪፖርት
                    </button>
                  )}
                </div>
              </div>
              {dailyCountsBackfillProgress.error && (
                <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-rose-800 text-xs font-semibold">
                  {dailyCountsBackfillProgress.error}
                </div>
              )}

              {filteredDailyCollectedList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 font-semibold">
                  {dashboardDailyStatusFilter === 'missed'
                    ? 'በተመዘገቡት ቀናት ሁሉ ሪፖርት ተልኳል / No missed reporting dates found!'
                    : 'በዚህ ምርጫ ውስጥ የተገኘ ቀን የለም / No matching dates found.'}
                </div>
              ) : (
                <>
                  {/* Mobile Daily Collection Cards (< md) */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {visibleDailyList.map((day) => {
                      const isSelected = activeDayKey === day.dateKey;
                      const isZero = day.total === 0;
                      return (
                        <div
                          key={day.dateKey}
                          role="button"
                          tabIndex={0}
                          onClick={() => openDayInspection(day.dateKey, 'all_guests', true)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openDayInspection(day.dateKey, 'all_guests', true);
                            }
                          }}
                          className={cn(
                            'w-full p-4 text-left flex items-start justify-between gap-3 transition cursor-pointer',
                            isSelected
                              ? 'bg-amber-50/90 border-l-4 border-l-amber-600'
                              : isZero
                                ? 'bg-rose-50/40 hover:bg-rose-50/75 border-l-4 border-l-rose-500'
                                : 'hover:bg-slate-50'
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-extrabold text-sm text-slate-900 tabular-nums">
                                {day.dateKey} · {day.displayDate}
                              </span>
                              <span className={cn(
                                'text-[10px] font-bold px-2 py-0.5 rounded-md',
                                day.dateKey === todayKey ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                              )}>
                                {day.relativeLabel}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-semibold mt-0.5">
                              ጠዋት 12:00 – ንጋት 12:00
                            </p>
                            <p className="text-xs font-semibold mt-1 tabular-nums">
                              {isZero ? (
                                <span className="text-rose-700">✗ ሪፖርት ያልተላከበት ቀን (ጠቅላላ: 0)</span>
                              ) : (
                                <span className="text-slate-700">
                                  ✓ ጠቅላላ ድምር: <strong>{day.total}</strong> · {day.hotelsCount} ሆቴሎች · {day.latestTime}
                                </span>
                              )}
                            </p>
                            {profile?.role !== 'receptionist' && day.missedHotelsCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDayInspection(day.dateKey, 'missed_hotels', false);
                                }}
                                className="mt-1 text-left text-[11px] text-rose-700 font-semibold underline decoration-rose-300 line-clamp-2 cursor-pointer"
                              >
                                ያልላኩ ({day.missedHotelsCount}): {day.missedHotelNames.slice(0, 3).join('፣ ')}
                                {day.missedHotelsCount > 3 ? ` እና ${day.missedHotelsCount - 3} ሌሎች` : ''}
                              </button>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span
                              className={cn(
                                'px-2.5 py-1 text-xs font-black rounded-xl tabular-nums',
                                isZero
                                  ? 'bg-rose-600 text-white'
                                  : day.dayStatus === 'partial'
                                    ? 'bg-amber-600 text-white'
                                    : 'bg-emerald-600 text-white'
                              )}
                            >
                              {isZero ? '0 ሪፖርት' : `ድምር: ${day.total}`}
                            </span>
                            {profile?.role !== 'receptionist' && day.wantedCount > 0 && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDayInspection(day.dateKey, 'wanted', false);
                                }}
                                className="px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black rounded-md tabular-nums cursor-pointer"
                              >
                                ተፈላጊ ({day.wantedCount})
                              </button>
                            )}
                            <span className="text-[10px] font-bold text-amber-800">
                              {isSelected ? '▲ ክፍት ነው' : '▼ ክሊክ ያድርጉ'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Daily Collection Table (>= md) */}
                  <div className="hidden md:block overflow-x-auto scrollbar-hide">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-900 text-slate-200 text-xs font-extrabold uppercase tracking-wider">
                          <th className="px-6 py-3.5">ቀን (ጠዋት 12:00 – ንጋት 12:00)</th>
                          <th className="px-6 py-3.5">የቀኑ ሁኔታ / Status</th>
                          <th className="px-6 py-3.5">የቀኑ ጠቅላላ ድምር / Total</th>
                          <th className="px-6 py-3.5">
                            {profile?.role !== 'receptionist' ? 'የላኩና ያልላኩ አልጋ ቤቶች / Hotels' : 'Notes / መግለጫ'}
                          </th>
                          <th className="px-6 py-3.5 text-right">Action / ተግባር</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {visibleDailyList.map((day) => {
                          const isSelected = activeDayKey === day.dateKey;
                          const isZero = day.total === 0;
                          return (
                            <tr
                              key={day.dateKey}
                              onClick={() => openDayInspection(day.dateKey, 'all_guests', true)}
                              className={cn(
                                'cursor-pointer transition duration-150',
                                isSelected
                                  ? 'bg-amber-50 hover:bg-amber-100/70'
                                  : isZero
                                    ? 'bg-rose-50/40 hover:bg-rose-50/80'
                                    : 'hover:bg-slate-50'
                              )}
                            >
                              <td className="px-6 py-3.5">
                                <div className="flex items-center gap-2.5">
                                  <span className={cn(
                                    'w-2.5 h-2.5 rounded-full shrink-0',
                                    isSelected
                                      ? 'bg-amber-600'
                                      : isZero
                                        ? 'bg-rose-600'
                                        : day.dateKey === todayKey
                                          ? 'bg-emerald-500'
                                          : 'bg-emerald-400'
                                  )} />
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-extrabold text-slate-900 tabular-nums">{day.dateKey}</span>
                                      <span className="text-xs text-slate-500 tabular-nums">({day.displayDate})</span>
                                      <span className={cn(
                                        'text-[11px] font-bold px-2 py-0.5 rounded-md',
                                        day.dateKey === todayKey ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                                      )}>
                                        {day.relativeLabel}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                                      ጠዋት 12:00 – ንጋት 12:00 (በኢትዮጵያ አቆጣጠር)
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-3.5">
                                {isZero ? (
                                  <span className="inline-flex items-center px-2.5 py-1 bg-rose-600 text-white text-xs font-extrabold rounded-lg">
                                    ✗ ሪፖርት ያልላኩበት ቀን
                                  </span>
                                ) : day.dayStatus === 'partial' ? (
                                  <span className="inline-flex items-center px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold rounded-lg">
                                    ✓ የላኩበት · ከፊል ያልተላከ ({day.missedHotelsCount} ቀርተዋል)
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2.5 py-1 bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold rounded-lg">
                                    ✓ ሪፖርት የላኩበት ቀን
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-3.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={cn(
                                      'inline-flex items-center px-3 py-1 text-xs font-black rounded-lg tabular-nums',
                                      isZero ? 'bg-rose-100 text-rose-800' : 'bg-slate-900 text-white'
                                    )}
                                  >
                                    {isZero ? '0 ሪፖርት' : `ጠቅላላ: ${day.total} ሪፖርት`}
                                  </span>
                                  {profile?.role !== 'receptionist' && day.wantedCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        openDayInspection(day.dateKey, 'wanted', false);
                                      }}
                                      className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded-lg tabular-nums cursor-pointer transition"
                                      title="በዚህ ቀን የተገኙ ተፈላጊ ሰዎችን ክሊክ አድርገው ይመልከቱ"
                                    >
                                      ተፈላጊ ({day.wantedCount})
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-3.5 text-xs">
                                {profile?.role !== 'receptionist' ? (
                                  <div className="flex flex-col gap-1 max-w-[290px]">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openDayInspection(day.dateKey, 'reported_hotels', false);
                                        }}
                                        className="px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] tabular-nums cursor-pointer"
                                      >
                                        የላኩ: {day.hotelsCount}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openDayInspection(day.dateKey, 'missed_hotels', false);
                                        }}
                                        className={cn(
                                          'px-2 py-0.5 rounded-md border font-bold text-[11px] tabular-nums cursor-pointer',
                                          day.missedHotelsCount > 0
                                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200'
                                            : 'bg-slate-50 text-slate-500 border-slate-200'
                                        )}
                                      >
                                        ያልላኩ: {day.missedHotelsCount}
                                      </button>
                                    </div>
                                    {day.missedHotelsCount > 0 ? (
                                      <span className="text-rose-700 font-medium truncate">
                                        {day.missedHotelNames.slice(0, 3).join('፣ ')}
                                        {day.missedHotelsCount > 3 ? ` (+${day.missedHotelsCount - 3})` : ''}
                                      </span>
                                    ) : (
                                      <span className="text-emerald-700 font-bold">ሁሉም ሆቴሎች ልከዋል</span>
                                    )}
                                  </div>
                                ) : (
                                  <span className={cn('font-semibold', isZero ? 'text-rose-700' : 'text-emerald-700')}>
                                    {isZero ? 'በዚህ ቀን ምንም ሪፖርት አልተላከም' : `የመጨረሻ ሪፖርት: ${day.latestTime}`}
                                  </span>
                                )}
                              </td>
                              <td className="px-6 py-3.5 text-right">
                                <span className={cn(
                                  'inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-bold border transition whitespace-nowrap',
                                  isSelected
                                    ? 'bg-amber-600 text-white border-amber-600'
                                    : 'bg-white text-slate-700 border-slate-200'
                                )}>
                                  <Eye className="w-3.5 h-3.5 mr-1.5" />
                                  {isSelected ? 'ክፍት ነው / Open' : 'ውስጥ ግባ / Inspect'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {filteredDailyCollectedList.length > 10 && (
                    <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllDashboardDays((prev) => !prev)}
                        className="px-4 py-1.5 text-xs font-extrabold text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-xl transition cursor-pointer"
                      >
                        {showAllDashboardDays
                          ? 'Show Recent 10 Days / የቅርብ 10 ቀናት ብቻ አሳይ'
                          : `Show All ${filteredDailyCollectedList.length} Days / ሁሉንም ${filteredDailyCollectedList.length} ቀናት አሳይ`}
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Expanded Selected Day Interactive Breakdown Workspace */}
              {activeDayKey !== 'all' && (
                <div
                  ref={dailyBreakdownRef}
                  className="border-t-2 border-amber-400 bg-gradient-to-b from-amber-50/70 to-white p-4 sm:p-6 space-y-4 scroll-mt-4"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-xl bg-slate-900 text-white text-xs font-black tabular-nums">
                          ቀን {activeDayKey}
                        </span>
                        <h4 className="text-base sm:text-lg font-black text-slate-900">
                          {selectedDayObj?.displayDate || formatEthiopiaDayKeyDate(activeDayKey)} ·{' '}
                          {selectedDayObj?.relativeLabel || getEthiopiaDayKeyWeekday(activeDayKey)}
                        </h4>
                        <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold">
                          ጠዋት 12:00 – ንጋት 12:00 (በኢትዮጵያ አቆጣጠር)
                        </span>
                        {isLoadingComplianceDate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-bold">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            በመጫን ላይ...
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 font-medium mt-1">
                        የቀኑ ሙሉ ሪፖርት ጠቅላላ ድምር፣ ተፈላጊ ሰዎች፣ እና ሪፖርት የላኩና ያልላኩ አልጋ ቤቶች — የሚፈልጉትን ክሊክ አድርገው ይመልከቱ
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDashboardDay('all');
                        setDailySelectedHotelUid('all');
                        setDailyBreakdownSearch('');
                      }}
                      className="inline-flex items-center gap-1.5 self-start lg:self-auto px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      ዝጋ / Close Day
                    </button>
                  </div>

                  {/* Clickable Grand Total & Breakdown Filter Tabs */}
                  <div className={cn(
                    'grid gap-2.5',
                    profile?.role !== 'receptionist' ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-2'
                  )}>
                    <button
                      type="button"
                      onClick={() => {
                        setDailyBreakdownTab('all_guests');
                        setDailySelectedHotelUid('all');
                      }}
                      className={cn(
                        'p-3 rounded-2xl border text-left transition cursor-pointer',
                        dailyBreakdownTab === 'all_guests'
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-white text-slate-900 border-slate-200 hover:border-amber-400'
                      )}
                    >
                      <p className={cn('text-[11px] font-bold', dailyBreakdownTab === 'all_guests' ? 'text-amber-300' : 'text-slate-500')}>
                        የቀኑ ሙሉ ሪፖርት ጠቅላላ ድምር
                      </p>
                      <p className="text-xl font-black tabular-nums mt-0.5">{dayGrandTotal.toLocaleString()} ሪፖርት</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDailyBreakdownTab('wanted');
                        setDailySelectedHotelUid('all');
                      }}
                      className={cn(
                        'p-3 rounded-2xl border text-left transition cursor-pointer',
                        dailyBreakdownTab === 'wanted'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                          : dayWantedReports.length > 0
                            ? 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100'
                            : 'bg-white text-slate-800 border-slate-200 hover:border-rose-300'
                      )}
                    >
                      <p className={cn('text-[11px] font-bold', dailyBreakdownTab === 'wanted' ? 'text-rose-100' : 'text-rose-700')}>
                        የሚፈለግ ሰው / Wanted Alerts
                      </p>
                      <p className="text-xl font-black tabular-nums mt-0.5">
                        {dayWantedReports.length} ተፈላጊ
                      </p>
                    </button>

                    {profile?.role !== 'receptionist' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setDailyBreakdownTab('reported_hotels');
                            setDailySelectedHotelUid('all');
                          }}
                          className={cn(
                            'p-3 rounded-2xl border text-left transition cursor-pointer',
                            dailyBreakdownTab === 'reported_hotels'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-emerald-50/70 text-emerald-950 border-emerald-200 hover:bg-emerald-100/70'
                          )}
                        >
                          <p className={cn('text-[11px] font-bold', dailyBreakdownTab === 'reported_hotels' ? 'text-emerald-100' : 'text-emerald-700')}>
                            ሪፖርት የላኩ አልጋ ቤቶች
                          </p>
                          <p className="text-xl font-black tabular-nums mt-0.5">
                            {selectedDayObj?.reportedHotelsList.length ?? 0} አልጋ ቤቶች
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDailyBreakdownTab('missed_hotels');
                            setDailySelectedHotelUid('all');
                          }}
                          className={cn(
                            'p-3 rounded-2xl border text-left transition cursor-pointer',
                            dailyBreakdownTab === 'missed_hotels'
                              ? 'bg-rose-700 text-white border-rose-700 shadow-sm'
                              : (selectedDayObj?.missedHotelsList.length ?? 0) > 0
                                ? 'bg-rose-50/70 text-rose-950 border-rose-200 hover:bg-rose-100/70'
                                : 'bg-white text-slate-800 border-slate-200'
                          )}
                        >
                          <p className={cn('text-[11px] font-bold', dailyBreakdownTab === 'missed_hotels' ? 'text-rose-100' : 'text-rose-700')}>
                            ሪፖርት ያልላኩ አልጋ ቤቶች
                          </p>
                          <p className="text-xl font-black tabular-nums mt-0.5">
                            {selectedDayObj?.missedHotelsList.length ?? 0} አልጋ ቤቶች
                          </p>
                        </button>
                      </>
                    )}
                  </div>

                  {/* Inside-Day Search + Selected Hotel Filter Banner */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        value={dailyBreakdownSearch}
                        onChange={(e) => setDailyBreakdownSearch(e.target.value)}
                        placeholder="በዚህ ቀን ውስጥ ሰው፣ መታወቂያ፣ ስልክ ወይም አልጋ ቤት ይፈልጉ..."
                        className="w-full pl-9 pr-16 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      {dailyBreakdownSearch && (
                        <button
                          type="button"
                          onClick={() => setDailyBreakdownSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {daySelectedHotelEntry && (
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-xs font-bold text-amber-950 shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span className="truncate max-w-[180px]">
                          {daySelectedHotelEntry.hotelName || daySelectedHotelEntry.fullName}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHotelFolder(daySelectedHotelEntry);
                            setSelectedFolderDayFilter(activeDayKey);
                            setFolderDailyStatusFilter('all');
                            setShowAllFolderDays(false);
                            setActiveTab('hotels');
                          }}
                          className="px-2 py-0.5 rounded-lg bg-slate-900 text-white text-[10px] font-bold cursor-pointer"
                        >
                          ፎልደር ክፈት →
                        </button>
                        <button
                          type="button"
                          onClick={() => setDailySelectedHotelUid('all')}
                          className="p-0.5 rounded hover:bg-amber-200 cursor-pointer"
                          title="ሁሉንም አልጋ ቤቶች አሳይ"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Interactive Tab Body */}
                  {(dailyBreakdownTab === 'all_guests' || dailyBreakdownTab === 'wanted') && (
                    filteredDayReports.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs font-semibold text-slate-500">
                        {dailyBreakdownTab === 'wanted'
                          ? `ቀን ${activeDayKey} (ጠዋት 12:00 – ንጋት 12:00) ላይ የተመዘገበ ተፈላጊ ሰው የለም።`
                          : `ቀን ${activeDayKey} (ጠዋት 12:00 – ንጋት 12:00) ላይ በዚህ ማጣሪያ የተገኘ እንግዳ የለም።`}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto custom-scrollbar pr-0.5">
                        {filteredDayReports.map((report) => {
                          const stay = getGuestStayInfo(report);
                          const isWanted = Boolean(report.isWantedMatch && profile?.role !== 'receptionist');
                          const hotelEntry = report.receptionistUid
                            ? hotelCompliance.byUid.get(report.receptionistUid)?.hotel
                            : null;
                          return (
                            <div
                              key={report.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                setStayActionFeedback(null);
                                setSelectedReport(report);
                                if (profile?.role !== 'receptionist') markAsRead(report.id);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setStayActionFeedback(null);
                                  setSelectedReport(report);
                                  if (profile?.role !== 'receptionist') markAsRead(report.id);
                                }
                              }}
                              className={cn(
                                'p-3.5 rounded-2xl border transition flex flex-col justify-between gap-2 cursor-pointer text-left',
                                isWanted
                                  ? 'bg-rose-50/80 border-rose-300 hover:border-rose-500'
                                  : 'bg-white border-slate-200 hover:border-amber-400 hover:bg-amber-50/30'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className={cn('w-2 h-2 rounded-full shrink-0', isWanted ? 'bg-rose-600 animate-pulse' : 'bg-emerald-500')} />
                                    <p className="text-xs font-black text-slate-900 truncate">{report.guestName}</p>
                                  </div>
                                  <p className="text-[11px] text-slate-600 font-semibold tabular-nums mt-0.5 truncate">
                                    {report.phoneNumber || 'No phone'}
                                    {report.idNumber ? ` · ID: ${report.idNumber}` : ''}
                                    {report.roomNumber ? ` · ክፍል ${report.roomNumber}` : ''}
                                  </p>
                                </div>
                                <span
                                  className={cn(
                                    'px-2 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0',
                                    isWanted
                                      ? 'bg-rose-600 text-white border-rose-600'
                                      : stay.badgeTone
                                  )}
                                >
                                  {isWanted ? 'Wanted / ተፈላጊ' : stay.presenceLabel}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px]">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (hotelEntry) {
                                      setSelectedHotelFolder(hotelEntry);
                                      setSelectedFolderDayFilter(activeDayKey);
                                      setFolderDailyStatusFilter('all');
                                      setShowAllFolderDays(false);
                                      setActiveTab('hotels');
                                    } else if (report.receptionistUid) {
                                      setDailySelectedHotelUid(report.receptionistUid);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 font-bold text-amber-800 hover:underline truncate cursor-pointer"
                                  title="የአልጋ ቤቱን ፎልደር ክፈት"
                                >
                                  <Building2 className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{report.hotelName}</span>
                                </button>
                                <span className="text-slate-500 font-semibold tabular-nums shrink-0">
                                  {formatEthiopiaTime(report.createdAt)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}

                  {dailyBreakdownTab === 'reported_hotels' && profile?.role !== 'receptionist' && (
                    filteredDayReportedHotels.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-white border border-slate-200 text-center text-xs font-semibold text-slate-500">
                        በዚህ ቀን ሪፖርት የላከ አልጋ ቤት የለም / No reported hotels found for this day.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto custom-scrollbar pr-0.5">
                        {filteredDayReportedHotels.map((hotel) => {
                          const uid = hotel.uid || hotel.id;
                          const hotelDayReports = dayAllReports.filter((r) => r.receptionistUid === uid);
                          const hotelDayWanted = hotelDayReports.filter((r) => r.isWantedMatch).length;
                          const comp = hotelCompliance.byUid.get(uid);
                          const dayLog = comp?.dailyLog.find((d) => d.dateKey === activeDayKey);
                          const count = Math.max(hotelDayReports.length, dayLog?.count || 0);
                          const lastTime =
                            hotelDayReports[0]?.createdAt
                              ? formatEthiopiaTime(hotelDayReports[0].createdAt)
                              : dayLog?.lastSubmittedTime || '—';
                          return (
                            <div
                              key={uid}
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                setDailySelectedHotelUid(uid);
                                setDailyBreakdownTab('all_guests');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setDailySelectedHotelUid(uid);
                                  setDailyBreakdownTab('all_guests');
                                }
                              }}
                              className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 hover:border-emerald-400 hover:bg-emerald-50 transition flex flex-col justify-between gap-2 cursor-pointer text-left"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-slate-900 truncate">
                                    {hotel.hotelName || hotel.fullName}
                                  </p>
                                  <p className="text-[11px] text-slate-600 truncate">
                                    {formatAddressSummary(hotel.hotelAddress)}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-1 text-[11px]" onClick={(e) => e.stopPropagation()}>
                                    <span className="text-slate-600 truncate">{hotel.fullName || '—'}</span>
                                    {hotel.phoneNumber && (
                                      <a
                                        href={`tel:${sanitizePhoneHref(hotel.phoneNumber)}`}
                                        className="inline-flex items-center gap-0.5 font-bold text-amber-800 hover:underline tabular-nums"
                                      >
                                        <Phone className="w-3 h-3 shrink-0" />
                                        {hotel.phoneNumber}
                                      </a>
                                    )}
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[10px] font-black tabular-nums">
                                    {count} ሪፖርት
                                  </span>
                                  {hotelDayWanted > 0 && (
                                    <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-black tabular-nums">
                                      {hotelDayWanted} ተፈላጊ
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-emerald-200/70 text-[11px]">
                                <span className="text-emerald-800 font-semibold tabular-nums">
                                  መጨረሻ: {lastTime}
                                </span>
                                <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDailySelectedHotelUid(uid);
                                      setDailyBreakdownTab('all_guests');
                                    }}
                                    className="px-2 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-900 font-bold text-[10px] cursor-pointer"
                                  >
                                    እንግዶችን እይ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedHotelFolder(hotel);
                                      setSelectedFolderDayFilter(activeDayKey);
                                      setFolderDailyStatusFilter('all');
                                      setShowAllFolderDays(false);
                                      setActiveTab('hotels');
                                    }}
                                    className="px-2 py-1 rounded-lg bg-slate-900 text-white font-bold text-[10px] cursor-pointer"
                                  >
                                    ፎልደር
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}

                  {dailyBreakdownTab === 'missed_hotels' && profile?.role !== 'receptionist' && (
                    filteredDayMissedHotels.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-center text-xs font-bold text-emerald-800">
                        ቀን {activeDayKey} (ጠዋት 12:00 – ንጋት 12:00) ላይ ሁሉም የተመዘገቡ አልጋ ቤቶች ሪፖርት ልከዋል!
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto custom-scrollbar pr-0.5">
                        {filteredDayMissedHotels.map((hotel) => {
                          const uid = hotel.uid || hotel.id;
                          const comp = hotelCompliance.byUid.get(uid);
                          const copyKey = `daymiss-${uid}`;
                          const isCopied = copiedField === `phone-${copyKey}`;
                          return (
                            <div
                              key={uid}
                              role="button"
                              tabIndex={0}
                              onClick={() => {
                                setSelectedHotelFolder(hotel);
                                setSelectedFolderDayFilter('all');
                                setFolderDailyStatusFilter('missed');
                                setShowAllFolderDays(false);
                                setActiveTab('hotels');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedHotelFolder(hotel);
                                  setSelectedFolderDayFilter('all');
                                  setFolderDailyStatusFilter('missed');
                                  setShowAllFolderDays(false);
                                  setActiveTab('hotels');
                                }
                              }}
                              className="p-3.5 rounded-2xl bg-rose-50/65 border border-rose-200 hover:border-rose-400 hover:bg-rose-50 transition flex flex-col justify-between gap-2 cursor-pointer text-left"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-slate-900 truncate">
                                    {hotel.hotelName || hotel.fullName}
                                  </p>
                                  <p className="text-[11px] text-slate-600 truncate">
                                    {formatAddressSummary(hotel.hotelAddress)}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px]" onClick={(e) => e.stopPropagation()}>
                                    <span className="text-slate-700 truncate">ኃላፊ: {hotel.fullName || '—'}</span>
                                    {hotel.phoneNumber && (
                                      <span className="inline-flex items-center gap-1">
                                        <a
                                          href={`tel:${sanitizePhoneHref(hotel.phoneNumber)}`}
                                          className="inline-flex items-center gap-0.5 font-bold text-amber-800 hover:underline tabular-nums"
                                        >
                                          <Phone className="w-3 h-3 shrink-0" />
                                          {hotel.phoneNumber}
                                        </a>
                                        <button
                                          type="button"
                                          onClick={() => handleCopyPhoneNumber(hotel.phoneNumber, copyKey)}
                                          className="p-0.5 rounded text-slate-400 hover:text-amber-700 cursor-pointer"
                                          title="ስልክ ኮፒ"
                                        >
                                          {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                        </button>
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-black shrink-0">
                                  ያልላከ
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-rose-200/70 text-[11px]">
                                <span className="text-rose-800 font-semibold tabular-nums">
                                  ጠቅላላ ያልላኩበት: {comp?.missedDaysCount ?? 1} ቀን
                                </span>
                                <span className="font-bold text-slate-800">ፎልደር ክፈት →</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {sparkQuotaNotice && (
          <div className="p-3 px-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-900">
            <span className="font-semibold">{sparkQuotaNotice}</span>
            <button
              type="button"
              onClick={() => setSparkQuotaNotice(null)}
              className="text-amber-700 hover:text-amber-950 p-1 rounded-lg cursor-pointer shrink-0"
              aria-label="Close notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Clickable Live Reports Table on Dashboard */}
        <div ref={liveReportsTopRef} className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-6 border-b border-slate-100 space-y-3 bg-slate-50/40">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[11px] font-black rounded-md uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                    Live
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    ላይቭ ሪፖርቶች ሰንጠረዥ / Live Reports Table
                  </h3>
                  <span className="px-2.5 py-0.5 bg-slate-900 text-white text-xs font-black rounded-md tabular-nums">
                    {liveTableReports.length.toLocaleString()}
                  </span>
                  {(isLoadingAllReports || isSyncingScopedReports || isTargetedSearching) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {overviewSearchTrimmed ? 'በመፈለግ ላይ...' : 'ሪፖርቶችን በመጫን ላይ...'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {overviewSearchTrimmed
                    ? `የፍለጋ ውጤት (${liveTableReports.length}) · ለማየት የፈለጉትን ክሊክ ያድርጉ`
                    : activeDayKey === 'all'
                      ? 'ሁሉንም በቀጥታ የሚገቡ ሪፖርቶች ከታች ባለው ሰንጠረዥ ክሊክ በማድረግ ዝርዝሩን ይመልከቱ (Click any row to inspect)'
                      : `የተመረጠው ቀን (${activeDayKey}) የተሰበሰቡ ሪፖርቶች · Click any row to inspect details`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {profile?.role === 'regional_police' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setReportSearchQuery('');
                        setReportFeedMode('latest');
                        setSelectedDashboardDay('all');
                        setShowAllLiveRows(false);
                        setLiveOverviewPage(1);
                      }}
                      className={cn(
                        "px-3 py-2 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer",
                        reportFeedMode === 'latest' && selectedDashboardDay === 'all' && !overviewSearchTrimmed
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      የቅርብ ጊዜ / Recent
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportSearchQuery('');
                        setReportFeedMode('today');
                        setSelectedDashboardDay('today');
                        setShowAllLiveRows(false);
                        setLiveOverviewPage(1);
                      }}
                      className={cn(
                        "px-3 py-2 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer",
                        (reportFeedMode === 'today' || selectedDashboardDay === 'today' || selectedDashboardDay === todayKey) && !overviewSearchTrimmed
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-amber-50"
                      )}
                    >
                      የዛሬ / Today (
                      {dailyStatsDoc.loaded
                        ? Math.max(Number(dailyStatsDoc.dailyCounts?.[todayKey] || 0), todayEntries).toLocaleString()
                        : todayEntries.toLocaleString()}
                      )
                    </button>
                    <button
                      type="button"
                      disabled={isLoadingAllReports}
                      onClick={() => {
                        setReportSearchQuery('');
                        setReportFeedMode('all');
                        setSelectedDashboardDay('all');
                        setShowAllLiveRows(true);
                        setLiveOverviewPage(1);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60",
                        reportFeedMode === 'all' && selectedDashboardDay === 'all'
                          ? "bg-blue-700 text-white border-blue-700 shadow-xs"
                          : "bg-white text-blue-700 border-blue-200 hover:bg-blue-50"
                      )}
                    >
                      {isLoadingAllReports && reportFeedMode === 'all' && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      ሁሉም ሪፖርቶች / All Reports ({displayTotalReportsCount.toLocaleString()})
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDashboardDay('all');
                        setShowAllLiveRows(true);
                        setLiveOverviewPage(1);
                      }}
                      className={cn(
                        "px-3 py-2 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer",
                        selectedDashboardDay === 'all'
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      ሁሉም ሪፖርቶች / All Reports ({displayTotalReportsCount.toLocaleString()})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDashboardDay('today');
                        setShowAllLiveRows(true);
                        setLiveOverviewPage(1);
                      }}
                      className={cn(
                        "px-3 py-2 rounded-xl text-xs font-bold border transition whitespace-nowrap shrink-0 cursor-pointer",
                        selectedDashboardDay === 'today' || selectedDashboardDay === todayKey
                          ? "bg-amber-600 text-white border-amber-600"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-amber-50"
                      )}
                    >
                      ዛሬ / Today ({todayEntries})
                    </button>
                    <button
                      type="button"
                      disabled={isSyncingScopedReports}
                      onClick={() => {
                        void flushPendingOutbox({ ignorePause: true });
                        scopedRefreshRef.current('manual');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-amber-50 text-slate-800 border border-slate-200 hover:border-amber-300 transition whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      title="አዳዲስና የቆዩ ሪፖርቶችን አምጣ / Refresh reports"
                    >
                      <RefreshCw className={cn('w-3.5 h-3.5 text-amber-600', isSyncingScopedReports && 'animate-spin')} />
                      <span>{isSyncingScopedReports ? 'በመጫን ላይ...' : 'አድስ / Sync'}</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => selectTab('reports')}
                  className="px-3 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search & Filter / ሙሉ ዝርዝር
                </button>
                {profile?.role === 'receptionist' && (
                  <button 
                    onClick={() => setShowReportModal(true)}
                    className="flex items-center justify-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition font-bold text-xs shadow-md shadow-amber-500/20 active:scale-[0.98] whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-4 h-4 mr-1.5" />
                    New Report / አዲስ ሪፖርት
                  </button>
                )}
              </div>
            </div>

            {/* Individual Guest / Hotel / ID Search Bar directly on Dashboard */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={reportSearchQuery}
                onChange={(e) => {
                  setReportSearchQuery(e.target.value);
                  setLiveOverviewPage(1);
                }}
                placeholder="በተናጠል ይፈልጉ: የእንግዳ ስም፣ መታወቂያ ቁጥር፣ ስልክ ወይም ሆቴል (Search individual guest, ID, phone, hotel)..."
                className="w-full pl-10 pr-24 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500 transition shadow-2xs"
              />
              {reportSearchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setReportSearchQuery('');
                    setLiveOverviewPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {liveTableReports.length === 0 ? (
            <div className="p-8 sm:p-12 text-center space-y-3">
              <p className="text-sm font-bold text-slate-500">
                {overviewSearchTrimmed
                  ? (isLoadingAllReports || isTargetedSearching)
                    ? 'በስም፣ በስልክ ወይም በመታወቂያ ቁጥር በመፈለግ ላይ... / Searching...'
                    : 'በዚህ ፍለጋ የተመዘገበ ሪፖርት አልተገኘም / No matching report found.'
                  : 'በተመረጠው ቀን የተመዘገበ ሪፖርት የለም / No live reports found for this date.'}
              </p>
              {(selectedDashboardDay !== 'all' || overviewSearchTrimmed) && (
                <button
                  type="button"
                  onClick={() => {
                    setReportSearchQuery('');
                    setSelectedDashboardDay('all');
                  }}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  View All Live Reports / ሁሉንም አሳይ
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Clickable Live Table Rows (< md) */}
              <div className="md:hidden divide-y divide-slate-100">
                {visibleLiveReports.map((report) => {
                  const stay = getGuestStayInfo(report);
                  const isUnreadPolice = profile?.role !== 'receptionist' && !report.isReadByPolice;
                  const isBusy = updatingStayId === report.id;
                  return (
                    <div
                      key={report.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setStayActionFeedback(null);
                        setSelectedReport(report);
                        if (profile?.role !== 'receptionist') markAsRead(report.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setStayActionFeedback(null);
                          setSelectedReport(report);
                          if (profile?.role !== 'receptionist') markAsRead(report.id);
                        }
                      }}
                      className={cn(
                        "p-4 space-y-2.5 cursor-pointer transition active:bg-amber-50",
                        isUnreadPolice ? "bg-amber-50/40" : "hover:bg-amber-50/30"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center min-w-0">
                          <div className={cn(
                            "w-9 h-9 rounded-xl flex items-center justify-center mr-3 font-black text-white shadow-sm shrink-0 text-sm",
                            (report.isWantedMatch && profile?.role !== 'receptionist') ? "bg-rose-600" : "bg-slate-800"
                          )}>
                            {String(report.guestName || 'G').trim().charAt(0) || 'G'}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              {isUnreadPolice && (
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                              )}
                              <p className="font-extrabold text-slate-900 text-sm truncate">{report.guestName}</p>
                            </div>
                            <p className="text-xs text-slate-500 font-semibold tabular-nums">
                              {report.phoneNumber || 'No phone'} {report.roomNumber ? `· Room ${report.roomNumber}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className={cn('inline-flex items-center px-2 py-0.5 border text-[10px] font-extrabold rounded-md', stay.badgeTone)}>
                            {stay.presenceLabel}
                          </span>
                          {(report.isWantedMatch && profile?.role !== 'receptionist') && (
                            <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold rounded-md uppercase">
                              Wanted
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 truncate">{report.hotelName}</p>
                          <p className="text-[11px] text-slate-400 truncate">{formatAddressSummary(report.hotelAddress)}</p>
                        </div>
                        <div className="text-right shrink-0 tabular-nums text-[11px] text-slate-500">
                          <p className="font-semibold">{formatEthiopiaShortDate(report.createdAt)}</p>
                          <p>{formatEthiopiaTime(report.createdAt)}</p>
                        </div>
                      </div>
                      <div className="pt-1 flex items-center justify-between gap-2 text-xs font-bold text-amber-700">
                        <span>{isUnreadPolice ? 'አዲስ ሪፖርት • Click to inspect' : 'ዝርዝር ለማየት ይንኩ / Tap to view'}</span>
                        {canManageReportStay(report) && !stay.isCheckedOut ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCheckOutGuest(report);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            <LogOut className="w-3 h-3" />
                            {isBusy ? '...' : 'ወጥቷል'}
                          </button>
                        ) : (
                          <Eye className="w-4 h-4 shrink-0" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Clickable Live Reports Table (>= md) */}
              <div className="hidden md:block overflow-x-auto scrollbar-hide touch-pan-x">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="bg-slate-950 text-slate-200 text-xs font-extrabold uppercase tracking-wider">
                      <th className="px-4 py-4 w-12">#</th>
                      <th className="px-6 py-4">Guest / እንግዳ</th>
                      <th className="px-6 py-4">Hotel & Room / ሆቴል እና ክፍል</th>
                      <th className="px-6 py-4">Date & Time / ቀን እና ሰዓት</th>
                      <th className="px-6 py-4">Presence & Status / መገኘት እና ሁኔታ</th>
                      <th className="px-6 py-4 text-center">Action / ተግባር</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {visibleLiveReports.map((report, index) => {
                      const rowNumber = (showAllLiveRows ? liveStartIdx : 0) + index + 1;
                      const stay = getGuestStayInfo(report);
                      const isUnreadPolice = profile?.role !== 'receptionist' && !report.isReadByPolice;
                      const isBusy = updatingStayId === report.id;
                      return (
                        <tr
                          key={report.id}
                          onClick={() => {
                            setStayActionFeedback(null);
                            setSelectedReport(report);
                            if (profile?.role !== 'receptionist') markAsRead(report.id);
                          }}
                          className={cn(
                            "cursor-pointer transition duration-150",
                            isUnreadPolice
                              ? "bg-amber-50/45 hover:bg-amber-100/50"
                              : "hover:bg-amber-50/35"
                          )}
                        >
                          <td className="px-4 py-4 text-xs font-bold text-slate-400 tabular-nums">
                            {rowNumber}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div className={cn(
                                "w-10 h-10 rounded-2xl flex items-center justify-center mr-3 font-black text-white shadow-sm shrink-0",
                                (report.isWantedMatch && profile?.role !== 'receptionist') ? "bg-rose-600" : "bg-slate-800"
                              )}>
                                {String(report.guestName || 'G').trim().charAt(0) || 'G'}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {isUnreadPolice && (
                                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" title="Unread / አዲስ" />
                                  )}
                                  <p className="font-extrabold text-slate-900 truncate">{report.guestName}</p>
                                </div>
                                <p className="text-xs text-slate-500 font-semibold tabular-nums">
                                  {report.phoneNumber || 'No phone'}
                                  {report.idNumber ? ` · ID: ${report.idNumber}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <p className="text-sm font-bold text-slate-800">
                              {report.hotelName}
                              {report.roomNumber && (
                                <span className="ml-2 text-xs font-extrabold text-amber-700 tabular-nums">
                                  (Room {report.roomNumber})
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-400 font-medium">
                              {formatAddressSummary(report.hotelAddress)}
                            </p>
                          </td>
                          <td className="px-6 py-4 tabular-nums">
                            <div className="flex items-center text-xs font-semibold text-slate-700">
                              <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                              {formatEthiopiaDate(report.createdAt)}
                            </div>
                            <div className="flex items-center text-[11px] text-slate-500 font-medium mt-0.5">
                              <Clock className="w-3 h-3 mr-1 text-slate-400" />
                              {formatEthiopiaTime(report.createdAt)}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={cn('inline-flex items-center px-2.5 py-1 border text-[11px] font-extrabold rounded-lg', stay.badgeTone)}>
                                {stay.badgeText}
                              </span>
                              {(report.isWantedMatch && profile?.role !== 'receptionist') ? (
                                <span className="inline-flex items-center px-2.5 py-1 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold rounded-lg uppercase tracking-wider animate-pulse">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mr-1.5" />
                                  Wanted Match / ተፈላጊ
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold rounded-lg uppercase tracking-wider">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mr-1.5" />
                                  Clear / ሰላም
                                </span>
                              )}
                              {isUnreadPolice && (
                                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-black rounded-md uppercase">
                                  New / አዲስ
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              {canManageReportStay(report) && !stay.isCheckedOut && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleCheckOutGuest(report)}
                                  className={cn(
                                    'inline-flex items-center px-2.5 py-1.5 rounded-xl text-xs font-bold text-white transition whitespace-nowrap cursor-pointer disabled:opacity-50',
                                    stay.isOverdue ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                                  )}
                                  title="Mark Guest Checked Out / እንግዳው ወጥቷል"
                                >
                                  <LogOut className="w-3.5 h-3.5 mr-1" />
                                  {isBusy ? '...' : 'ወጥቷል'}
                                </button>
                              )}
                              <button 
                                type="button"
                                onClick={() => {
                                  setStayActionFeedback(null);
                                  setSelectedReport(report);
                                  if (profile?.role !== 'receptionist') markAsRead(report.id);
                                }}
                                className="inline-flex items-center px-3 py-1.5 text-slate-700 hover:text-amber-700 hover:bg-amber-50 rounded-xl transition border border-slate-200 hover:border-amber-300 shadow-2xs text-xs font-bold whitespace-nowrap cursor-pointer"
                                title="View Report Details"
                              >
                                <Eye className="w-3.5 h-3.5 mr-1.5" />
                                View / እይ
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePrintSingleReport(report)}
                                className="inline-flex items-center p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-xl transition border border-slate-200 hover:border-amber-300 shadow-2xs cursor-pointer"
                                title="የዚህን እንግዳ ሪፖርት አትም / Print Guest Report"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {isExpandedLiveList && liveTableReports.length > REPORTS_PAGE_SIZE &&
                renderPaginationBar({
                  currentPage: safeLivePage,
                  totalItems: liveTableReports.length,
                  onPageChange: setLiveOverviewPage,
                  scrollTargetRef: liveReportsTopRef,
                })}

              {((liveTableReports.length > 15 && reportFeedMode !== 'all' && !overviewSearchTrimmed) ||
                (profile?.role === 'regional_police' && reportFeedMode === 'latest' && hasMoreReports && !overviewSearchTrimmed)) && (
                <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2.5">
                  {liveTableReports.length > 15 && !overviewSearchTrimmed && (
                    <button
                      type="button"
                      onClick={() => setShowAllLiveRows((prev) => !prev)}
                      className="px-4 py-1.5 text-xs font-extrabold text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-xl transition cursor-pointer"
                    >
                      {showAllLiveRows
                        ? 'Show Top 15 / 15 ብቻ አሳይ'
                        : `Show All ${liveTableReports.length} Loaded / የተጫኑትን (${liveTableReports.length}) አሳይ`}
                    </button>
                  )}
                  {profile?.role === 'regional_police' && reportFeedMode === 'latest' && hasMoreReports && !overviewSearchTrimmed && (
                    <>
                      <button
                        type="button"
                        disabled={isLoadingMoreReports}
                        onClick={() => void handleLoadMoreReports()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        {isLoadingMoreReports && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        {isLoadingMoreReports ? 'በመጫን ላይ...' : 'Load More / ተጨማሪ ጫን'}
                      </button>
                      <button
                        type="button"
                        disabled={isLoadingAllReports}
                        onClick={() => {
                          setReportFeedMode('all');
                          setSelectedDashboardDay('all');
                          setShowAllLiveRows(true);
                          setLiveOverviewPage(1);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        {isLoadingAllReports && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        ሁሉንም ሪፖርቶች አሳይ / View All Reports
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          {/* Official YouTube Channel Card */}
          <div className="bg-gradient-to-br from-red-950 via-slate-950 to-red-950 p-6 md:p-7 rounded-3xl border border-red-500/40 shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-red-600/15 rounded-full blur-2xl pointer-events-none group-hover:bg-red-600/25 transition duration-500" />
            <div>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center mr-4 shadow-lg shadow-red-600/40 shrink-0 group-hover:scale-105 transition-transform">
                  <Youtube className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">የፖሊስ ይፋዊ ዩቱብ ቻናል</h4>
                  <p className="text-xs text-red-400 font-bold uppercase tracking-wider">Official YouTube Channel</p>
                </div>
              </div>
              <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                የክልሉ ፖሊስ ኮሚሽን ይፋዊ የዩቱብ ቻናልን ሰብስክራይብ በማድረግ ቤተሰብ ይሁኑ፤ በየጊዜው የሚለቀቁ አዳዲስ መረጃዎችን፣ የደህንነት ትምህርቶችንና ቪዲዮዎችን ይከታተሉ!
              </p>
            </div>
            <a 
              href="https://www.youtube.com/channel/UCiai-rT4Ei1G0KmSxX8n4UA" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg shadow-red-600/30 active:scale-[0.98] w-full sm:w-fit"
            >
              <Youtube className="w-4 h-4 mr-2" />
              Subscribe / ቤተሰብ ይሁኑ
              <ExternalLink className="w-3.5 h-3.5 ml-2 opacity-80" />
            </a>
          </div>

          {/* EFP Crime Tip App Card */}
          <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 md:p-7 rounded-3xl border border-slate-800 shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
            <div>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center mr-4 shadow-lg shadow-amber-500/30 shrink-0 group-hover:scale-105 transition-transform">
                  <Smartphone className="w-6 h-6 text-slate-950 font-bold" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">EFP APP - ጥቆማ መስጫ</h4>
                  <p className="text-xs text-amber-400 font-bold uppercase tracking-wider">Police Mobile Platform</p>
                </div>
              </div>
              <p className="text-slate-300 text-sm mb-6 leading-relaxed">
                የወንጀል፣ የጠፉ ሰዎች እና የተለያዩ ጥቆማዎችን በቀላሉ ለፖሊስ ለመስጠት የሞባይል መተግበሪያውን ይጠቀሙ።
              </p>
            </div>
            <a 
              href="https://play.google.com/store/apps/details?id=guardianX.com.guardian_x" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg shadow-amber-500/20 active:scale-[0.98] w-full sm:w-fit"
            >
              Download App / ያውርዱ
              <ExternalLink className="w-3.5 h-3.5 ml-2" />
            </a>
          </div>

          {/* Technology Center Card */}
          <div className="bg-gradient-to-br from-amber-700 via-amber-600 to-amber-800 p-6 md:p-7 rounded-3xl border border-amber-500/40 shadow-xl text-white flex flex-col justify-between relative overflow-hidden group">
            <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
            <div>
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mr-4 border border-white/30 shadow-lg shrink-0 group-hover:scale-105 transition-transform">
                  <Globe className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-black text-white">Technology Center</h4>
                  <p className="text-xs text-amber-200 font-bold uppercase tracking-wider">የቴክኖሎጂ ማስፋፊያ ማዕከል</p>
                </div>
              </div>
              <p className="text-amber-100 text-sm mb-6 leading-relaxed">
                በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የቴክኖሎጂ ማስፋፊያ ማዕከል የሚሰሩ የዲጂታል ፕሮጀክቶችን ይከታተሉ።
              </p>
            </div>
            <a 
              href="https://sites.google.com/view/bgpolicetechnologycenter" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center px-5 py-3 bg-white hover:bg-amber-50 text-slate-950 rounded-xl font-black text-xs uppercase tracking-wider transition shadow-lg shadow-black/10 active:scale-[0.98] w-full sm:w-fit"
            >
              Visit Portal / ይጎብኙ
              <ExternalLink className="w-3.5 h-3.5 ml-2 text-amber-700" />
            </a>
          </div>
        </div>
      </div>
    );
  };

  const renderUserManagement = () => {
    const receptionists = allUsers.filter(u => u.role === 'receptionist');
    const police = allUsers.filter(u => ['zone_police', 'city_police', 'wereda_police', 'kebele_police', 'regional_police'].includes(u.role));
    
    // Filter by search query
    const filterUser = (u: any) => {
      if (!userSearchQuery.trim()) return true;
      const q = userSearchQuery.toLowerCase();
      const name = (u.fullName || '').toLowerCase();
      const username = (u.username || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const phone = (u.phoneNumber || '').toLowerCase();
      const hotel = (u.hotelName || '').toLowerCase();
      const loc = `${u.hotelAddress?.zone || ''} ${u.hotelAddress?.city || ''} ${u.hotelAddress?.wereda || ''} ${u.hotelAddress?.kebele || ''} ${u.policeJurisdiction?.zone || ''} ${u.policeJurisdiction?.city || ''} ${u.policeJurisdiction?.wereda || ''} ${u.policeJurisdiction?.kebele || ''} ${u.jurisdiction?.zone || ''} ${u.jurisdiction?.city || ''} ${u.jurisdiction?.wereda || ''} ${u.jurisdiction?.kebele || ''}`.toLowerCase();
      return name.includes(q) || username.includes(q) || email.includes(q) || phone.includes(q) || hotel.includes(q) || loc.includes(q);
    };

    const filteredPolice = police.filter(filterUser);
    const filteredReceptionists = receptionists.filter(filterUser);
    const filteredPreRegistered = preRegisteredList.filter(filterUser);

    return (
      <div className="space-y-6">
        {/* Header and Add Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-2xl font-bold text-slate-800">User Management / የተጠቃሚዎች መቆጣጠሪያ</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              የሁሉንም ፖሊሶችና የሆቴል ሪሴፕሽኖች መለያና የይለፍ ቃል ይመልከቱ፣ ኮፒ አድርገው ለጠፋባቸው ይላኩ።
            </p>
          </div>
          <button 
            onClick={() => {
              setUserRegisterError(null);
              setShowUserModal(true);
            }}
            className="flex items-center justify-center px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition font-bold shadow-lg shadow-amber-100 shrink-0 cursor-pointer"
          >
            <Plus className="w-5 h-5 mr-2" />
            Register Police / ፖሊስ መዝግብ
          </button>
        </div>

        {recentlyCreatedOfficer && (
          <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="space-y-1 text-xs text-emerald-950">
              <p className="font-bold text-sm flex items-center text-emerald-900">
                <CheckCheck className="w-4 h-4 mr-1.5 text-emerald-600" />
                የፖሊስ አባሉ በተሳካ ሁኔታ በፋየርስቶር ተመዝግቧል! / Police Officer Saved Successfully
              </p>
              <p>
                ስም: <b>{recentlyCreatedOfficer.fullName}</b> · ዩዘርኔም: <code className="px-1.5 py-0.5 bg-white border border-emerald-200 rounded font-bold">{recentlyCreatedOfficer.username}</code> · የይለፍ ቃል: <code className="px-1.5 py-0.5 bg-white border border-emerald-200 rounded font-bold">{recentlyCreatedOfficer.password}</code>
              </p>
              <p className="text-[11px] text-emerald-800">
                አድራሻ: {formatAddressSummary(recentlyCreatedOfficer.policeJurisdiction)} · በዚህ ዩዘርኔም እና የይለፍ ቃል ሞልተው ወዲያውኑ መግባት እና የአድራሻቸውን ሪፖርት ማየት ይችላሉ።
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyFormattedMessage(recentlyCreatedOfficer, recentlyCreatedOfficer.uid)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                {copiedField === `msg-${recentlyCreatedOfficer.uid}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedField === `msg-${recentlyCreatedOfficer.uid}` ? 'ተገልብጧል!' : 'መረጃውን ኮፒ አድርግ'}
              </button>
              <button
                type="button"
                onClick={() => setRecentlyCreatedOfficer(null)}
                className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-lg cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Search & Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text"
              placeholder="ስም፣ ሆቴል፣ ኢሜል፣ ስልክ ወይም አካባቢ ፈልግ (Search by name, hotel, email, phone)..."
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
            />
            {userSearchQuery && (
              <button 
                onClick={() => setUserSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              onClick={() => setUserRoleFilter('all')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition",
                userRoleFilter === 'all' ? "bg-white text-slate-800 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              ሁሉም ({allUsers.length + preRegisteredList.length})
            </button>
            <button
              onClick={() => setUserRoleFilter('police')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition",
                userRoleFilter === 'police' ? "bg-white text-amber-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              የፖሊስ አባላት ({police.length})
            </button>
            <button
              onClick={() => setUserRoleFilter('receptionist')}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition",
                userRoleFilter === 'receptionist' ? "bg-white text-amber-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              ሆቴሎች/ሪሴፕሽኖች ({receptionists.length})
            </button>
            {preRegisteredList.length > 0 && (
              <button
                onClick={() => setUserRoleFilter('pre_registered')}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center",
                  userRoleFilter === 'pre_registered' ? "bg-orange-600 text-white shadow-sm" : "text-orange-700 hover:bg-orange-100"
                )}
              >
                ቅድመ-ምዝገባ ({preRegisteredList.length})
              </button>
            )}
          </div>
        </div>

        {/* Pre-Registered Police Section (Pending Activation) */}
        {(userRoleFilter === 'all' || userRoleFilter === 'pre_registered') && filteredPreRegistered.length > 0 && (
          <div className="bg-amber-50/60 border-2 border-amber-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-amber-950 text-base">
                    ማረጋገጫ የሚጠብቁ ቅድመ-የተመዘገቡ የፖሊስ አባላት ({filteredPreRegistered.length})
                  </h4>
                  <p className="text-xs text-amber-800/80">
                    እነዚህ አባላት ወደ ሲስተሙ ገብተው እስኪያረጋግጡ ድረስ የይለፍ ቃላቸውን ኮፒ አድርገው ይላኩላቸው።
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPreRegistered.map((u: any) => {
                const pw = u.password || u.initialPassword || '';
                const isPwCopied = copiedField === `pw-${u.id}`;
                const isMsgCopied = copiedField === `msg-${u.id}`;

                return (
                  <div key={u.id} className="bg-white rounded-xl p-4 border border-amber-200 shadow-sm space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-slate-900 text-sm">{u.fullName}</span>
                          <span className="px-2 py-0.5 bg-orange-100 text-orange-800 text-[10px] font-extrabold rounded-full">
                            Pending / በመጠባበቅ ላይ
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold">{u.role?.replace('_', ' ')} · {formatAddressSummary(u.jurisdiction)}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{u.phoneNumber || 'No phone'}</p>
                      </div>
                      <button
                        onClick={() => handleDeletePreRegistered(u.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Delete Pre-registration / ቅድመ-ምዝገባን ሰርዝ"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-200 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 font-medium">ኢሜል:</span>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono font-bold text-slate-800">{u.email}</span>
                          <button 
                            onClick={() => handleCopyEmail(u.email, u.id)}
                            className="p-1 text-slate-400 hover:text-amber-600 rounded"
                            title="Copy Email"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Password Row */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <span className="text-amber-900 font-bold flex items-center">
                          <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                          የይለፍ ቃል:
                        </span>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono text-sm font-extrabold px-2 py-0.5 bg-amber-100 text-amber-950 rounded border border-amber-300">
                            {pw || '---'}
                          </span>
                          <button 
                            onClick={() => handleCopyPassword(pw, u.id)}
                            className={cn(
                              "px-2 py-1 rounded text-xs font-bold flex items-center transition shadow-sm",
                              isPwCopied ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                            )}
                            title="Copy Password / የይለፍ ቃል ኮፒ"
                          >
                            {isPwCopied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
                            {isPwCopied ? "ተገልብጧል" : "ኮፒ"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        onClick={() => handleCopyFormattedMessage(u, u.id)}
                        className={cn(
                          "flex-1 py-2 rounded-lg text-xs font-bold transition flex items-center justify-center border",
                          isMsgCopied 
                            ? "bg-green-50 border-green-300 text-green-700" 
                            : "bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-900"
                        )}
                      >
                        {isMsgCopied ? <Check className="w-3.5 h-3.5 mr-1.5" /> : <Send className="w-3.5 h-3.5 mr-1.5 text-amber-600" />}
                        {isMsgCopied ? "መረጃው ተገልብጧል (Send SMS)" : "ሙሉ መረጃ ለተጠቃሚው ኮፒ አድርግ"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Users Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Police Users */}
          {(userRoleFilter === 'all' || userRoleFilter === 'police') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex items-center justify-between">
                <h4 className="font-bold flex items-center text-sm md:text-base">
                  <Shield className="w-5 h-5 mr-2 text-amber-400" />
                  Police Officers / የፖሊስ አባላት ({filteredPolice.length})
                </h4>
                <span className="text-xs text-slate-300">አካውንት ያላቸው</span>
              </div>

              <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto flex-1 custom-scrollbar">
                {filteredPolice.map((u: any) => {
                  const pw = u.password || u.initialPassword || '';
                  const isPwCopied = copiedField === `pw-${u.id}`;
                  const isMsgCopied = copiedField === `msg-${u.id}`;
                  const isEmailCopied = copiedField === `email-${u.id}`;

                  return (
                    <div key={u.id} className="p-4 hover:bg-slate-50/80 transition space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center min-w-0">
                          <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center mr-3 shrink-0 text-amber-700 font-bold">
                            <Shield className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm truncate">{u.fullName}</p>
                            <span className="inline-block px-2 py-0.5 bg-amber-50 text-amber-700 text-[10px] font-bold rounded uppercase">
                              {u.role?.replace('_', ' ')}
                            </span>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {formatAddressSummary(u.policeJurisdiction)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <a href={`tel:${sanitizePhoneHref(u.phoneNumber)}`} className="text-xs font-bold text-amber-700 hover:underline block">
                            {u.phoneNumber || 'No phone'}
                          </a>
                          {u.username && (
                            <span className="text-[11px] font-mono text-slate-500 block mt-0.5">@{u.username}</span>
                          )}
                        </div>
                      </div>

                      {/* Credentials Display Row */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 space-y-2">
                        {/* Email / Username */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">ኢሜል / መለያ:</span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono font-bold text-slate-800 truncate max-w-[190px]">{u.username ? `${u.username} (${u.email})` : u.email}</span>
                            <button
                              onClick={() => handleCopyEmail(u.username || u.email, u.id)}
                              className="p-1 text-slate-400 hover:text-amber-600 rounded"
                              title="Copy Username / Email"
                            >
                              {isEmailCopied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Password */}
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-xs">
                          <span className="text-slate-700 font-bold flex items-center">
                            <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                            የይለፍ ቃል (Password):
                          </span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 bg-amber-100/80 text-amber-950 rounded-md border border-amber-300/80 shadow-inner tracking-wider">
                              {pw || '••••••••'}
                            </span>
                            <button
                              onClick={() => handleCopyPassword(pw, u.id)}
                              className={cn(
                                "px-2.5 py-1 rounded-md text-xs font-bold flex items-center transition shadow-sm",
                                isPwCopied ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                              )}
                              title="Copy Password / የይለፍ ቃል ኮፒ"
                            >
                              {isPwCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                              {isPwCopied ? "ተገልብጧል" : "ኮፒ"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => openHotelCredentialsModal(u, false)}
                          className="flex-1 py-1.5 px-3 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-800 rounded-lg text-xs font-bold transition flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          <Key className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                          መረጃና የይለፍ ቃል እይ
                        </button>
                        {!u.isPreRegistered && (u.uid || u.id) && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMessagePeerUid(u.uid || u.id);
                              setMessagesSubTab('private');
                              selectTab('messages');
                            }}
                            className="py-1.5 px-3 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition flex items-center shadow-sm cursor-pointer"
                            title="በቀጥታ መልዕክት ላክ / Open Chat"
                          >
                            <MessageSquare className="w-3.5 h-3.5 mr-1" />
                            መልዕክት
                          </button>
                        )}
                        <button
                          onClick={() => handleCopyFormattedMessage(u, u.id)}
                          className={cn(
                            "py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center shadow-sm border cursor-pointer",
                            isMsgCopied 
                              ? "bg-green-50 border-green-300 text-green-700" 
                              : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700"
                          )}
                          title="Copy Full Login Info to Send / ሙሉ መረጃ ኮፒ"
                        >
                          {isMsgCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1 text-slate-500" />}
                          {isMsgCopied ? "ተገልብጧል" : "መረጃ ኮፒ"}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredPolice.length === 0 && (
                  <div className="p-8 text-center text-slate-400 text-sm">
                    ምንም የፖሊስ አባል አልተገኘም / No police users found
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Hotel Receptionists */}
          {(userRoleFilter === 'all' || userRoleFilter === 'receptionist') && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-5 border-b border-slate-100 bg-gradient-to-r from-amber-700 to-amber-900 text-white flex items-center justify-between">
                <h4 className="font-bold flex items-center text-sm md:text-base">
                  <Building2 className="w-5 h-5 mr-2 text-amber-300" />
                  Hotel Receptionists / የሆቴል ሪሴፕሽኖች ({filteredReceptionists.length})
                </h4>
                <span className="text-xs text-amber-200">የተመዘገቡ አልጋ ቤቶች</span>
              </div>

              <div className="divide-y divide-slate-100 max-h-[650px] overflow-y-auto flex-1 custom-scrollbar">
                {filteredReceptionists.map((u: any) => {
                  const pw = u.password || u.initialPassword || '';
                  const isPwCopied = copiedField === `pw-${u.id}`;
                  const isMsgCopied = copiedField === `msg-${u.id}`;
                  const isEmailCopied = copiedField === `email-${u.id}`;

                  return (
                    <div key={u.id} className="p-4 hover:bg-amber-50/40 transition space-y-3 group">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center min-w-0">
                          <div className="w-10 h-10 bg-amber-100/80 rounded-xl flex items-center justify-center mr-3 shrink-0 text-amber-700 font-bold">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm truncate">{u.hotelName || u.fullName}</p>
                            <p className="text-xs text-slate-600 truncate">ኃላፊ/ሪሴፕሽን: {u.fullName}</p>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {formatAddressSummary(u.hotelAddress)}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <a href={`tel:${sanitizePhoneHref(u.phoneNumber)}`} className="text-xs font-bold text-amber-700 hover:underline block">
                            {u.phoneNumber || 'No phone'}
                          </a>
                        </div>
                      </div>

                      {/* Credentials Display Row */}
                      <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70 space-y-2">
                        {/* Email */}
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">መለያ (Email):</span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono font-bold text-slate-800 truncate max-w-[190px]">{u.email}</span>
                            <button
                              onClick={() => handleCopyEmail(u.email, u.id)}
                              className="p-1 text-slate-400 hover:text-amber-600 rounded"
                              title="Copy Email"
                            >
                              {isEmailCopied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>

                        {/* Password */}
                        <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/60 text-xs">
                          <span className="text-slate-700 font-bold flex items-center">
                            <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                            የይለፍ ቃል (Password):
                          </span>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-mono text-sm font-extrabold px-2.5 py-0.5 bg-amber-100/90 text-amber-950 rounded-md border border-amber-300 shadow-inner tracking-wider">
                              {pw || '••••••••'}
                            </span>
                            <button
                              onClick={() => handleCopyPassword(pw, u.id)}
                              className={cn(
                                "px-2.5 py-1 rounded-md text-xs font-bold flex items-center transition shadow-sm",
                                isPwCopied ? "bg-green-600 text-white" : "bg-amber-600 hover:bg-amber-700 text-white"
                              )}
                              title="Copy Password / የይለፍ ቃል ኮፒ"
                            >
                              {isPwCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                              {isPwCopied ? "ተገልብጧል" : "ኮፒ"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => openHotelCredentialsModal(u, false)}
                          className="flex-1 py-1.5 px-3 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-800 rounded-lg text-xs font-bold transition flex items-center justify-center shadow-sm cursor-pointer"
                        >
                          <Key className="w-3.5 h-3.5 mr-1.5 text-amber-600" />
                          መረጃና የይለፍ ቃል እይ
                        </button>
                        {!u.isPreRegistered && (u.uid || u.id) && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMessagePeerUid(u.uid || u.id);
                              setMessagesSubTab('private');
                              selectTab('messages');
                            }}
                            className="py-1.5 px-3 rounded-lg text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white transition flex items-center shadow-sm cursor-pointer"
                            title="በቀጥታ መልዕክት ላክ / Open Chat"
                          >
                            <MessageSquare className="w-3.5 h-3.5 mr-1" />
                            መልዕክት
                          </button>
                        )}
                        <button
                          onClick={() => handleCopyFormattedMessage(u, u.id)}
                          className={cn(
                            "py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center shadow-sm border cursor-pointer",
                            isMsgCopied 
                              ? "bg-green-50 border-green-300 text-green-700" 
                              : "bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700"
                          )}
                          title="Copy Full Login Info to Send / ሙሉ መረጃ ኮፒ"
                        >
                          {isMsgCopied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1 text-slate-500" />}
                          {isMsgCopied ? "ተገልብጧል" : "መረጃ ኮፒ"}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredReceptionists.length === 0 && (
                  <div className="p-8 text-center text-slate-400 text-sm">
                    ምንም የተመዘገበ ሆቴል አልተገኘም / No hotel receptionists found
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const openHotelCredentialsModal = (hotel: any, startInEdit = false) => {
    if (profile?.role !== 'regional_police') return;
    const ha =
      (hotel?.role === 'receptionist'
        ? hotel?.hotelAddress
        : hotel?.policeJurisdiction || hotel?.jurisdiction) || {};
    setSelectedHotelCredentials(hotel);
    setEditingPasswordMode(false);
    setNewPasswordInput('');
    setOldPasswordInput('');
    setNeedsOldPasswordPrompt(false);
    setHotelEditFeedback(null);
    setIsEditingHotelDetails(startInEdit);
    setHotelEditForm({
      hotelName: hotel?.hotelName || '',
      fullName: hotel?.fullName || '',
      phoneNumber: hotel?.phoneNumber || '',
      username: hotel?.username || '',
      email: hotel?.email || '',
      password: hotel?.password || hotel?.initialPassword || '',
      hotelAddress: {
        region: ha.region || REGION_NAME,
        locationType: ha.locationType || (ha.zone && !ha.city ? 'zone' : 'city_admin'),
        zone: ha.zone || '',
        city: ha.city || (!ha.zone ? 'አሶሳ ከተማ' : ''),
        wereda: ha.wereda || '',
        kebele: ha.kebele || '',
      },
    });
  };

  const renderHotelDirectory = () => {
    const isRegionalAdmin = profile?.role === 'regional_police';

    if (selectedHotelFolder) {
      const folderUid = selectedHotelFolder.uid || selectedHotelFolder.id;
      const complianceEntry = hotelCompliance.byUid.get(folderUid);
      const hotelReports = complianceEntry
        ? complianceEntry.hotelReports
        : reports
            .filter((r) => r.receptionistUid === folderUid)
            .sort((a, b) => compareReportsChronological(a, b, 'desc'));

      const dailyLog = complianceEntry?.dailyLog || [];
      const todayCount = complianceEntry?.todayCount || 0;
      const hasReportedToday = todayCount > 0;
      const activeStayCount = hotelReports.filter((r) => !getGuestStayInfo(r).isCheckedOut).length;
      const overdueStayCount = hotelReports.filter((r) => getGuestStayInfo(r).isOverdue).length;
      const checkedOutCount = hotelReports.filter((r) => getGuestStayInfo(r).isCheckedOut).length;

      const dayFilteredReports =
        selectedFolderDayFilter === 'all'
          ? hotelReports
          : hotelReports.filter((r) => {
              if (!r.createdAt) return false;
              return getEthiopiaDayKey(r.createdAt) === selectedFolderDayFilter;
            });

      const visibleFolderReports = dayFilteredReports.filter((r) => {
        const stay = getGuestStayInfo(r);
        if (folderPresenceFilter === 'present') return !stay.isCheckedOut;
        if (folderPresenceFilter === 'overdue') return stay.isOverdue;
        if (folderPresenceFilter === 'left') return stay.isCheckedOut;
        return true;
      });
      const folderTotalPages = Math.max(1, Math.ceil(visibleFolderReports.length / REPORTS_PAGE_SIZE));
      const safeFolderPage = Math.min(Math.max(1, folderReportPage), folderTotalPages);
      const folderStartIndex = (safeFolderPage - 1) * REPORTS_PAGE_SIZE;
      const paginatedFolderReports = visibleFolderReports.slice(
        folderStartIndex,
        folderStartIndex + REPORTS_PAGE_SIZE
      );

      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600 bg-white px-3.5 py-2.5 rounded-xl border border-slate-200">
            <div className="flex items-center space-x-2 min-w-0">
              <button
                onClick={() => {
                  setSelectedHotelFolder(null);
                  setSelectedFolderDayFilter('all');
                  setFolderDailyStatusFilter('all');
                  setShowAllFolderDays(false);
                  setFolderPresenceFilter('all');
                }}
                className="hover:text-amber-600 font-semibold transition cursor-pointer shrink-0"
              >
                የሆቴሎች ፎልደር / Hotels Directory
              </button>
              <span className="text-slate-300">/</span>
              <span className="truncate">{formatAddressSummary(selectedHotelFolder.hotelAddress)}</span>
              <span className="text-slate-300">/</span>
              <span className="text-amber-700 font-semibold truncate">{selectedHotelFolder.hotelName || selectedHotelFolder.fullName}</span>
            </div>
            <div className="flex items-center gap-2">
              {isRegionalAdmin && (
                <button
                  onClick={() => openHotelCredentialsModal(selectedHotelFolder, false)}
                  className="px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1"
                >
                  <Key className="w-3.5 h-3.5" />
                  መረጃና ቅየራ / Info & Edit
                </button>
              )}
              <button
                onClick={handleGoBack}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                ተመለስ / Back
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FolderClosed className="w-5 h-5 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-white truncate">
                      {selectedHotelFolder.hotelName || selectedHotelFolder.fullName}
                    </h4>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums',
                        hasReportedToday
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-600 text-white'
                      )}
                    >
                      {hasReportedToday
                        ? `ዛሬ ${todayCount} ሪፖርት ልኳል`
                        : 'ዛሬ ሪፖርት ያልላከ (0)'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-300 font-normal mt-0.5">
                    <span>ኃላፊ: {selectedHotelFolder.fullName || '—'}</span>
                    <span>·</span>
                    {selectedHotelFolder.phoneNumber ? (
                      <span className="inline-flex items-center gap-1.5">
                        <span>ስልክ:</span>
                        <a
                          href={`tel:${sanitizePhoneHref(selectedHotelFolder.phoneNumber)}`}
                          className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-amber-200 hover:underline tabular-nums"
                        >
                          <Phone className="w-3 h-3" />
                          {selectedHotelFolder.phoneNumber}
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyPhoneNumber(selectedHotelFolder.phoneNumber, `folder-hdr-${folderUid}`)
                          }
                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedField === `phone-folder-hdr-${folderUid}` ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                              ተገልብጧል
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              ኮፒ
                            </>
                          )}
                        </button>
                      </span>
                    ) : (
                      <span>ስልክ: —</span>
                    )}
                    <span>· ጠቅላላ: {hotelReports.length} · ሆቴሉ ውስጥ ያሉ: {activeStayCount} · ቀኑ ያለፈባቸው: {overdueStayCount} · የወጡ: {checkedOutCount}</span>
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-amber-300 font-medium">
                ቀኑን ወይም ሪፖርቱን ክሊክ ያድርጉ (Click day or guest row)
              </span>
            </div>

            {overdueStayCount > 0 && (
              <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  በዚህ ሆቴል መውጫ ቀናቸው ያለፈባቸው {overdueStayCount} እንግዶች አሉ — ከወጡ ወጥቷል ብለው ይዝጉ
                </span>
                {confirmBulkOverdueScope === 'folder' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBulkCheckingOutOverdue}
                      onClick={() => handleCheckOutAllOverdue(hotelReports)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {isBulkCheckingOutOverdue ? '...' : `አረጋግጥ (${overdueStayCount}ቱን ዝጋ)`}
                    </button>
                    <button
                      type="button"
                      disabled={isBulkCheckingOutOverdue}
                      onClick={() => setConfirmBulkOverdueScope('none')}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                    >
                      ተው
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmBulkOverdueScope('folder')}
                    className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer"
                  >
                    ጊዜያቸው ያለፈባቸውን እንደወጡ መዝግብ ({overdueStayCount})
                  </button>
                )}
              </div>
            )}

            {/* Presence Filter Bar inside Hotel Folder */}
            <div className="px-3.5 py-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `ሁሉም (${dayFilteredReports.length})` },
                    { id: 'present', label: `ሆቴሉ ውስጥ ያሉ (${activeStayCount})` },
                    { id: 'overdue', label: `ቀኑ ያለፈባቸው (${overdueStayCount})` },
                    { id: 'left', label: `የወጡ / የሌሉ (${checkedOutCount})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFolderPresenceFilter(item.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums',
                      folderPresenceFilter === item.id
                        ? item.id === 'overdue'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : item.id === 'present'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {stayActionFeedback && activeTab === 'hotels' && (
                <span className={cn('text-[11px] font-bold', stayActionFeedback.type === 'success' ? 'text-emerald-700' : 'text-rose-700')}>
                  {stayActionFeedback.text}
                </span>
              )}
            </div>

            {/* Daily Reporting Calendar inside this Hotel's own Folder (Every Reported & Missed Day) */}
            {(() => {
              const reportedDaysCount = complianceEntry?.reportedDaysCount ?? dailyLog.filter((d) => d.count > 0).length;
              const missedDaysCount = complianceEntry?.missedDaysCount ?? dailyLog.filter((d) => d.count === 0).length;
              const filteredFolderDays = dailyLog.filter((d) => {
                if (folderDailyStatusFilter === 'reported') return d.count > 0;
                if (folderDailyStatusFilter === 'missed') return d.count === 0;
                return true;
              });
              const visibleFolderDays = showAllFolderDays ? filteredFolderDays : filteredFolderDays.slice(0, 14);

              return (
                <div className="p-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-amber-600" />
                        በየቀኑ የተላኩና ያልተላኩ ቀናት መዝገብ / Daily Reported & Missed Dates
                      </span>
                      <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        ጠቅላላ ቀናት ({dailyLog.length}) ·{' '}
                        <span className="text-emerald-700 font-bold">የላኩበት ቀናት ({reportedDaysCount})</span> ·{' '}
                        <span className="text-rose-700 font-bold">ያልላኩበት ቀናት ({missedDaysCount})</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFolderDailyStatusFilter('all')}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums',
                          folderDailyStatusFilter === 'all'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        )}
                      >
                        ሁሉም ቀናት ({dailyLog.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFolderDailyStatusFilter('missed')}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums',
                          folderDailyStatusFilter === 'missed'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                        )}
                      >
                        ያልላኩበት ቀን ({missedDaysCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFolderDailyStatusFilter('reported')}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums',
                          folderDailyStatusFilter === 'reported'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        )}
                      >
                        የላኩበት ቀን ({reportedDaysCount})
                      </button>
                      {selectedFolderDayFilter !== 'all' && (
                        <button
                          type="button"
                          onClick={() => setSelectedFolderDayFilter('all')}
                          className="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          ሁሉንም ሪፖርት አሳይ ({hotelReports.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredFolderDays.length === 0 ? (
                    <div className="p-3 bg-white rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-500 text-center">
                      {folderDailyStatusFilter === 'missed'
                        ? 'ይህ ሆቴል በሁሉም ቀናት ሪፖርት ልኳል / No missed days recorded!'
                        : 'በዚህ ምርጫ ውስጥ የተገኘ ቀን የለም / No days match this filter.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                      {visibleFolderDays.map((d) => {
                        const isToday = d.dateKey === hotelCompliance.todayKey;
                        const isSelected = selectedFolderDayFilter === d.dateKey;
                        const isNotReported = d.count === 0;
                        return (
                          <button
                            key={d.dateKey}
                            type="button"
                            onClick={() =>
                              setSelectedFolderDayFilter(isSelected ? 'all' : d.dateKey)
                            }
                            className={cn(
                              'px-3 py-2 rounded-xl border text-left transition cursor-pointer flex items-center justify-between gap-2',
                              isSelected
                                ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                                : isNotReported
                                  ? 'bg-rose-50 text-rose-950 border-rose-300 hover:bg-rose-100'
                                  : 'bg-white text-slate-800 border-emerald-200 hover:border-amber-400'
                            )}
                          >
                            <div className="min-w-0">
                              <span className="text-[11px] font-extrabold tabular-nums block truncate">
                                {d.dateKey} · {isToday ? 'ዛሬ' : d.displayDate}
                              </span>
                              <span
                                className={cn(
                                  'text-[10px] font-medium block truncate',
                                  isSelected ? 'text-amber-100' : 'text-slate-500'
                                )}
                              >
                                {d.relativeLabel}
                                {d.lastSubmittedTime ? ` · ${d.lastSubmittedTime}` : ''}
                              </span>
                            </div>
                            <span
                              className={cn(
                                'px-2 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums shrink-0 whitespace-nowrap',
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : isNotReported
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-emerald-100 text-emerald-800'
                              )}
                            >
                              {isNotReported ? '✗ ያልላከበት (0)' : `✓ የላከበት (${d.count})`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {filteredFolderDays.length > 14 && (
                    <div className="pt-1 text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllFolderDays((prev) => !prev)}
                        className="px-3 py-1 rounded-lg text-[11px] font-extrabold text-amber-800 hover:bg-amber-100/70 transition cursor-pointer"
                      >
                        {showAllFolderDays
                          ? 'የቅርብ 14 ቀናት ብቻ አሳይ / Show Recent 14 Days'
                          : `ሁሉንም ${filteredFolderDays.length} ቀናት አሳይ / Show All ${filteredFolderDays.length} Days`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })()}

            {visibleFolderReports.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-normal">
                {selectedFolderDayFilter !== 'all'
                  ? `በ${selectedFolderDayFilter} ምንም ሪፖርት አልተላከም / No reports submitted on ${selectedFolderDayFilter}`
                  : folderPresenceFilter !== 'all'
                    ? 'በዚህ መስፈርት ውስጥ ሪፖርት አልተገኘም / No matching guest reports for this filter'
                    : 'ለዚህ አልጋ ቤት ምንም ሪፖርት አልተገኘም / No reports found in this hotel folder'}
              </div>
            ) : (
              <div ref={folderReportsTopRef}>
                {/* Mobile Folder Guest Cards (< md) */}
                <div className="md:hidden divide-y divide-slate-100">
                  {paginatedFolderReports.map((report, index) => {
                    const rowNumber = folderStartIndex + index + 1;
                    const stay = getGuestStayInfo(report);
                    const departureDisplayDate = stay.actualCheckOutDate || stay.expectedCheckOutDate;
                    const isUnreadPolice = profile?.role !== 'receptionist' && !report.isReadByPolice;
                    const isBusy = updatingStayId === report.id;
                    return (
                      <div
                        key={report.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setStayActionFeedback(null);
                          setSelectedReport(report);
                          if (profile?.role !== 'receptionist') markAsRead(report.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setStayActionFeedback(null);
                            setSelectedReport(report);
                            if (profile?.role !== 'receptionist') markAsRead(report.id);
                          }
                        }}
                        className={cn(
                          'p-4 space-y-2 cursor-pointer transition active:bg-amber-50',
                          stay.isOverdue
                            ? 'bg-rose-50/40'
                            : isUnreadPolice
                              ? 'bg-amber-50/40'
                              : 'hover:bg-slate-50'
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-bold text-slate-400 tabular-nums">#{rowNumber}</span>
                              {isUnreadPolice && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                              <p className="text-sm font-extrabold text-slate-900 truncate">{report.guestName}</p>
                            </div>
                            <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                              {report.phoneNumber || '—'} {report.idNumber ? `· ID: ${report.idNumber}` : ''} {report.roomNumber ? `· ክፍል ${report.roomNumber}` : ''}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-extrabold', stay.badgeTone)}>
                              {stay.badgeText}
                            </span>
                            {report.isWantedMatch && profile?.role !== 'receptionist' && (
                              <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold rounded-md">
                                Wanted / ተፈላጊ
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 tabular-nums">
                          <span>የገቡበት: {formatEthiopiaDateTime(report.createdAt)}</span>
                          {departureDisplayDate && (
                            <span>
                              {stay.actualCheckOutDate ? 'የወጡበት: ' : 'መውጫ: '}
                              {formatEthiopiaDate(departureDisplayDate)}
                            </span>
                          )}
                        </div>
                        <div className="pt-1 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                          <span className="text-[11px] font-bold text-amber-700">ዝርዝር ለማየት ይንኩ / Tap to view</span>
                          <div className="inline-flex items-center gap-1.5">
                            {canManageReportStay(report) && (
                              !stay.isCheckedOut ? (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleCheckOutGuest(report)}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <LogOut className="w-3 h-3" />
                                  {isBusy ? '...' : 'ወጥቷል'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleReactivateGuest(report)}
                                  className="px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-semibold"
                                >
                                  {isBusy ? '...' : 'መልስ'}
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              onClick={() => handlePrintSingleReport(report)}
                              className="p-1.5 rounded-lg bg-white text-slate-600 border border-slate-200"
                              title="Print"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Folder Guest Table (>= md) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <th className="px-3 py-2.5 w-12">#</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">ቀን / Date</th>
                        <th className="px-3 py-2.5">እንግዳ / Guest</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">መታወቂያ / ID</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">ክፍል / Room</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">መገኘትና ቆይታ / Presence & Stay</th>
                        <th className="px-3 py-2.5 whitespace-nowrap">ሁኔታ / Status</th>
                        <th className="px-3 py-2.5 text-right whitespace-nowrap">እርምጃ / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-normal text-slate-700">
                      {paginatedFolderReports.map((report, index) => {
                        const rowNumber = folderStartIndex + index + 1;
                        const stay = getGuestStayInfo(report);
                        const departureDisplayDate = stay.actualCheckOutDate || stay.expectedCheckOutDate;
                        const isUnreadPolice = profile?.role !== 'receptionist' && !report.isReadByPolice;
                        const isBusy = updatingStayId === report.id;
                      return (
                        <tr
                          key={report.id}
                          onClick={() => {
                            setStayActionFeedback(null);
                            setSelectedReport(report);
                            if (profile?.role !== 'receptionist') markAsRead(report.id);
                          }}
                          className={cn(
                            'cursor-pointer transition-colors',
                            stay.isOverdue
                              ? 'bg-rose-50/40 hover:bg-rose-50/75'
                              : isUnreadPolice
                                ? 'bg-amber-50/40 hover:bg-amber-50'
                                : 'hover:bg-slate-50'
                          )}
                        >
                          <td className="px-3 py-2 text-slate-400 tabular-nums">{rowNumber}</td>
                          <td className="px-3 py-2 whitespace-nowrap tabular-nums text-slate-600">
                            {formatEthiopiaDateTime(report.createdAt)}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1.5">
                              {isUnreadPolice && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
                              <span className="font-medium text-slate-900">{report.guestName}</span>
                              {report._hasPendingWrites && (
                                <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold">
                                  በመላክ ላይ
                                </span>
                              )}
                            </div>
                            {report.phoneNumber && (
                              <span className="text-[11px] text-slate-400 tabular-nums block">{report.phoneNumber}</span>
                            )}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                            {report.idNumber || '—'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap tabular-nums">
                            {report.roomNumber || '—'}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold', stay.badgeTone)}>
                              {stay.badgeText}
                            </span>
                            {departureDisplayDate && (
                              <span className="text-[11px] text-slate-500 block mt-0.5 tabular-nums">
                                {stay.actualCheckOutDate ? 'የወጡበት: ' : 'መውጫ: '}
                                {formatEthiopiaDate(departureDisplayDate)}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {(report.isWantedMatch && profile?.role !== 'receptionist') ? (
                              <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold rounded-md">
                                Wanted / ተፈላጊ
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium rounded-md">
                                Clear / ሰላም
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {canManageReportStay(report) && (
                                !stay.isCheckedOut ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleCheckOutGuest(report)}
                                    className={cn(
                                      'px-2.5 py-1 rounded-lg text-[11px] font-bold text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1',
                                      stay.isOverdue ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                                    )}
                                  >
                                    <LogOut className="w-3 h-3" />
                                    {isBusy ? '...' : 'ወጥቷል / Left'}
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleReactivateGuest(report)}
                                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 transition cursor-pointer disabled:opacity-50"
                                  >
                                    {isBusy ? '...' : 'መልስ / Active'}
                                  </button>
                                )
                              )}
                              <button
                                type="button"
                                onClick={() => handlePrintSingleReport(report)}
                                className="p-1.5 rounded-lg bg-white hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-300 transition cursor-pointer"
                                title="የዚህን እንግዳ ሪፖርት አትም / Print Guest Report"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {renderPaginationBar({
                currentPage: safeFolderPage,
                totalItems: visibleFolderReports.length,
                onPageChange: setFolderReportPage,
                scrollTargetRef: folderReportsTopRef,
              })}
            </div>
            )}
          </div>
        </div>
      );
    }

    const searchLower = hotelSearchQuery.trim().toLowerCase();
    const filteredHotels = scopedRegisteredHotels.filter((h) => {
      if (!matchesComplianceArea(h.hotelAddress)) return false;
      const comp = hotelCompliance.byUid.get(h.uid || h.id);
      if (hotelDailyFilter === 'not_reported' && (comp?.hasReportedOnSelectedDate || !comp?.wasRegisteredBySelectedDate)) {
        return false;
      }
      if (hotelDailyFilter === 'reported' && !comp?.hasReportedOnSelectedDate) return false;
      if (!searchLower) return true;
      const haystack = [
        h.hotelName,
        h.fullName,
        h.phoneNumber,
        isRegionalAdmin ? h.username : '',
        isRegionalAdmin ? h.email : '',
        formatAddressSummary(h.hotelAddress),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(searchLower);
    });

    const selectedDayLabelShort =
      hotelCompliance.selectedDateKey === hotelCompliance.todayKey
        ? 'ዛሬ'
        : hotelCompliance.selectedDateKey === hotelCompliance.yesterdayKey
          ? 'ትናንትና'
          : hotelCompliance.selectedDateKey;

    // Group filtered hotels by Zone/City -> Sub-area for Folder View
    const groupedHotels: Record<string, Record<string, any[]>> = {};
    filteredHotels.forEach((hotel) => {
      const zone = hotel.hotelAddress?.city || hotel.hotelAddress?.zone || 'Benishangul-Gumuz';
      const city = hotel.hotelAddress?.wereda || hotel.hotelAddress?.kebele || 'Direct City Area / ቀጥታ ከተማ';
      if (!groupedHotels[zone]) groupedHotels[zone] = {};
      if (!groupedHotels[zone][city]) groupedHotels[zone][city] = [];
      groupedHotels[zone][city].push(hotel);
    });

    return (
      <div className="space-y-4">
        {/* Header & View Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              የሆቴሎች ፎልደርና ዝርዝር / Hotels Directory & Daily Status
            </h3>
            <p className="text-xs text-slate-500 font-normal mt-0.5">
              {isRegionalAdmin
                ? 'ሁሉም የተመዘገቡ ሆቴሎች፣ የዕለቱ (ዛሬ / ትናንትና / በየቀኑ) ሪፖርት የላኩና ያልላኩ በግልጽ ይታያሉ'
                : 'በስራ ክልልዎ ውስጥ የተመዘገቡ አልጋ ቤቶች፣ ሪፖርት የላኩና ያልላኩ በቀን ይለያሉ'}
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center p-1 bg-slate-200/70 rounded-xl self-start md:self-auto gap-0.5">
            <button
              type="button"
              onClick={() => setHotelViewMode('folders')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer',
                hotelViewMode === 'folders'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <FolderClosed className="w-3.5 h-3.5 text-amber-600" />
              በፎልደር / Folders
            </button>
            <button
              type="button"
              onClick={() => setHotelViewMode('list')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer',
                hotelViewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              )}
            >
              <List className="w-3.5 h-3.5 text-amber-600" />
              በስም ሊስት (A–Z)
            </button>
            <button
              type="button"
              onClick={() => setHotelViewMode('compliance_history')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer',
                hotelViewMode === 'compliance_history'
                  ? 'bg-slate-900 text-amber-300 shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              )}
            >
              <FolderOpen className="w-3.5 h-3.5 text-amber-500" />
              የላኩና ያልላኩ ፎልደር
            </button>
          </div>
        </div>

        {/* Dedicated Zero-Truncation Compliance History Folder Banner */}
        {hotelViewMode !== 'compliance_history' && (
          <button
            type="button"
            onClick={() => setHotelViewMode('compliance_history')}
            className="w-full text-left p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-amber-500/35 hover:border-amber-400/70 text-white shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                <FolderOpen className="w-5 h-5 text-amber-300" />
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-white flex flex-wrap items-center gap-2">
                  የላኩና ያልላኩ ሙሉ ታሪክ ፎልደር / Full History Folder
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-bold">
                    የ50,000 ገደብ መከላከያ
                  </span>
                </p>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  የተቀመጡትን ታሪኮች በአንድ ቦታ ያሳያል፤ ዕለታዊ የ50,000 ሪድ ገደብ እንዳያልፍ በራሱ ጊዜ አይጭንም
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {complianceStore && (
                <div className="text-right text-[11px] tabular-nums">
                  <div className="font-bold text-amber-300">
                    {Object.keys(complianceStore.days || {}).length.toLocaleString()} ቀናት
                  </div>
                  <div className="text-slate-300">
                    {(complianceStore.totalScannedReports || 0).toLocaleString()} ሪፖርቶች
                  </div>
                </div>
              )}
              <span className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold whitespace-nowrap">
                ፎልደሩን ክፈት
              </span>
            </div>
          </button>
        )}

        {hotelViewMode === 'compliance_history' ? (
          <ComplianceHistoryFolder
            registeredHotels={hotelCompliance.areaFilteredEntries.map((e) => e.hotel)}
            todayKey={hotelCompliance.todayKey}
            complianceStore={complianceStore}
            syncProgress={complianceSyncProgress}
            onSyncFullHistory={runComplianceHistorySync}
            areaLabel={[
              complianceAreaFilter.area,
              complianceAreaFilter.wereda,
              complianceAreaFilter.kebele,
            ]
              .filter(Boolean)
              .join(' / ')}
            onSelectHotel={(hotel, dateKey) => {
              if (dateKey) setSelectedComplianceDate(dateKey);
              setSelectedHotelFolder(hotel);
              setHotelViewMode('folders');
            }}
          />
        ) : (
          <>

        {/* High-Visibility Alert for Non-Reporting Hotels on Selected Date */}
        {hotelCompliance.notReportedOnSelectedDate.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-rose-900">
                  {selectedDayLabelShort} ({hotelCompliance.selectedDateKey}) ሪፖርት ያልላኩ {hotelCompliance.notReportedOnSelectedDate.length} አልጋ ቤቶች አሉ!
                </p>
                <p className="text-[11px] text-rose-700 truncate">
                  {hotelCompliance.notReportedOnSelectedDate
                    .slice(0, 4)
                    .map((e) => e.hotel.hotelName || e.hotel.fullName)
                    .join('፣ ')}
                  {hotelCompliance.notReportedOnSelectedDate.length > 4
                    ? ` እና ${hotelCompliance.notReportedOnSelectedDate.length - 4} ሌሎች`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setHotelDailyFilter((prev) => (prev === 'not_reported' ? 'all' : 'not_reported'))
              }
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hotelDailyFilter === 'not_reported'
                ? 'ሁሉንም አሳይ / Show All'
                : `ያልላኩትን ብቻ አሳይ (${hotelCompliance.notReportedOnSelectedDate.length})`}
            </button>
          </div>
        )}

        {/* Date Picker (Today / Yesterday / Daily) + Area Filter + Search & Status Filter */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-xs space-y-3">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 pb-2.5 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-600 mr-1">ቀን / Date:</span>
              <button
                type="button"
                onClick={() => setSelectedComplianceDate(hotelCompliance.todayKey)}
                className={cn(
                  'px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer',
                  hotelCompliance.selectedDateKey === hotelCompliance.todayKey
                    ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                )}
              >
                ዛሬ / Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedComplianceDate(hotelCompliance.yesterdayKey)}
                className={cn(
                  'px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer',
                  hotelCompliance.selectedDateKey === hotelCompliance.yesterdayKey
                    ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                )}
              >
                ትናንትና / Yesterday
              </button>
              <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
                <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <input
                  type="date"
                  max={hotelCompliance.todayKey}
                  value={hotelCompliance.selectedDateKey}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedComplianceDate(e.target.value);
                    }
                  }}
                  aria-label="በየቀኑ ቀን ይምረጡ"
                  className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer tabular-nums"
                />
              </div>
              {isLoadingComplianceDate && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 text-[11px] font-bold">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  በመጫን ላይ...
                </span>
              )}
            </div>

            {complianceAreaOptions.areas.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <select
                  value={complianceAreaFilter.area}
                  onChange={(e) =>
                    setComplianceAreaFilter({
                      area: e.target.value,
                      wereda: '',
                      kebele: '',
                    })
                  }
                  aria-label="ክልል / ከተማ / ዞን ማጣሪያ"
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                >
                  <option value="">
                    {profile?.role === 'regional_police'
                      ? 'ሁሉም ክልል / All Region'
                      : 'ሁሉም አድራሻ / All Area'}
                  </option>
                  {complianceAreaOptions.areas.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                {complianceAreaOptions.weredas.length > 0 && (
                  <select
                    value={complianceAreaFilter.wereda}
                    onChange={(e) =>
                      setComplianceAreaFilter((prev) => ({
                        ...prev,
                        wereda: e.target.value,
                        kebele: '',
                      }))
                    }
                    aria-label="ወረዳ ማጣሪያ"
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  >
                    <option value="">ሁሉም ወረዳ / All Weredas</option>
                    {complianceAreaOptions.weredas.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                {complianceAreaOptions.kebeles.length > 0 && (
                  <select
                    value={complianceAreaFilter.kebele}
                    onChange={(e) =>
                      setComplianceAreaFilter((prev) => ({
                        ...prev,
                        kebele: e.target.value,
                      }))
                    }
                    aria-label="ቀበሌ ማጣሪያ"
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                  >
                    <option value="">ሁሉም ቀበሌ / All Kebeles</option>
                    {complianceAreaOptions.kebeles.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                {(complianceAreaFilter.area ||
                  complianceAreaFilter.wereda ||
                  complianceAreaFilter.kebele) && (
                  <button
                    type="button"
                    onClick={() =>
                      setComplianceAreaFilter({ area: '', wereda: '', kebele: '' })
                    }
                    className="px-2 py-1.5 rounded-xl text-[11px] font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition cursor-pointer"
                  >
                    አጽዳ
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder={
                  isRegionalAdmin
                    ? 'የሆቴል ስም፣ ኃላፊ፣ ስልክ፣ ዩዘርኔም ወይም አድራሻ ፈልግ...'
                    : 'የሆቴል ስም፣ ኃላፊ፣ ስልክ ወይም አድራሻ ፈልግ...'
                }
                value={hotelSearchQuery}
                onChange={(e) => setHotelSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
              />
              {hotelSearchQuery && (
                <button
                  onClick={() => setHotelSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setHotelDailyFilter('all')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer tabular-nums',
                    hotelDailyFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  ሁሉም ({hotelCompliance.areaFilteredEntries.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHotelDailyFilter('not_reported')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer tabular-nums',
                    hotelDailyFilter === 'not_reported'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'text-rose-700 hover:bg-rose-50'
                  )}
                >
                  ያልላኩ ({hotelCompliance.notReportedOnSelectedDate.length})
                </button>
                <button
                  type="button"
                  onClick={() => setHotelDailyFilter('reported')}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer tabular-nums',
                    hotelDailyFilter === 'reported'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-emerald-700 hover:bg-emerald-50'
                  )}
                >
                  የላኩ ({hotelCompliance.reportingOnSelectedDate.length})
                </button>
              </div>
              <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-lg text-[11px] font-semibold tabular-nums">
                {filteredHotels.length} ሆቴሎች
              </span>
            </div>
          </div>
        </div>

        {/* Alphabetical Hotels List View */}
        {hotelViewMode === 'list' ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            {filteredHotels.length === 0 ? (
              <div className="p-10 text-center text-slate-400 text-xs">
                <Building2 className="w-9 h-9 mx-auto mb-2 text-slate-300" />
                ምንም የተመዘገበ ሆቴል አልተገኘም / No registered hotels match your filter
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="px-3 py-2.5 w-10">#</th>
                      <th className="px-3 py-2.5">የሆቴሉ ስም / Hotel Name (A–Z)</th>
                      <th className="px-3 py-2.5">ኃላፊና ስልክ / Manager</th>
                      <th className="px-3 py-2.5">አድራሻ / Address</th>
                      <th className="px-3 py-2.5 whitespace-nowrap">
                        {selectedDayLabelShort} ሪፖርት / Status
                      </th>
                      {isRegionalAdmin && (
                        <>
                          <th className="px-3 py-2.5">ዩዘርኔም እና ኢሜል / Login ID</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">የይለፍ ቃል / Password</th>
                        </>
                      )}
                      <th className="px-3 py-2.5 text-right whitespace-nowrap">ድርጊት / Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-normal text-slate-700">
                    {filteredHotels.map((hotel, index) => {
                      const hotelId = hotel.uid || hotel.id;
                      const comp = hotelCompliance.byUid.get(hotelId);
                      const folderCount = comp?.totalCount || 0;
                      const selectedCount = comp?.selectedDateCount || 0;
                      const hasReportedSelected = selectedCount > 0;
                      const pw = isRegionalAdmin ? (hotel.password || hotel.initialPassword || '') : '';
                      const isPwShown = !!showClearPasswordMap[hotelId];

                      return (
                        <tr
                          key={hotel.id}
                          onClick={() => {
                            setSelectedHotelFolder(hotel);
                            setSelectedFolderDayFilter(
                              hasReportedSelected ? hotelCompliance.selectedDateKey : 'all'
                            );
                            setFolderDailyStatusFilter(hasReportedSelected ? 'all' : 'missed');
                            setShowAllFolderDays(false);
                          }}
                          className={cn(
                            'transition-colors cursor-pointer',
                            !hasReportedSelected ? 'bg-rose-50/35 hover:bg-rose-50/70' : 'hover:bg-amber-50/40'
                          )}
                        >
                          <td className="px-3 py-2.5 text-slate-400 tabular-nums">{index + 1}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <div
                                className={cn(
                                  'w-7 h-7 rounded-lg flex items-center justify-center shrink-0',
                                  hasReportedSelected ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                                )}
                              >
                                <Hotel className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <span className="font-semibold text-slate-900 block">
                                  {hotel.hotelName || hotel.fullName || 'Unnamed Hotel'}
                                </span>
                                <span className="text-[11px] text-slate-500 tabular-nums block">
                                  ጠቅላላ: {folderCount} · ያሉ: {guestPresenceSummary.byHotelUid.get(hotelId)?.present || 0}
                                  {(guestPresenceSummary.byHotelUid.get(hotelId)?.overdue || 0) > 0 && (
                                    <span className="text-rose-700 font-bold"> · ያለፈ: {guestPresenceSummary.byHotelUid.get(hotelId)?.overdue}</span>
                                  )}
                                  {' '}· የወጡ: {guestPresenceSummary.byHotelUid.get(hotelId)?.left || 0}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                            <span className="text-slate-800 block">{hotel.fullName || '—'}</span>
                            {hotel.phoneNumber ? (
                              <div className="inline-flex items-center gap-1.5 mt-0.5">
                                <a
                                  href={`tel:${sanitizePhoneHref(hotel.phoneNumber)}`}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:underline tabular-nums"
                                  title="ይደውሉ / Call Hotel"
                                >
                                  <Phone className="w-3 h-3" />
                                  {hotel.phoneNumber}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyPhoneNumber(hotel.phoneNumber, `list-${hotelId}`)}
                                  className="p-0.5 rounded text-slate-400 hover:text-amber-700 hover:bg-amber-50 transition cursor-pointer"
                                  title="ስልክ ኮፒ / Copy Phone"
                                >
                                  {copiedField === `phone-list-${hotelId}` ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400 tabular-nums">ስልክ የለም</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600 max-w-[200px]">
                            <span className="line-clamp-2">{formatAddressSummary(hotel.hotelAddress)}</span>
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <div className="space-y-0.5">
                              {hasReportedSelected ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold tabular-nums">
                                  የላከ ({selectedCount})
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-100 border border-rose-300 text-rose-800 text-[11px] font-extrabold">
                                  ያልላከ
                                </span>
                              )}
                              <div className="text-[10px] text-slate-600 tabular-nums">
                                <span className="text-emerald-700 font-bold">የላኩበት: {comp?.reportedDaysCount ?? 0} ቀን</span>
                                {' · '}
                                <span className={cn('font-bold', (comp?.missedDaysCount ?? 0) > 0 ? 'text-rose-700' : 'text-slate-500')}>
                                  ያልላኩበት: {comp?.missedDaysCount ?? 0} ቀን
                                </span>
                              </div>
                            </div>
                          </td>
                          {isRegionalAdmin && (
                            <>
                              <td className="px-3 py-2.5 font-mono text-[11px]" onClick={(e) => e.stopPropagation()}>
                                {hotel.username ? (
                                  <span className="inline-block px-1.5 py-0.5 bg-amber-50 text-amber-900 border border-amber-200 rounded font-semibold mr-1 mb-0.5">
                                    @{hotel.username}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 italic block">ዩዘርኔም የለም</span>
                                )}
                                <span className="text-slate-600 block truncate max-w-[180px]">{hotel.email}</span>
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="font-mono text-[11px] px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-800">
                                    {pw ? (isPwShown ? pw : '••••••') : '—'}
                                  </span>
                                  {pw && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setShowClearPasswordMap((prev) => ({
                                          ...prev,
                                          [hotelId]: !prev[hotelId],
                                        }))
                                      }
                                      className="p-1 text-slate-400 hover:text-amber-700 rounded cursor-pointer"
                                      title={isPwShown ? 'ደብቅ / Hide' : 'አሳይ / Show'}
                                    >
                                      {isPwShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </>
                          )}
                          <td className="px-3 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              {isRegionalAdmin && (
                                <button
                                  type="button"
                                  onClick={() => openHotelCredentialsModal(hotel, true)}
                                  className="inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold transition cursor-pointer"
                                  title="መረጃ፣ ዩዘርኔም እና ፓስዎርድ ቀይር / View & Edit Hotel"
                                >
                                  <Edit2 className="w-3 h-3 mr-1" />
                                  ቀይር
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedHotelFolder(hotel);
                                  setSelectedFolderDayFilter(
                                    hasReportedSelected ? hotelCompliance.selectedDateKey : 'all'
                                  );
                                  setFolderDailyStatusFilter(hasReportedSelected ? 'all' : 'missed');
                                  setShowAllFolderDays(false);
                                }}
                                className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-[11px] font-semibold transition cursor-pointer"
                                title="የሆቴሉን ፎልደር ክፈት / Open Hotel Folder"
                              >
                                <FolderClosed className="w-3 h-3 mr-1 text-amber-400" />
                                ፎልደር ክፈት
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {Object.keys(groupedHotels).sort().map((zone) => (
              <div key={zone} className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-950 text-white flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-8 h-8 bg-amber-500 rounded-xl flex items-center justify-center mr-3">
                      <MapPin className="w-4 h-4 text-slate-950" />
                    </div>
                    <h4 className="font-bold text-white text-sm sm:text-base">{zone}</h4>
                  </div>
                  <span className="px-2.5 py-0.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold rounded-full">
                    {Object.values(groupedHotels[zone]).reduce((acc, curr) => acc + curr.length, 0)} ሆቴሎች
                  </span>
                </div>
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.keys(groupedHotels[zone]).sort().map((city) => (
                    <div key={city} className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all">
                      <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-200">
                        <div className="flex items-center">
                          <FolderClosed className="w-4 h-4 text-amber-600 mr-2" />
                          <span className="font-bold text-slate-900 text-xs sm:text-sm">{city}</span>
                        </div>
                        <span className="bg-amber-100 text-amber-800 text-[10px] px-2 py-0.5 font-bold rounded-full">
                          {groupedHotels[zone][city].length}
                        </span>
                      </div>
                      <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1 custom-scrollbar">
                        {groupedHotels[zone][city].map((hotel: any) => {
                          const hotelId = hotel.uid || hotel.id;
                          const comp = hotelCompliance.byUid.get(hotelId);
                          const folderCount = comp?.totalCount || 0;
                          const selectedCount = comp?.selectedDateCount || 0;
                          const hasReportedSelected = selectedCount > 0;
                          return (
                            <div
                              key={hotel.id}
                              onClick={() => {
                                setSelectedHotelFolder(hotel);
                                setSelectedFolderDayFilter(
                                  hasReportedSelected ? hotelCompliance.selectedDateKey : 'all'
                                );
                                setFolderDailyStatusFilter(hasReportedSelected ? 'all' : 'missed');
                                setShowAllFolderDays(false);
                              }}
                              className={cn(
                                'flex items-center justify-between p-2.5 rounded-xl transition-all shadow-2xs border cursor-pointer',
                                hasReportedSelected
                                  ? 'bg-white hover:bg-emerald-50/40 border-slate-200/80 hover:border-emerald-300'
                                  : 'bg-rose-50/60 hover:bg-rose-50 border-rose-200 border-l-4 border-l-rose-600'
                              )}
                            >
                              <div className="flex items-center min-w-0 pr-2">
                                <FolderClosed
                                  className={cn(
                                    'w-4 h-4 mr-2 shrink-0',
                                    hasReportedSelected ? 'text-emerald-600' : 'text-rose-600'
                                  )}
                                />
                                <div className="min-w-0">
                                  <span className="text-xs font-semibold text-slate-900 truncate block">
                                    {hotel.hotelName || hotel.fullName}
                                  </span>
                                  <div
                                    className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600 mt-0.5"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <span className="truncate max-w-[115px]">{hotel.fullName || '—'}</span>
                                    {hotel.phoneNumber && (
                                      <span className="inline-flex items-center gap-1">
                                        <a
                                          href={`tel:${sanitizePhoneHref(hotel.phoneNumber)}`}
                                          className="inline-flex items-center gap-0.5 font-bold text-amber-800 hover:underline tabular-nums"
                                          title="ይደውሉ / Call Hotel"
                                        >
                                          <Phone className="w-3 h-3" />
                                          {hotel.phoneNumber}
                                        </a>
                                        <button
                                          type="button"
                                          onClick={() => handleCopyPhoneNumber(hotel.phoneNumber, `card-${hotelId}`)}
                                          className="p-0.5 rounded text-slate-400 hover:text-amber-700 hover:bg-amber-100/70 transition cursor-pointer"
                                          title="ስልክ ኮፒ / Copy Phone"
                                        >
                                          {copiedField === `phone-card-${hotelId}` ? (
                                            <Check className="w-3 h-3 text-emerald-600" />
                                          ) : (
                                            <Copy className="w-3 h-3" />
                                          )}
                                        </button>
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    <span
                                      className={cn(
                                        'px-1.5 py-0.5 rounded text-[10px] font-extrabold tabular-nums',
                                        hasReportedSelected
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : 'bg-rose-600 text-white'
                                      )}
                                    >
                                      {hasReportedSelected
                                        ? `${selectedDayLabelShort} የላከ (${selectedCount})`
                                        : `${selectedDayLabelShort} ያልላከ`}
                                    </span>
                                    <span className="text-[11px] text-slate-600 font-normal tabular-nums">
                                      የላኩበት: <strong className="text-emerald-700">{comp?.reportedDaysCount ?? 0}ቀን</strong> · ያልላኩበት: <strong className={cn((comp?.missedDaysCount ?? 0) > 0 ? 'text-rose-700' : 'text-slate-600')}>{comp?.missedDaysCount ?? 0}ቀን</strong>
                                    </span>
                                    {(guestPresenceSummary.byHotelUid.get(hotelId)?.overdue || 0) > 0 && (
                                      <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[10px] font-extrabold tabular-nums">
                                        ቀኑ ያለፈ: {guestPresenceSummary.byHotelUid.get(hotelId)?.overdue}
                                      </span>
                                    )}
                                  </div>
                                  {(comp?.missedDaysCount ?? 0) > 0 && (
                                    <p className="text-[10px] text-rose-700 font-medium truncate mt-0.5 tabular-nums">
                                      ያልላኩበት: {comp?.missedDays.slice(0, 2).map((d) => d.dateKey).join(', ')}
                                      {(comp?.missedDaysCount ?? 0) > 2 ? ` (+${(comp?.missedDaysCount ?? 0) - 2})` : ''}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center space-x-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                {isRegionalAdmin && (
                                  <button
                                    onClick={() => openHotelCredentialsModal(hotel, false)}
                                    className="flex items-center justify-center px-2 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200/60 text-[11px] font-semibold transition cursor-pointer"
                                    title="View & Edit Credentials / መረጃና የይለፍ ቃል"
                                  >
                                    <Key className="w-3 h-3 mr-1" />
                                    <span>መረጃ</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => {
                                    setSelectedHotelFolder(hotel);
                                    setSelectedFolderDayFilter('all');
                                  }}
                                  className="flex items-center justify-center px-2.5 py-1 rounded-lg bg-amber-600 text-white hover:bg-amber-700 transition text-[11px] font-semibold cursor-pointer"
                                  title="Open Folder / ፎልደር ክፈት"
                                >
                                  <Eye className="w-3.5 h-3.5 mr-1" />
                                  ክፈት
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {Object.keys(groupedHotels).length === 0 && (
              <div className="bg-white p-10 text-center rounded-2xl border border-slate-200/90 shadow-xs">
                <MapIcon className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                <p className="text-slate-500 text-xs font-medium">No hotels found / ምንም የተመዘገቡ ሆቴሎች የሉም</p>
              </div>
            )}
          </div>
        )}
          </>
        )}
      </div>
    );
  };

  const renderWanted = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Wanted Persons Database / የተፈላጊዎች መዝገብ</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">የክልሉ ፖሊስ ኮሚሽን ይፋዊ የተፈላጊ ሰዎች ዝርዝር መረጃ</p>
        </div>
        {profile?.role === 'regional_police' && (
          <button 
            onClick={() => {
              setEditingWantedId(null);
              setWantedFormData({ fullName: '', description: '', photoUrl: '' });
              setShowWantedModal(true);
            }}
            className="flex items-center justify-center px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition font-extrabold text-xs shadow-md shadow-rose-600/20 active:scale-[0.98]"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Wanted Person / ተፈላጊ ጨምር
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wantedPersons.map((person) => (
          <motion.div 
            key={person.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden group hover:border-amber-300 transition duration-300 flex flex-col justify-between"
          >
            <div>
              <div className="aspect-[4/3] bg-slate-900 relative overflow-hidden flex items-center justify-center">
                {isSafeImageSrc(person.photoUrl) ? (
                  <img 
                    src={person.photoUrl} 
                    alt={person.fullName} 
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900">
                    <UserIcon className="w-16 h-16 text-slate-600" />
                  </div>
                )}
                <div className="absolute top-3.5 right-3.5">
                  <span className="px-3 py-1 bg-rose-600 text-white text-[10px] font-black rounded-full uppercase tracking-wider shadow-lg flex items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-white mr-1.5 animate-pulse" />
                    Wanted / ተፈላጊ
                  </span>
                </div>
              </div>
              <div className="p-6">
                <h4 className="text-lg font-black text-slate-900 mb-1 tracking-tight">{person.fullName}</h4>
                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-4">{person.description}</p>
              </div>
            </div>
            
            <div className="px-6 pb-6">
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <div className="flex items-center text-xs font-semibold text-slate-500">
                  <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                  {formatEthiopiaDate(person.createdAt)}
                </div>
                <div className="flex items-center space-x-2">
                  {profile?.role === 'regional_police' && (
                    <>
                      <button 
                        onClick={() => {
                          setEditingWantedId(person.id);
                          setWantedFormData({
                            fullName: person.fullName,
                            description: person.description,
                            photoUrl: person.photoUrl || ''
                          });
                          setShowWantedModal(true);
                        }}
                        className="p-2 text-slate-600 hover:text-amber-600 hover:bg-amber-50 rounded-xl transition border border-slate-200 shadow-2xs"
                        title="Edit / ቀይር"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDeleteWanted(person.id)}
                        className="p-2 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition border border-slate-200 shadow-2xs"
                        title="Delete / አጥፋ"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      {wantedPersons.length === 0 && (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/90 shadow-sm">
          <ShieldAlert className="w-12 h-12 mx-auto mb-3 text-slate-300" />
          <p className="text-slate-500 font-bold">No wanted persons registered / ምንም የተመዘገበ ተፈላጊ የለም</p>
        </div>
      )}
    </div>
  );

  const renderReports = () => {
    const arrivalPresets: DateRangePreset[] = [
      {
        id: 'today',
        label: 'ዛሬ / Today',
        getRange: () => {
          const d = getEthiopiaDayKey(getAccurateNow());
          return { from: d, to: d };
        },
      },
      {
        id: '7d',
        label: 'Last 7 Days',
        getRange: () => {
          const now = getAccurateNow();
          return {
            from: getEthiopiaDayKey(shiftEthiopiaDays(now, -6)),
            to: getEthiopiaDayKey(now),
          };
        },
      },
      {
        id: '30d',
        label: 'Last 30 Days',
        getRange: () => {
          const now = getAccurateNow();
          return {
            from: getEthiopiaDayKey(shiftEthiopiaDays(now, -29)),
            to: getEthiopiaDayKey(now),
          };
        },
      },
      {
        id: 'month',
        label: 'This Month',
        getRange: () => getEthiopiaMonthBounds(getAccurateNow()),
      },
    ];

    const departurePresets: DateRangePreset[] = [
      {
        id: 'today',
        label: 'ዛሬ / Today',
        getRange: () => {
          const d = getEthiopiaDayKey(getAccurateNow());
          return { from: d, to: d };
        },
      },
      {
        id: 'next7d',
        label: 'Next 7 Days',
        getRange: () => {
          const now = getAccurateNow();
          return {
            from: getEthiopiaDayKey(now),
            to: getEthiopiaDayKey(shiftEthiopiaDays(now, 6)),
          };
        },
      },
      {
        id: 'next30d',
        label: 'Next 30 Days',
        getRange: () => {
          const now = getAccurateNow();
          return {
            from: getEthiopiaDayKey(now),
            to: getEthiopiaDayKey(shiftEthiopiaDays(now, 29)),
          };
        },
      },
      {
        id: 'month',
        label: 'This Month',
        getRange: () => getEthiopiaMonthBounds(getAccurateNow()),
      },
    ];

    const reportsTodayKey = currentDayKey || getEthiopiaDayKey(getAccurateNow());
    const filteredReports = reports
      .filter((report) => {
        if (
          (profile?.role === 'receptionist' ||
            (profile?.role === 'regional_police' && reportFeedMode === 'today')) &&
          !reportSearchQuery.trim() &&
          !arrivalDateRange.from &&
          !arrivalDateRange.to
        ) {
          if (!report.createdAt || getEthiopiaDayKey(report.createdAt) !== reportsTodayKey) {
            return false;
          }
        }

        // 1. Search by Name, Identification Number, Phone (format-agnostic), Hotel, Room, or Address
        if (reportSearchQuery.trim()) {
          if (!reportMatchesSearchText(report, reportSearchQuery, formatAddressSummary(report.hotelAddress))) {
            return false;
          }
        }

        // 2. Filter by Status
        if (reportStatusFilter === 'wanted' && !report.isWantedMatch) return false;
        if (reportStatusFilter === 'clear' && report.isWantedMatch) return false;
        if (reportStatusFilter === 'unread' && report.isReadByPolice) return false;

        // 3. Filter by Presence (In Hotel / Overdue / Left) & Arrival/Departure Date Ranges
        const stayInfo = getGuestStayInfo(report);
        if (reportPresenceFilter === 'present' && stayInfo.isCheckedOut) return false;
        if (reportPresenceFilter === 'overdue' && !stayInfo.isOverdue) return false;
        if (reportPresenceFilter === 'left' && !stayInfo.isCheckedOut) return false;

        const arrivalDateStr = stayInfo.checkInDate
          ? getEthiopiaDayKey(stayInfo.checkInDate)
          : '';
        const departureDateObj = stayInfo.actualCheckOutDate || stayInfo.expectedCheckOutDate;
        const departureDateStr = departureDateObj
          ? getEthiopiaDayKey(departureDateObj)
          : '';

        if (arrivalDateRange.from || arrivalDateRange.to) {
          if (!arrivalDateStr) return false;
          if (arrivalDateRange.from && arrivalDateStr < arrivalDateRange.from) return false;
          if (arrivalDateRange.to && arrivalDateStr > arrivalDateRange.to) return false;
        }

        if (departureDateRange.from || departureDateRange.to) {
          if (!departureDateStr) return false;
          if (departureDateRange.from && departureDateStr < departureDateRange.from) return false;
          if (departureDateRange.to && departureDateStr > departureDateRange.to) return false;
        }

        return true;
      })
      .sort((a, b) => compareReportsChronological(a, b, reportSortOrder));

    const hasActiveReportFilters =
      Boolean(reportSearchQuery.trim()) ||
      Boolean(arrivalDateRange.from) ||
      Boolean(arrivalDateRange.to) ||
      Boolean(departureDateRange.from) ||
      Boolean(departureDateRange.to) ||
      reportStatusFilter !== 'all' ||
      reportPresenceFilter !== 'all';

    const clearReportFilters = () => {
      setReportSearchQuery('');
      setArrivalDateRange({ from: '', to: '' });
      setDepartureDateRange({ from: '', to: '' });
      setReportStatusFilter('all');
      setReportPresenceFilter('all');
    };

    const handleExportReportsCsv = () => {
      if (filteredReports.length === 0) return;
      const escapeCsvCell = (value: unknown): string => {
        const raw = value === null || value === undefined ? '' : String(value);
        const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
        return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
      };

      const headers = [
        '#',
        'Report ID',
        'Guest Name',
        'ID / Passport No.',
        'Phone Number',
        'Nationality',
        'Origin',
        'Purpose',
        'Hotel Name',
        'Room Number',
        'Zone / City',
        'Wereda',
        'Kebele',
        'Full Address',
        'Arrival / Check-In',
        'Stay Days',
        'Expected Check-Out',
        'Actual Check-Out',
        'Presence Status',
        'Security Status',
        'Read By Police',
      ];

      const rows = filteredReports.map((report, idx) => {
        const stay = getGuestStayInfo(report);
        const arrivalStr = stay.checkInDate
          ? formatEthiopiaCsvDateTime(stay.checkInDate)
          : report.createdAt
            ? formatEthiopiaCsvDateTime(report.createdAt)
            : '';
        const expectedOutStr = stay.expectedCheckOutDate
          ? formatEthiopiaCsvDateTime(stay.expectedCheckOutDate)
          : '';
        const actualOutStr = stay.actualCheckOutDate
          ? formatEthiopiaCsvDateTime(stay.actualCheckOutDate)
          : '';
        const addr = report.hotelAddress || {};

        return [
          idx + 1,
          report.id || '',
          report.guestName || '',
          report.idNumber || '',
          report.phoneNumber || '',
          report.nationality || '',
          report.origin || '',
          report.purpose || '',
          report.hotelName || '',
          report.roomNumber || '',
          addr.city || addr.zone || '',
          addr.wereda || '',
          addr.kebele || '',
          formatAddressSummary(report.hotelAddress),
          arrivalStr,
          stay.stayDays ?? '',
          expectedOutStr,
          actualOutStr,
          stay.presenceLabel,
          report.isWantedMatch ? 'Wanted' : 'Clear',
          report.isReadByPolice ? 'Read' : 'Unread',
        ]
          .map(escapeCsvCell)
          .join(',');
      });

      const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `begu-engeda-guest-reports-${formatEthiopiaCsvFileStamp(getAccurateNow())}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const totalReportPages = Math.max(1, Math.ceil(filteredReports.length / REPORTS_PAGE_SIZE));
    const safeReportPage = Math.min(Math.max(1, reportPage), totalReportPages);
    const reportStartIndex = (safeReportPage - 1) * REPORTS_PAGE_SIZE;
    const paginatedReports = filteredReports.slice(
      reportStartIndex,
      reportStartIndex + REPORTS_PAGE_SIZE
    );

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                የእንግዶች ሪፖርቶች / Guest Reports
              </h3>
              {(isFetchingDateFilter || isLoadingMoreReports || isSyncingStatsCounter || isLoadingAllReports || isTargetedSearching) && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {isFetchingDateFilter
                    ? 'በተመረጠው ቀን በመፈለግ ላይ...'
                    : isTargetedSearching
                      ? 'በስልክ/መታወቂያ/ሆቴል በመፈለግ ላይ...'
                      : isLoadingAllReports
                        ? reportSearchQuery.trim()
                          ? 'በቆዩ መዝገቦች ውስጥ በመፈለግ ላይ...'
                          : 'ሁሉንም ሪፖርቶች በመጫን ላይ...'
                        : 'በመጫን ላይ...'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 font-normal">
              {profile?.role === 'receptionist'
                ? `የዛሬ ሪፖርት ብቻ (${reportsTodayKey}) · የሚታዩ: ${filteredReports.length.toLocaleString()} · ቀጥታ ወደ ሲስተሙ ይገባል`
                : profile?.role === 'regional_police' && dailyStatsDoc.loaded
                  ? (() => {
                      const budget = getDailyReadBudgetStatus(profile.role);
                      return `የሚታዩ: ${filteredReports.length.toLocaleString()} · አጠቃላይ የተላኩ: ${displayTotalReportsCount.toLocaleString()} · የዛሬ: ${Number(dailyStatsDoc.dailyCounts?.[currentDayKey] || 0).toLocaleString()} · የዛሬ ሪድ: ${budget.readsToday.toLocaleString()} / ${SPARK_FREE_DAILY_READ_LIMIT.toLocaleString()}`;
                    })()
                  : `በቀን ቅደም ተከተል የተደረደሩ ሪፖርቶች · የሚታዩ: ${filteredReports.length.toLocaleString()} · አጠቃላይ የተላኩ: ${displayTotalReportsCount.toLocaleString()}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            {profile?.role === 'regional_police' && (
              <>
                <div className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setReportFeedMode('latest');
                      setReportPage(1);
                    }}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer',
                      reportFeedMode === 'latest'
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    የቅርብ ጊዜ / Recent
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportFeedMode('today');
                      setReportPage(1);
                    }}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer',
                      reportFeedMode === 'today'
                        ? 'bg-amber-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    )}
                  >
                    የዛሬ / Today
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportFeedMode('all');
                      setReportPage(1);
                    }}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer',
                      reportFeedMode === 'all'
                        ? 'bg-blue-700 text-white shadow-2xs'
                        : 'text-blue-700 hover:bg-blue-50'
                    )}
                  >
                    ሁሉም ሪፖርቶች / All Reports
                  </button>
                </div>
                <button
                  type="button"
                  disabled={isFetchingDateFilter || isSyncingStatsCounter || isLoadingMoreReports || isLoadingAllReports}
                  onClick={() => {
                    allArchiveLoadedRef.current = false;
                    allArchiveMapRef.current.clear();
                    fetchedDayKeysRef.current.clear();
                    fetchedDateRangesRef.current.clear();
                    setArchiveSyncTrigger((n) => n + 1);
                    void flushPendingOutbox({ ignorePause: true });
                    void syncStatsDailyFromCounts();
                  }}
                  className="flex items-center justify-center px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-amber-400 rounded-xl transition font-semibold text-xs shadow-2xs cursor-pointer disabled:opacity-50"
                  title="ሪፖርቶችን እና ቆጠራውን አድስ / Refresh feed & counters"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5 mr-1.5 text-amber-600', (isFetchingDateFilter || isSyncingStatsCounter || isLoadingAllReports) && 'animate-spin')} />
                  አድስ / Sync
                </button>
              </>
            )}
            {profile?.role && profile.role !== 'regional_police' && (() => {
              const pendingSyncCount = reports.reduce(
                (acc, r) => acc + (r?._hasPendingWrites ? 1 : 0),
                0
              );
              return (
                <button
                  type="button"
                  onClick={() => {
                    void flushPendingOutbox({ ignorePause: true });
                    scopedRefreshRef.current('manual');
                  }}
                  className={cn(
                    'flex items-center justify-center px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border rounded-xl transition font-semibold text-xs shadow-2xs cursor-pointer gap-1.5',
                    pendingSyncCount > 0 ? 'border-amber-500 ring-1 ring-amber-200' : 'border-slate-200 hover:border-amber-400'
                  )}
                  title="አዳዲስ ሪፖርቶችን አምጣ / ያልተላኩትን ላክ"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                  <span>አድስ / Sync</span>
                  {pendingSyncCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-black leading-none tabular-nums">
                      {pendingSyncCount}
                    </span>
                  )}
                </button>
              );
            })()}
            {profile?.role !== 'receptionist' && (
              <button
                type="button"
                disabled={filteredReports.length === 0}
                onClick={handleExportReportsCsv}
                className="flex items-center justify-center px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 hover:border-amber-400 rounded-xl transition font-semibold text-xs shadow-2xs cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
                title="Download current filtered guest records as CSV"
              >
                <Download className="w-4 h-4 mr-1.5 text-amber-600" />
                Export to CSV ({filteredReports.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setReportFormError(null);
                setShowReportModal(true);
              }}
              className="flex items-center justify-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition font-semibold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              አዲስ እንግዳ መዝግብ / New Registration
            </button>
          </div>
        </div>

        {sparkQuotaNotice && (
          <div className="p-2.5 px-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-900">
            <span className="font-semibold">{sparkQuotaNotice}</span>
            <button
              type="button"
              onClick={() => setSparkQuotaNotice(null)}
              className="text-amber-700 hover:text-amber-950 p-1 rounded-lg cursor-pointer shrink-0"
              aria-label="Close notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {profile?.role !== 'receptionist' && hotelCompliance.notReportedToday.length > 0 && (
          <div className="p-2.5 px-3.5 rounded-xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-rose-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              ዛሬ ሪፖርት ያልላኩ {hotelCompliance.notReportedToday.length} አልጋ ቤቶች አሉ / Not reported today: {hotelCompliance.notReportedToday.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setHotelDailyFilter('not_reported');
                setHotelViewMode('folders');
                setSelectedHotelFolder(null);
                setActiveTab('hotels');
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer"
            >
              ዝርዝሩን እይ / View Non-Reporting
            </button>
          </div>
        )}

        {guestPresenceSummary.overdueCount > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-bold text-slate-900">
                መውጫ ቀናቸው ያለፈባቸው {guestPresenceSummary.overdueCount} እንግዶች አሉ — ከሆቴሉ የወጡትን «ወጥቷል» በማለት ይዝጉ
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setReportPresenceFilter((prev) => (prev === 'overdue' ? 'all' : 'overdue'))
                }
                className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-slate-800 border border-amber-300 text-[11px] font-bold transition cursor-pointer"
              >
                {reportPresenceFilter === 'overdue'
                  ? 'ሁሉንም አሳይ'
                  : `ያለፈባቸውን ብቻ እይ (${guestPresenceSummary.overdueCount})`}
              </button>
              {confirmBulkOverdueScope === 'reports' ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isBulkCheckingOutOverdue}
                    onClick={() => handleCheckOutAllOverdue(reports)}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {isBulkCheckingOutOverdue ? '...' : `አረጋግጥ (${guestPresenceSummary.overdueCount}ቱን ዝጋ)`}
                  </button>
                  <button
                    type="button"
                    disabled={isBulkCheckingOutOverdue}
                    onClick={() => setConfirmBulkOverdueScope('none')}
                    className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 text-[11px] font-semibold cursor-pointer"
                  >
                    ተው
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkOverdueScope('reports')}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition cursor-pointer"
                >
                  ሁሉንም ጊዜያቸው ያለፈባቸውን እንደወጡ መዝግብ ({guestPresenceSummary.overdueCount})
                </button>
              )}
            </div>
          </div>
        )}

        {stayActionFeedback && activeTab === 'reports' && (
          <div
            className={cn(
              'p-2.5 px-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2',
              stayActionFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            )}
          >
            <span>{stayActionFeedback.text}</span>
            <button type="button" onClick={() => setStayActionFeedback(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Compact Search, Arrival/Departure Date Range Pickers & Status Filter */}
        <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2.5">
          <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                value={reportSearchQuery}
                onChange={(e) => setReportSearchQuery(e.target.value)}
                placeholder="ስም፣ መታወቂያ ቁጥር ወይም ሆቴል ፈልግ (Search name, ID, hotel)..."
                className="w-full pl-8 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-normal outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
              />
              {reportSearchQuery && (
                <button
                  type="button"
                  onClick={() => setReportSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <DateRangePicker
                label="Arrival Date / የገቡበት ቀን"
                placeholder="All arrival dates"
                value={arrivalDateRange}
                onChange={setArrivalDateRange}
                presets={arrivalPresets}
                accent="amber"
              />

              <DateRangePicker
                label="Departure Date / የሚወጡበት ቀን"
                placeholder="All departure dates"
                value={departureDateRange}
                onChange={setDepartureDateRange}
                presets={departurePresets}
                accent="sky"
              />

              {profile?.role !== 'receptionist' &&
                (
                  [
                    { id: 'all', label: 'All' },
                    { id: 'wanted', label: 'Wanted' },
                    { id: 'unread', label: 'Unread' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setReportStatusFilter(item.id)}
                    className={cn(
                      'px-2.5 py-2 rounded-xl text-[11px] font-medium border transition whitespace-nowrap cursor-pointer',
                      reportStatusFilter === item.id
                        ? item.id === 'wanted'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    )}
                  >
                    {item.label}
                  </button>
                ))}

              {hasActiveReportFilters && (
                <button
                  type="button"
                  onClick={clearReportFilters}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition cursor-pointer"
                >
                  አጽዳ / Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 mr-1">መገኘት / Presence:</span>
              {(
                [
                  { id: 'all', label: `ሁሉም (${reports.length})` },
                  { id: 'present', label: `ሆቴሉ ውስጥ ያሉ (${guestPresenceSummary.presentCount})` },
                  { id: 'overdue', label: `ቀኑ ያለፈባቸው (${guestPresenceSummary.overdueCount})` },
                  { id: 'left', label: `የወጡ / የሌሉ (${guestPresenceSummary.leftCount})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setReportPresenceFilter(item.id)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer tabular-nums',
                    reportPresenceFilter === item.id
                      ? item.id === 'overdue'
                        ? 'bg-rose-600 text-white border-rose-600'
                        : item.id === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setReportSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 transition cursor-pointer whitespace-nowrap"
              title="የሚገቡትን ሪፖርቶች ቅደም ተከተል ቀይር / Toggle chronological order"
            >
              ቅደም ተከተል: {reportSortOrder === 'desc' ? 'አዲስ መጀመሪያ ↓' : 'ከመጀመሪያው ጀምሮ ↑'}
            </button>
          </div>
        </div>

        {/* Clean Compact Chronological Table (50 per page, Clickable Rows) */}
        <div
          ref={reportsTableTopRef}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
        >
          {filteredReports.length > REPORTS_PAGE_SIZE && (
            <div className="px-3.5 py-2 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-700 tabular-nums">
                ገጽ {safeReportPage} ከ {totalReportPages} · ከ {reportStartIndex + 1} እስከ{' '}
                {Math.min(filteredReports.length, reportStartIndex + REPORTS_PAGE_SIZE)} (ጠቅላላ {filteredReports.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safeReportPage <= 1}
                  onClick={() => setReportPage(safeReportPage - 1)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-amber-50 disabled:opacity-40 cursor-pointer"
                >
                  ‹ ቀዳሚ
                </button>
                <button
                  type="button"
                  disabled={safeReportPage >= totalReportPages}
                  onClick={() => setReportPage(safeReportPage + 1)}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-amber-50 disabled:opacity-40 cursor-pointer"
                >
                  ቀጣይ ›
                </button>
              </div>
            </div>
          )}
          {/* Mobile Guest Reports Cards (< md) */}
          <div className="md:hidden divide-y divide-slate-100">
            {paginatedReports.map((report, index) => {
              const rowNumber = reportStartIndex + index + 1;
              const stay = getGuestStayInfo(report);
              const departureDisplayDate = stay.actualCheckOutDate || stay.expectedCheckOutDate;
              const isUnreadPolice = profile?.role !== 'receptionist' && !report.isReadByPolice;
              const isBusy = updatingStayId === report.id;
              return (
                <div
                  key={report.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setStayActionFeedback(null);
                    setSelectedReport(report);
                    if (profile?.role !== 'receptionist') markAsRead(report.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setStayActionFeedback(null);
                      setSelectedReport(report);
                      if (profile?.role !== 'receptionist') markAsRead(report.id);
                    }
                  }}
                  className={cn(
                    'p-4 space-y-2.5 cursor-pointer transition active:bg-amber-50',
                    stay.isOverdue
                      ? 'bg-rose-50/45'
                      : isUnreadPolice
                        ? 'bg-amber-50/45'
                        : 'hover:bg-slate-50'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center min-w-0">
                      <div
                        className={cn(
                          'w-9 h-9 rounded-xl flex items-center justify-center mr-3 font-black text-white shadow-sm shrink-0 text-sm',
                          report.isWantedMatch && profile?.role !== 'receptionist'
                            ? 'bg-rose-600'
                            : 'bg-slate-800'
                        )}
                      >
                        {String(report.guestName || 'G').trim().charAt(0) || 'G'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-slate-400 tabular-nums">#{rowNumber}</span>
                          {isUnreadPolice && <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                          <p className="font-extrabold text-slate-900 text-sm truncate">{report.guestName}</p>
                          {report._hasPendingWrites && (
                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold shrink-0">
                              በመላክ ላይ
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 font-semibold tabular-nums truncate">
                          {report.phoneNumber || 'No phone'}
                          {report.idNumber ? ` · ID: ${report.idNumber}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={cn('inline-flex items-center px-2 py-0.5 border text-[10px] font-extrabold rounded-md', stay.badgeTone)}>
                        {stay.badgeText}
                      </span>
                      {report.isWantedMatch && profile?.role !== 'receptionist' ? (
                        <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-extrabold rounded-md uppercase">
                          Wanted / ተፈላጊ
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-semibold rounded-md">
                          Clear / ሰላም
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">
                        {report.hotelName}
                        {report.roomNumber ? ` (ክፍል ${report.roomNumber})` : ''}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {formatAddressSummary(report.hotelAddress)}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums text-[11px] text-slate-500">
                      <p className="font-semibold">
                        {stay.checkInDate ? formatEthiopiaShortDate(stay.checkInDate) : formatEthiopiaShortDate(report.createdAt)}
                      </p>
                      <p>
                        {stay.checkInDate ? formatEthiopiaTime(stay.checkInDate) : formatEthiopiaTime(report.createdAt)}
                      </p>
                    </div>
                  </div>

                  {departureDisplayDate && (
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {stay.actualCheckOutDate ? 'የወጡበት: ' : 'መውጫ: '}
                      {formatEthiopiaDate(departureDisplayDate)}
                      {stay.isOverdue && stay.overdueLabel ? ` (${stay.overdueLabel})` : ''}
                    </p>
                  )}

                  <div className="pt-1 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setStayActionFeedback(null);
                        setSelectedReport(report);
                        if (profile?.role !== 'receptionist') markAsRead(report.id);
                      }}
                      className="text-xs font-bold text-amber-700 inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isUnreadPolice ? 'አዲስ ሪፖርት • ዝርዝር እይ' : 'ዝርዝር እይ / Inspect'}</span>
                    </button>
                    <div className="inline-flex items-center gap-1.5">
                      {canManageReportStay(report) && (
                        !stay.isCheckedOut ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleCheckOutGuest(report)}
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-[11px] font-bold text-white inline-flex items-center gap-1',
                              stay.isOverdue ? 'bg-rose-600' : 'bg-slate-900'
                            )}
                          >
                            <LogOut className="w-3 h-3" />
                            {isBusy ? '...' : 'ወጥቷል'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReactivateGuest(report)}
                            className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white text-emerald-800 border border-emerald-200"
                          >
                            {isBusy ? '...' : 'መልስ'}
                          </button>
                        )
                      )}
                      <button
                        type="button"
                        onClick={() => handlePrintSingleReport(report)}
                        className="p-1.5 rounded-lg bg-white text-slate-600 border border-slate-200"
                        title="Print"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredReports.length === 0 && (
              <div className="px-4 py-10 text-center text-slate-400 text-xs space-y-3">
                <div>
                  {(isLoadingAllReports || isTargetedSearching) && reportSearchQuery.trim()
                    ? 'በመፈለግ ላይ ነው... / Searching reports...'
                    : hasActiveReportFilters
                      ? 'በዚህ መስፈርት የተመዘገበ እንግዳ አልተገኘም / No matching guest records found'
                      : 'ምንም ሪፖርት አልተገኘም / No reports found'}
                </div>
                {profile?.role === 'regional_police' &&
                  reportSearchQuery.trim().length >= 2 &&
                  !allArchiveLoadedRef.current &&
                  !isLoadingAllReports &&
                  !isTargetedSearching && (
                    <button
                      type="button"
                      onClick={() => void loadAllReportsArchive()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold cursor-pointer transition"
                    >
                      <Search className="w-3.5 h-3.5" />
                      በቆዩ መዝገቦች ውስጥ ፈልግ / Search Older Archive
                    </button>
                  )}
              </div>
            )}
          </div>

          {/* Desktop Guest Reports Table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 text-[11px] font-semibold">
                  <th className="px-3 py-2.5 w-12">#</th>
                  <th
                    onClick={() => setReportSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                    className="px-3 py-2.5 whitespace-nowrap cursor-pointer hover:text-amber-300 select-none"
                    title="ቀን ቅደም ተከተል ቀይር"
                  >
                    የገቡበት / Arrival {reportSortOrder === 'desc' ? '↓' : '↑'}
                  </th>
                  <th className="px-3 py-2.5">እንግዳ / Guest</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">መታወቂያ / ID No.</th>
                  <th className="px-3 py-2.5">ሆቴል እና ክፍል / Hotel & Room</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">መገኘትና መውጫ / Presence & Stay</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">ሁኔታ / Status</th>
                  <th className="px-3 py-2.5 text-right whitespace-nowrap">እርምጃ / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-normal text-slate-700">
                {paginatedReports.map((report, index) => {
                  const rowNumber = reportStartIndex + index + 1;
                  const stay = getGuestStayInfo(report);
                  const departureDisplayDate = stay.actualCheckOutDate || stay.expectedCheckOutDate;
                  const isUnreadPolice = profile?.role !== 'receptionist' && !report.isReadByPolice;
                  const isBusy = updatingStayId === report.id;
                  return (
                    <tr
                      key={report.id}
                      onClick={() => {
                        setStayActionFeedback(null);
                        setSelectedReport(report);
                        if (profile?.role !== 'receptionist') markAsRead(report.id);
                      }}
                      className={cn(
                        'cursor-pointer transition-colors',
                        stay.isOverdue
                          ? 'bg-rose-50/40 hover:bg-rose-50/75'
                          : isUnreadPolice
                            ? 'bg-amber-50/40 hover:bg-amber-50'
                            : 'hover:bg-slate-50'
                      )}
                    >
                      <td className="px-3 py-2 text-slate-400 tabular-nums">{rowNumber}</td>
                      <td className="px-3 py-2 whitespace-nowrap tabular-nums text-slate-600">
                        {stay.checkInDate
                          ? formatEthiopiaDateTime(stay.checkInDate)
                          : formatEthiopiaDateTime(report.createdAt)}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          {isUnreadPolice && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
                          <span className="font-medium text-slate-900">{report.guestName}</span>
                          {report._hasPendingWrites && (
                            <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px] font-bold">
                              በመላክ ላይ / Queued
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 tabular-nums block">
                          {report.phoneNumber || '—'}
                        </span>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-slate-600 whitespace-nowrap tabular-nums">
                        {report.idNumber || '—'}
                      </td>
                      <td className="px-3 py-2">
                        <span className="text-slate-800 font-medium">{report.hotelName}</span>
                        {report.roomNumber && (
                          <span className="text-slate-500 ml-1 tabular-nums">(ክፍል {report.roomNumber})</span>
                        )}
                        <span className="text-[11px] text-slate-400 block truncate max-w-[220px]">
                          {formatAddressSummary(report.hotelAddress)}
                        </span>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <span className={cn('inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold', stay.badgeTone)}>
                          {stay.badgeText}
                        </span>
                        {departureDisplayDate && (
                          <span className="text-[11px] text-slate-500 block mt-0.5 tabular-nums">
                            {stay.actualCheckOutDate ? 'የወጡበት: ' : 'መውጫ: '}
                            {formatEthiopiaDate(departureDisplayDate)}
                            {stay.isOverdue && stay.overdueLabel ? ` (${stay.overdueLabel})` : ''}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {(report.isWantedMatch && profile?.role !== 'receptionist') ? (
                          <span className="inline-flex items-center px-2 py-0.5 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold rounded-md">
                            Wanted / ተፈላጊ
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-medium rounded-md">
                            Clear / ሰላም
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {canManageReportStay(report) && (
                            !stay.isCheckedOut ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleCheckOutGuest(report)}
                                className={cn(
                                  'px-2.5 py-1 rounded-lg text-[11px] font-bold text-white transition cursor-pointer disabled:opacity-50 inline-flex items-center gap-1',
                                  stay.isOverdue ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-900 hover:bg-slate-800'
                                )}
                              >
                                <LogOut className="w-3 h-3" />
                                {isBusy ? '...' : 'ወጥቷል / Left'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleReactivateGuest(report)}
                                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 transition cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? '...' : 'መልስ / Active'}
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => handlePrintSingleReport(report)}
                            className="p-1.5 rounded-lg bg-white hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-300 transition cursor-pointer"
                            title="የዚህን እንግዳ ሪፖርት አትም / Print Guest Report"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredReports.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-400 text-xs">
                      <div className="space-y-3">
                        <div>
                          {(isLoadingAllReports || isTargetedSearching) && reportSearchQuery.trim()
                            ? 'በመፈለግ ላይ ነው... / Searching reports...'
                            : hasActiveReportFilters
                              ? 'በዚህ መስፈርት የተመዘገበ እንግዳ አልተገኘም / No matching guest records found'
                              : 'ምንም ሪፖርት አልተገኘም / No reports found'}
                        </div>
                        {profile?.role === 'regional_police' &&
                          reportSearchQuery.trim().length >= 2 &&
                          !allArchiveLoadedRef.current &&
                          !isLoadingAllReports &&
                          !isTargetedSearching && (
                            <button
                              type="button"
                              onClick={() => void loadAllReportsArchive()}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold cursor-pointer transition"
                            >
                              <Search className="w-3.5 h-3.5" />
                              በቆዩ መዝገቦች ውስጥ ፈልግ / Search Older Archive
                            </button>
                          )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {renderPaginationBar({
            currentPage: safeReportPage,
            totalItems: filteredReports.length,
            onPageChange: setReportPage,
            scrollTargetRef: reportsTableTopRef,
          })}
          {profile?.role === 'regional_police' && reportFeedMode === 'latest' && hasMoreReports && !reportSearchQuery.trim() && (
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <span className="text-[11px] font-medium text-slate-500">
                የቆዩ ሪፖርቶችን ለማየት «Load More» ወይም «ሁሉንም አሳይ» ይጫኑ ወይም ከላይ በስም/በቀን ይፈልጉ
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isLoadingMoreReports}
                  onClick={() => void handleLoadMoreReports()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isLoadingMoreReports && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isLoadingMoreReports ? 'በመጫን ላይ...' : 'Load More / ተጨማሪ ጫን'}
                </button>
                <button
                  type="button"
                  disabled={isLoadingAllReports}
                  onClick={() => {
                    setReportFeedMode('all');
                    setReportPage(1);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isLoadingAllReports && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  ሁሉም ሪፖርቶች / All Reports
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderSettings = () => (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tight">Account Settings / መቼት</h3>
          <p className="text-xs text-slate-500 font-medium mt-0.5">የመለያዎን መረጃ እና የይለፍ ቃል ያስተካክሉ</p>
        </div>
        <button 
          onClick={() => setIsEditingProfile(!isEditingProfile)}
          className={cn(
            "flex items-center justify-center px-5 py-2.5 rounded-xl font-extrabold text-xs transition border shadow-2xs active:scale-[0.98]",
            isEditingProfile 
              ? "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200" 
              : "bg-slate-950 text-white border-slate-800 hover:bg-slate-900 shadow-slate-950/10"
          )}
        >
          {isEditingProfile ? <X className="w-4 h-4 mr-2" /> : <Edit2 className="w-4 h-4 mr-2 text-amber-400" />}
          {isEditingProfile ? "Cancel / ሰርዝ" : "Edit Profile / መረጃ አድስ"}
        </button>
      </div>
      
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-7 space-y-7">
        <div className="flex items-center">
          <div className="w-20 h-20 bg-slate-950 rounded-2xl border-2 border-amber-500/40 flex items-center justify-center mr-6 shadow-md shrink-0">
            <UserIcon className="w-10 h-10 text-amber-400" />
          </div>
          <div>
            <h4 className="text-2xl font-black text-slate-900">{profile?.fullName}</h4>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">{profile?.email}</p>
            <span className="inline-block mt-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-800 text-xs font-black rounded-full uppercase tracking-wider">
              {profile?.role?.replace('_', ' ')}
            </span>
          </div>
        </div>

        {isEditingProfile ? (
          <div className="space-y-6 pt-6 border-t border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 uppercase">Full Name / ሙሉ ስም</label>
                <div className="relative">
                  <UserIcon className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                    value={editProfileData.fullName}
                    onChange={(e) => setEditProfileData({...editProfileData, fullName: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700 uppercase">Phone Number / ስልክ ቁጥር</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    type="tel" 
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                    value={editProfileData.phoneNumber}
                    onChange={(e) => setEditProfileData({...editProfileData, phoneNumber: e.target.value})}
                  />
                </div>
              </div>

              {profile?.role === 'receptionist' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 uppercase">Hotel Name / የሆቴሉ ስም</label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
                        value={editProfileData.hotelName}
                        onChange={(e) => setEditProfileData({...editProfileData, hotelName: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <AddressSelector
                      value={editProfileData.hotelAddress}
                      onChange={(addr) =>
                        setEditProfileData({
                          ...editProfileData,
                          hotelAddress: addr
                        })
                      }
                      theme="light"
                      requireWereda={isWeredaRequiredForAddress(editProfileData.hotelAddress)}
                      requireKebele={true}
                    />
                  </div>
                </>
              )}

              {profile?.role !== 'receptionist' && profile?.role !== 'regional_police' && (
                <div className="md:col-span-2 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">
                    Assigned Jurisdiction / የተመደቡበት የስራ አድራሻ (Managed by Regional Admin)
                  </label>
                  <p className="font-extrabold text-slate-900 text-sm">
                    {formatAddressSummary(profile?.policeJurisdiction)}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4">
              <button 
                onClick={handleUpdateProfile}
                disabled={isUploading}
                className="flex items-center px-8 py-3 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition font-black text-xs shadow-md shadow-amber-600/20 active:scale-[0.98] disabled:opacity-50"
              >
                {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes / መረጃውን አድስ
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-slate-200">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Full Name / ሙሉ ስም</label>
              <p className="font-extrabold text-slate-900 text-sm">{profile?.fullName}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Phone Number / ስልክ ቁጥር</label>
              <p className="font-extrabold text-slate-900 text-sm">{profile?.phoneNumber || 'Not provided / አልተገለጸም'}</p>
            </div>
            {profile?.role === 'receptionist' ? (
              <>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Hotel Name / የሆቴሉ ስም</label>
                  <p className="font-extrabold text-slate-900 text-sm">{profile?.hotelName}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Address / አድራሻ</label>
                  <p className="font-extrabold text-slate-900 text-sm">
                    {formatAddressSummary(profile?.hotelAddress)}
                  </p>
                </div>
              </>
            ) : (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Jurisdiction / የስራ ክልል</label>
                <p className="font-extrabold text-slate-900 text-sm">
                  {profile?.role === 'regional_police'
                    ? 'ቤኒሻንጉል ጉሙዝ ክልል (Regional)'
                    : formatAddressSummary(profile?.policeJurisdiction)}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Self-Service Password Change (Only the account owner changes their own password) */}
      {Boolean(user?.email) && (
        <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-sm space-y-5">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex items-center space-x-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-lg font-black text-slate-900">
                  የይለፍ ቃል ቀይር / Change My Password
                </h4>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  ሲስተሙ የይለፍ ቃልዎን በራሱ አይቀይርም፤ እርስዎ በፈለጉት ጊዜ ብቻ እዚህ መቀየር ይችላሉ።
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowOwnPw((prev) => !prev)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {showOwnPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showOwnPw ? 'ደብቅ' : 'አሳይ'}</span>
            </button>
          </div>

          {ownPwFeedback && (
            <div
              className={cn(
                'p-3.5 rounded-xl text-xs font-bold flex items-center gap-2',
                ownPwFeedback.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              )}
            >
              {ownPwFeedback.type === 'success' ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              )}
              <span>{ownPwFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleChangeOwnPassword} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700">
                የአሁኑ የይለፍ ቃል / Current *
              </label>
              <input
                type={showOwnPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={currentPwInput}
                onChange={(e) => setCurrentPwInput(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700">
                አዲስ የይለፍ ቃል / New *
              </label>
              <input
                type={showOwnPw ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={newOwnPwInput}
                onChange={(e) => setNewOwnPwInput(e.target.value)}
                placeholder="ቢያንስ 6 ፊደላት/ቁጥሮች"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700">
                አዲሱን ድገም / Confirm *
              </label>
              <input
                type={showOwnPw ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmOwnPwInput}
                onChange={(e) => setConfirmOwnPwInput(e.target.value)}
                placeholder="አዲሱን የይለፍ ቃል ድገም"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white text-sm font-bold"
              />
            </div>
            <div className="md:col-span-3 flex justify-end pt-2">
              <button
                type="submit"
                disabled={isUpdatingOwnPw}
                className="flex items-center px-6 py-2.5 bg-amber-600 text-white rounded-xl hover:bg-amber-700 transition font-black text-xs shadow-md shadow-amber-600/20 disabled:opacity-50 cursor-pointer"
              >
                {isUpdatingOwnPw ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Key className="w-4 h-4 mr-2" />
                )}
                {isUpdatingOwnPw ? 'በመቀየር ላይ...' : 'የይለፍ ቃሌን ቀይር / Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Regional Police Admin: Official Logo Management */}
      {profile?.role === 'regional_police' && (
        <div className="bg-white p-7 rounded-3xl border border-slate-200/90 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
                <Award className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900">የክልሉ ፖሊስ ኮሚሽን ይፋዊ ሎጎ (Official Police Logo)</h3>
                <p className="text-xs text-slate-500 font-medium">በሎጊን ገጽና በሁሉም ተጠቃሚዎች ዳሽቦርድ ላይ የሚታየውን ይፋዊ ሎጎ ያስተዳድሩ</p>
              </div>
            </div>
            {config.logoUrl && (
              <span className="px-3.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full flex items-center">
                <Check className="w-3.5 h-3.5 mr-1" />
                ሎጎ ተጭኗል (Active)
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            {/* Logo Preview */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
              <div className="w-32 h-32 rounded-2xl bg-white shadow-sm border border-slate-200 flex items-center justify-center overflow-hidden p-2 relative group">
                {isSafeImageSrc(config.logoUrl) ? (
                  <img
                    src={config.logoUrl!}
                    alt="Official Logo"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="text-center p-2">
                    <Shield className="w-12 h-12 text-amber-500/40 mx-auto mb-1" />
                    <span className="text-[11px] text-slate-400 font-bold">ሎጎ አልተመረጠም</span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-slate-400 font-bold mt-3 text-center">
                የአሁኑ ይፋዊ ሎጎ እይታ (Preview)
              </p>
            </div>

            {/* Upload Controls */}
            <div className="md:col-span-2 space-y-4">
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4.5">
                <h4 className="text-xs font-black text-amber-950 uppercase tracking-wider mb-1 flex items-center">
                  <Sparkles className="w-4 h-4 mr-1.5 text-amber-600" />
                  የሎጎ አጠቃቀም መመሪያ
                </h4>
                <p className="text-xs text-amber-900 leading-relaxed font-medium">
                  ሎጎውን ከስልክዎ ወይም ከኮምፒውተርዎ ጋለሪ መርጠው ያስገቡ። ሲስተሙ ያስገቡትን ፎቶ ምንም ሳይቀይርና ጥራቱን ሳይቀንስ በሎጊን ገጽ የላይኛው ራስጌ፣ በዳሽቦርድ ሳይድባር እና በሚታተሙ የእንግዳ ሪፖርቶች ላይ በይፋ ያሳያል።
                </p>
              </div>

              {logoSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-extrabold flex items-center">
                  <Check className="w-4 h-4 mr-2 text-emerald-600" />
                  የኮሚሽኑ ይፋዊ ሎጎ በተሳካ ሁኔታ ተጭኖ በሲስተሙ ተዘርግቷል!
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center px-5 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black cursor-pointer transition shadow-md shadow-amber-600/20 active:scale-[0.98] disabled:opacity-50">
                  {logoUploading ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4 mr-2" />
                  )}
                  <span>{logoUploading ? "በመጫን ላይ..." : "ሎጎ ከጋለሪ ምረጥ / Choose from Gallery"}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleLogoUpload}
                    disabled={logoUploading}
                    className="hidden"
                  />
                </label>

                {config.logoUrl && (
                  <button
                    onClick={handleRemoveLogo}
                    disabled={logoUploading}
                    className="px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-black transition border border-rose-200 active:scale-[0.98]"
                  >
                    ሎጎ አስወግድ (Remove)
                  </button>
                )}
              </div>
              <p className="text-[10px] text-slate-400 font-bold">የሚደገፉ ፎርማቶች: PNG, JPG, JPEG, WebP (ከፍተኛ ጥራት ያለው የኮሚሽኑን አርማ ይጠቀሙ)</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderManual = () => (
    <div className="max-w-4xl space-y-8 pb-12">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="bg-slate-950 p-6 sm:p-8 text-white border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-black rounded-full uppercase tracking-wider mb-3 inline-block">
              Official System Guide
            </span>
            <h3 className="text-2xl sm:text-3xl font-black mb-2 text-white">System Manual / የሲስተሙ መመሪያ</h3>
            <p className="text-amber-400 font-bold text-sm">ቤጉ እንግዳ | Begu Engeda - Police Guest Monitoring System</p>
          </div>
          <button
            type="button"
            onClick={() => selectTab('docs')}
            className="flex items-center justify-center px-5 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 rounded-2xl font-black text-xs sm:text-sm shadow-lg transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Presentation className="w-4 h-4 mr-2" />
            ሙሉ ሰነድ (PPT & PDF) ክፈት
          </button>
        </div>
        
        <div className="p-8 space-y-10">
          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">01</span>
              መግቢያ (Introduction)
            </h4>
            <p className="text-slate-600 leading-relaxed font-medium">
              "ቤጉ እንግዳ" በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን የቴክኖሎጂ ማስፋፊያ ማዕከል የበለፀገ ሲስተም ሲሆን፣ በክልሉ ውስጥ ባሉ ሆቴሎችና የእንግዳ ማረፊያዎች የሚስተናገዱ እንግዶችን መረጃ በዘመናዊና በዲጂታል መንገድ ለመመዝገብና ለፖሊስ ሪፖርት ለማድረግ የሚያስችል መተግበሪያ ነው።
            </p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">02</span>
              አላማ (Objective)
            </h4>
            <p className="text-slate-600 leading-relaxed font-medium">
              የሲስተሙ ዋና አላማ በክልሉ የሚንቀሳቀሱ እንግዶችን መረጃ በአንድ ማዕከል በመሰብሰብ፣ የክልሉን ሰላምና ደህንነት ይበልጥ ማጠናከርና የወንጀል መከላከል ስራን በቴክኖሎጂ የታገዘ ማድረግ ነው።
            </p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">03</span>
              ግብ (Goal)
            </h4>
            <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4 font-medium">
              <li>በክልሉ ያሉ ሆቴሎች በሙሉ የእንግዳ ምዝገባን በዲጂታል መንገድ እንዲያከናውኑ ማድረግ።</li>
              <li>የመረጃ ልውውጥን ፍጥነትና ጥራት ማሳደግ።</li>
              <li>ተፈላጊ ወንጀለኞችን በቅጽበት መለየት የሚያስችል አሰራር መዘርጋት።</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">04</span>
              መነሻ ሁኔታ (Background)
            </h4>
            <p className="text-slate-600 leading-relaxed font-medium">
              ቀደም ሲል የነበረው የእንግዶች ምዝገባ በወረቀት (Guest Book) የሚከናወን በመሆኑ፣ መረጃው ለፖሊስ በወቅቱ የማይደርስ፣ ለስህተት የተጋለጠ፣ እና ተፈላጊ ወንጀለኞችን ለመለየት አዳጋች የነበረ በመሆኑ ይህ ሲስተም እንዲበለፅግ ሆኗል።
            </p>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">05</span>
              አጠቃቀሙ (Usage)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                <h5 className="font-extrabold text-slate-900 mb-2">ሆቴሎች</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">የእንግዳውን ስም፣ ስልክ፣ አድራሻ (ወረዳን ጨምሮ) እና የመታወቂያ ፎቶ በሲስተሙ ላይ ይመዘግባሉ።</p>
              </div>
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                <h5 className="font-extrabold text-slate-900 mb-2">ወረዳ ፖሊስ</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">በወረዳው ስር ያሉ ሆቴሎች የላኩትን የእንግዳ መረጃ በቀጥታ ይከታተላል።</p>
              </div>
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
                <h5 className="font-extrabold text-slate-900 mb-2">ክልል/ዞን ፖሊስ</h5>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">በየደረጃው ሆኖ ወደ ክልሉ/ዞኑ የገቡ እንግዶችን መረጃ በበላይነት ይከታተላል።</p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">06</span>
              አሰራሩ (Procedure)
            </h4>
            <div className="space-y-3 text-slate-700 font-medium text-sm">
              <div className="flex items-start p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-7 h-7 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 shrink-0 text-xs shadow-2xs">1</div>
                <p className="mt-0.5">እንግዳው ሆቴል ሲደርስ ሪሴፕሽኑ የወረዳ አድራሻን ጨምሮ መረጃውን በሲስተሙ ላይ ይሞላል።</p>
              </div>
              <div className="flex items-start p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-7 h-7 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 shrink-0 text-xs shadow-2xs">2</div>
                <p className="mt-0.5">ሲስተሙ መረጃውን ከተፈላጊዎች መዝገብ ጋር በራሱ ያመሳክራል።</p>
              </div>
              <div className="flex items-start p-3 bg-slate-50 rounded-2xl border border-slate-200/80">
                <div className="w-7 h-7 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 shrink-0 text-xs shadow-2xs">3</div>
                <p className="mt-0.5">መረጃው በሞላው አድራሻ (ወረዳ) መሰረት ለሚመለከተው የወረዳ ፖሊስ እና ለበላይ አካላት ወዲያውኑ ይደርሳል።</p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">07</span>
              ጥቅሙ (Benefits)
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { t: 'ፈጣን መረጃ', d: 'መረጃው በሰከንዶች ውስጥ ይደርሳል' },
                { t: 'ደህንነት', d: 'ተፈላጊዎችን ወዲያውኑ ይለያል' },
                { t: 'ወጪ መቀነስ', d: 'ወረቀትና ጉልበት ይቆጥባል' },
                { t: 'ትክክለኛነት', d: 'የተሟላ የመረጃ ክምችት ይፈጥራል' }
              ].map(item => (
                <div key={item.t} className="text-center p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <div className="font-black text-amber-700 text-sm mb-1">{item.t}</div>
                  <div className="text-xs text-slate-500 font-medium">{item.d}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">08</span>
              የሚያስፈልገው (Requirements)
            </h4>
            <div className="flex flex-wrap gap-2.5">
              {['ስማርት ስልክ', 'ኮምፒውተር', 'ኢንተርኔት', 'የመረጃ ባለሙያ', 'የወረዳ ፖሊስ ኃይል'].map(tag => (
                <span key={tag} className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-800 rounded-xl text-xs font-black">
                  {tag}
                </span>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="text-xl font-black text-slate-900 flex items-center">
              <span className="w-8 h-8 bg-amber-500 text-slate-950 font-black rounded-xl flex items-center justify-center mr-3 text-sm shadow-sm">09</span>
              የሚመለከታቸው አካላት (Stakeholders)
            </h4>
            <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4 font-medium">
              <li>የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን</li>
              <li>የዞን፣ የከተማ እና የወረዳ ፖሊስ መምሪያዎች</li>
              <li>በክልሉ ያሉ ሆቴሎች፣ ሎጆችና የእንግዳ ማረፊያዎች</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );

  const [editingWantedId, setEditingWantedId] = useState<string | null>(null);
  const [wantedFormData, setWantedFormData] = useState({
    fullName: '',
    description: '',
    photoUrl: ''
  });

  const handleAddWanted = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingWantedId) {
        const updatedAt = new Date().toISOString();
        await updateDoc(doc(db, 'wanted_persons', editingWantedId), {
          ...wantedFormData,
          updatedAt,
        });
        setWantedPersons((prev) => {
          const next = prev.map((w) =>
            w.id === editingWantedId ? { ...w, ...wantedFormData, updatedAt } : w
          );
          void saveCachedCollectionSnapshot('wanted_persons', next);
          return next;
        });
      } else {
        const createdAt = new Date().toISOString();
        const createdRef = await addDoc(collection(db, 'wanted_persons'), {
          ...wantedFormData,
          postedBy: user?.uid,
          createdAt,
        });
        setWantedPersons((prev) => {
          const next = [
            { id: createdRef.id, ...wantedFormData, postedBy: user?.uid, createdAt },
            ...prev,
          ];
          void saveCachedCollectionSnapshot('wanted_persons', next);
          return next;
        });
      }
      closeTopOverlay('showWantedModal', () => setShowWantedModal(false));
      setEditingWantedId(null);
      setWantedFormData({ fullName: '', description: '', photoUrl: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWanted = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this wanted person? / ይህንን ተፈላጊ ሰው ለማጥፋት እርግጠኛ ነዎት?')) return;
    try {
      await deleteDoc(doc(db, 'wanted_persons', id));
      setWantedPersons((prev) => {
        const next = prev.filter((w) => w.id !== id);
        void saveCachedCollectionSnapshot('wanted_persons', next);
        return next;
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleRegisterPolice = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserRegisterError(null);
    try {
      setIsUploading(true);

      const cleanFullName = userFormData.fullName.trim().slice(0, 100);
      const cleanPhone = userFormData.phoneNumber.trim().slice(0, 30);
      const rawUsername = userFormData.username.trim().toLowerCase().replace(/\s+/g, '_');
      const cleanUsername = rawUsername.replace(/[^a-z0-9._-]/g, '').slice(0, 60);
      const rawEmail = userFormData.email.trim().toLowerCase();

      if (!cleanFullName) {
        setUserRegisterError('እባክዎ የፖሊስ አባሉን ሙሉ ስም ያስገቡ! / Please enter full name.');
        return;
      }

      if (!cleanUsername || cleanUsername.length < 2) {
        setUserRegisterError(
          'እባክዎ ዩዘርኔም በእንግሊዝኛ ፊደላትና ቁጥሮች (a-z, 0-9, _, ., - — ቢያንስ 2 ፊደል) ያስገቡ! / Username must use English letters or digits.'
        );
        return;
      }

      if (rawUsername && cleanUsername !== rawUsername) {
        setUserRegisterError(
          'ዩዘርኔም ውስጥ የማይፈቀዱ ምልክቶች ወይም የአማርኛ ፊደላት አሉ። እባክዎ የእንግሊዝኛ ፊደላት፣ ቁጥሮች፣ _ ፣ . ወይም - ብቻ ይጠቀሙ (ለምሳሌ: assosa_k1)።'
        );
        return;
      }

      const finalEmail = rawEmail || `${cleanUsername}@bgpolice.et`;
      if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(finalEmail)) {
        setUserRegisterError('እባክዎ ትክክለኛ ኢሜል ያስገቡ! / Please enter a valid email address.');
        return;
      }

      const cleanPassword = userFormData.password.trim();
      if (cleanPassword.length < 6) {
        setUserRegisterError('የይለፍ ቃል ቢያንስ 6 ፊደላት/ቁጥሮች መሆን አለበት! / Password must be at least 6 characters.');
        return;
      }

      const jur = userFormData.jurisdiction;
      const isZoneType = jur.locationType === 'zone';
      const isCityOrZoneLevel = userFormData.role === 'city_police' || userFormData.role === 'zone_police';
      const isWeredaLevel = userFormData.role === 'wereda_police';
      const isKebeleLevel = userFormData.role === 'kebele_police';
      const normalizedKebele = canonicalizeKebeleInput(jur.kebele);

      if (!isZoneType && !jur.city.trim()) {
        setUserRegisterError('እባክዎ ከተማ አስተዳደር ይምረጡ! / Please select a City Administration.');
        return;
      }

      if (isZoneType && !jur.zone.trim()) {
        setUserRegisterError('እባክዎ ዞን ይምረጡ! / Please select a Zone.');
        return;
      }

      if (isWeredaLevel && !jur.wereda.trim()) {
        setUserRegisterError('እባክዎ የወረዳ ፖሊስ የሚቆጣጠረውን ወረዳ ይምረጡ ወይም ይጻፉ! / Please select or enter the Wereda.');
        return;
      }

      if (isKebeleLevel && isWeredaRequiredForAddress(jur) && !jur.wereda.trim()) {
        setUserRegisterError('እባክዎ የቀበሌ ፖሊስ የሚገኝበትን ወረዳ ይምረጡ! / Please select the Wereda.');
        return;
      }

      if (isKebeleLevel && !normalizedKebele) {
        setUserRegisterError('እባክዎ የቀበሌ ፖሊስ የሚቆጣጠረውን ቀበሌ ይምረጡ ወይም ይጻፉ! / Please select or enter the Kebele.');
        return;
      }

      const cleanJurisdiction: StructuredAddress = {
        region: REGION_NAME,
        locationType: jur.locationType || (isZoneType ? 'zone' : 'city_admin'),
        zone: isZoneType ? jur.zone.trim() : '',
        city: !isZoneType ? jur.city.trim() : '',
        wereda: isCityOrZoneLevel ? '' : jur.wereda.trim(),
        kebele: isKebeleLevel ? normalizedKebele : '',
      };

      const existingInUsers = allUsers.some(
        (u: any) =>
          (u.email || '').toLowerCase() === finalEmail ||
          (cleanUsername && (u.username || '').toLowerCase() === cleanUsername)
      );
      if (existingInUsers) {
        setUserRegisterError('በዚህ ዩዘርኔም ወይም ኢሜል የተመዘገበ ተጠቃሚ ቀድሞም አለ! / A user with this username or email already exists!');
        return;
      }

      const usernameDocSnap = await getDoc(doc(db, 'usernames', cleanUsername));
      if (usernameDocSnap.exists()) {
        const mappedUid = usernameDocSnap.data()?.uid;
        if (mappedUid && allUsers.some((u: any) => u.id === mappedUid || u.uid === mappedUid)) {
          setUserRegisterError('ይህ ዩዘርኔም በሌላ ተጠቃሚ ተይዟል! እባክዎ ሌላ ዩዘርኔም ይምረጡ።');
          return;
        }
      }

      // Create the officer's Firebase Auth account via secondary Auth instance
      // so the Admin stays signed in and the officer can log in right away with username/email + password.
      const secondaryAuth = getSecondaryAuth();
      const nowIso = new Date().toISOString();
      let newUid = '';

      try {
        try {
          const cred = await createUserWithEmailAndPassword(secondaryAuth, finalEmail, cleanPassword);
          newUid = cred.user.uid;
        } catch (authErr: any) {
          if (authErr?.code === 'auth/email-already-in-use') {
            // Recover orphaned Auth account if its previous Firestore write failed and same password matches
            try {
              const existingCred = await signInWithEmailAndPassword(secondaryAuth, finalEmail, cleanPassword);
              newUid = existingCred.user.uid;
            } catch {
              setUserRegisterError(
                'ይህ ኢሜል ወይም ዩዘርኔም በሲስተሙ ውስጥ ቀድሞ ተመዝግቧል! እባክዎ ሌላ ዩዘርኔም ወይም ኢሜል ይጠቀሙ።'
              );
              return;
            }
          } else {
            throw authErr;
          }
        }
      } finally {
        await firebaseSignOut(secondaryAuth).catch(() => {});
      }

      if (!newUid) {
        setUserRegisterError('የተጠቃሚ መለያ መፍጠር አልተቻለም። እባክዎ እንደገና ይሞክሩ።');
        return;
      }

      const userDocPayload: Record<string, any> = {
        uid: newUid,
        username: cleanUsername,
        fullName: cleanFullName,
        email: finalEmail,
        phoneNumber: cleanPhone,
        role: userFormData.role,
        policeJurisdiction: cleanJurisdiction,
        password: cleanPassword,
        initialPassword: cleanPassword,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'users', newUid), userDocPayload);
      batch.set(doc(db, 'usernames', cleanUsername), {
        email: finalEmail,
        uid: newUid,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      batch.set(doc(db, 'police_contacts', newUid), {
        uid: newUid,
        fullName: cleanFullName,
        phoneNumber: cleanPhone,
        role: userFormData.role,
        policeJurisdiction: cleanJurisdiction,
        updatedAt: nowIso,
      });
      await batch.commit();

      const newUserEntry = { id: newUid, ...userDocPayload };
      const nextUsersSnapshotScope = buildReportScopeKey(user?.uid, profile);
      setAllUsers((prev) => {
        const next = [newUserEntry, ...prev.filter((u) => u.id !== newUid)];
        void saveCachedUsersSnapshot(nextUsersSnapshotScope, next);
        return next;
      });
      setPoliceUsers((prev) => [newUserEntry, ...prev.filter((u) => u.id !== newUid)]);
      setPoliceContacts((prev) => {
        const next = [
          {
            id: newUid,
            uid: newUid,
            fullName: cleanFullName,
            phoneNumber: cleanPhone,
            role: userFormData.role,
            policeJurisdiction: cleanJurisdiction,
            updatedAt: nowIso,
          },
          ...prev.filter((c) => c.id !== newUid && c.uid !== newUid),
        ];
        void saveCachedCollectionSnapshot('police_contacts', next);
        return next;
      });

      const matchingPreReg = preRegisteredList.find(
        (p) => (p.email || '').toLowerCase() === finalEmail
      );
      if (matchingPreReg?.id) {
        await deleteDoc(doc(db, 'pre_registered_users', matchingPreReg.id)).catch(() => {});
        setPreRegisteredList((prev) => {
          const next = prev.filter((p) => p.id !== matchingPreReg.id);
          void saveCachedCollectionSnapshot('pre_registered_users', next);
          return next;
        });
      }

      setRecentlyCreatedOfficer(userDocPayload);
      closeTopOverlay('showUserModal', () => setShowUserModal(false));
      setUserRegisterError(null);
      setUserFormData({
        fullName: '',
        username: '',
        phoneNumber: '',
        email: '',
        password: '',
        role: 'city_police',
        jurisdiction: {
          region: REGION_NAME,
          locationType: 'city_admin',
          zone: '',
          city: 'አሶሳ ከተማ',
          wereda: '',
          kebele: '',
        },
      });
    } catch (err: any) {
      console.error('handleRegisterPolice error:', err);
      setUserRegisterError('ተጠቃሚውን መመዝገብ አልተቻለም: ' + (err?.message || 'Error'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleCopyPassword = (pw: string, id?: string) => {
    if (!pw) {
      alert("ምንም የተመዘገበ የይለፍ ቃል የለም! / No password found!");
      return;
    }
    navigator.clipboard.writeText(pw);
    if (id) {
      setCopiedField(`pw-${id}`);
      setTimeout(() => setCopiedField(null), 2500);
    } else {
      setCopiedPassword(true);
      setTimeout(() => setCopiedPassword(false), 2500);
    }
  };

  const handleCopyEmail = (email: string, id?: string) => {
    if (!email) return;
    navigator.clipboard.writeText(email);
    if (id) {
      setCopiedField(`email-${id}`);
      setTimeout(() => setCopiedField(null), 2500);
    }
  };

  const generateShareMessage = (u: any) => {
    const isHotel = u.role === 'receptionist';
    const roleTitle = isHotel 
      ? `የሆቴል/ማረፊያ ሪሴፕሽን (${u.hotelName || u.fullName})` 
      : `የፖሊስ አባል (${u.role?.replace('_', ' ') || 'Police'})`;
    const loc = isHotel
      ? formatAddressSummary(u.hotelAddress)
      : formatAddressSummary(u.policeJurisdiction || u.jurisdiction);
    const pw = u.password || u.initialPassword || '(የይለፍ ቃል አልተገኘም)';

    return `👮‍♂️ የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን
የእንግዶችና ተፈላጊዎች መቆጣጠሪያ ሲስተም
━━━━━━━━━━━━━━━━━━━━
👤 ስም: ${u.fullName}
🏢 ድርሻ/ተቋም: ${roleTitle}
📍 አድራሻ/ክልል: ${loc}
📞 ስልክ: ${u.phoneNumber || 'N/A'}
🌐 መግቢያ ድረ-ገጽ: ${window.location.origin}
${u.username ? `🆔 ዩዘርኔም (Username): ${u.username}\n` : ''}📧 መለያ (Email): ${u.email}
🔑 የይለፍ ቃል (Password): ${pw}
━━━━━━━━━━━━━━━━━━━━
⚠️ ማሳሰቢያ፡ ይህንን መረጃ ተጠቅመው ወደ ሲስተሙ በመግባት ስራዎን ማከናወን ይችላሉ።`;
  };

  const handleCopyFormattedMessage = (u: any, id?: string) => {
    const text = generateShareMessage(u);
    navigator.clipboard.writeText(text);
    if (id) {
      setCopiedField(`msg-${id}`);
      setTimeout(() => setCopiedField(null), 3000);
    } else {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 3000);
    }
  };

  const handleSendPasswordResetLink = async (targetUser: any) => {
    const email = String(targetUser?.email || '').trim().toLowerCase();
    if (!email || email.endsWith('@bgpolice.et') || !email.includes('@')) {
      setHotelEditFeedback({
        type: 'error',
        text: 'ይህ መለያ እውነተኛ ኢሜል ስለሌለው የማስተካከያ ሊንክ መላክ አይቻልም፤ ተጠቃሚው ራሱ ከመቼት (Settings) ውስጥ መቀየር ይችላል።',
      });
      return;
    }
    try {
      setIsSendingResetEmail(true);
      setHotelEditFeedback(null);
      await sendPasswordResetEmail(auth, email);
      setHotelEditFeedback({
        type: 'success',
        text: `የይለፍ ቃል ማስተካከያ ሊንክ ወደ ${email} ተልኳል! ተጠቃሚው ራሱ አዲስ የይለፍ ቃል መምረጥ ይችላል።`,
      });
    } catch (err: any) {
      setHotelEditFeedback({
        type: 'error',
        text: 'ሊንኩን መላክ አልተቻለም: ' + (err?.message || 'Error'),
      });
    } finally {
      setIsSendingResetEmail(false);
    }
  };

  const handleUpdateUserPassword = async (targetUser: any, newPass: string, explicitOldPass?: string) => {
    if (profile?.role !== 'regional_police') {
      setHotelEditFeedback({
        type: 'error',
        text: 'የይለፍ ቃል ማስተካከል የሚችለው የክልሉ ፖሊስ አድሚን ብቻ ነው! / Only Regional Admin can update passwords.',
      });
      return;
    }
    const cleanPass = String(newPass || '').trim();
    if (cleanPass.length < 6 || cleanPass.length > 128) {
      setHotelEditFeedback({
        type: 'error',
        text: 'የይለፍ ቃል ከ6 እስከ 128 ፊደላት/ቁጥሮች መሆን አለበት! / Password must be 6–128 characters!',
      });
      return;
    }
    try {
      setIsUpdatingPassword(true);
      setHotelEditFeedback(null);
      const updatedAt = new Date().toISOString();

      if (targetUser.isPreRegistered) {
        await updateDoc(doc(db, 'pre_registered_users', targetUser.id), {
          password: cleanPass,
          initialPassword: cleanPass
        });
        setPreRegisteredList((prev) => {
          const next = prev.map((p) =>
            p.id === targetUser.id ? { ...p, password: cleanPass, initialPassword: cleanPass } : p
          );
          void saveCachedCollectionSnapshot('pre_registered_users', next);
          return next;
        });
        setSelectedHotelCredentials((prev: any) => prev ? { ...prev, password: cleanPass, initialPassword: cleanPass } : null);
        setHotelEditForm((prev) => ({ ...prev, password: cleanPass }));
        setHotelEditFeedback({
          type: 'success',
          text: 'የቅድመ-ምዝገባ የይለፍ ቃል በተሳካ ሁኔታ ተቀይሯል!',
        });
        setEditingPasswordMode(false);
        setNewPasswordInput('');
        setOldPasswordInput('');
        setNeedsOldPasswordPrompt(false);
        return;
      }

      // Actually update the user's real Firebase Auth password using in-memory secondaryAuth
      // so the Admin stays logged in and the hotel can log in immediately with the new password.
      const loginEmail = String(targetUser.email || '').trim().toLowerCase();
      if (!loginEmail || !loginEmail.includes('@')) {
        setHotelEditFeedback({
          type: 'error',
          text: 'የተጠቃሚው መግቢያ ኢሜል ትክክል ስላልሆነ የይለፍ ቃሉን መቀየር አልተቻለም።',
        });
        return;
      }

      const candidateOldPasswords = Array.from(
        new Set(
          [
            explicitOldPass,
            targetUser.password,
            targetUser.initialPassword,
          ]
            .map((p) => (typeof p === 'string' ? p.trim() : ''))
            .filter((p) => p.length > 0)
        )
      );

      if (candidateOldPasswords.length === 0) {
        setNeedsOldPasswordPrompt(true);
        setHotelEditFeedback({
          type: 'error',
          text: 'የቀድሞው የይለፍ ቃል በመዝገቡ ውስጥ ስላልተገኘ ከታች «የቀድሞው የይለፍ ቃል» የሚለውን ይሙሉ ወይም በኢሜል ማስተካከያ ሊንክ ይላኩ።',
        });
        return;
      }

      const secondaryAuth = getSecondaryAuth();
      let authUpdated = false;
      let alreadyMatchesNewPassword = false;
      let lastAuthErrCode = '';

      try {
        for (const candidate of candidateOldPasswords) {
          try {
            const cred = await signInWithEmailAndPassword(secondaryAuth, loginEmail, candidate);
            if (candidate === cleanPass) {
              alreadyMatchesNewPassword = true;
            } else {
              await updatePassword(cred.user, cleanPass);
            }
            authUpdated = true;
            break;
          } catch (authErr: any) {
            const code = String(authErr?.code || '');
            lastAuthErrCode = code;
            if (
              code === 'auth/too-many-requests' ||
              code === 'auth/network-request-failed' ||
              code === 'auth/weak-password'
            ) {
              throw authErr;
            }
          }
        }

        // Also check if Firebase Auth already accepts the target newPass directly (e.g., synced earlier)
        if (!authUpdated && !candidateOldPasswords.includes(cleanPass)) {
          try {
            await signInWithEmailAndPassword(secondaryAuth, loginEmail, cleanPass);
            authUpdated = true;
            alreadyMatchesNewPassword = true;
          } catch {
            // Keep previous lastAuthErrCode
          }
        }
      } finally {
        await firebaseSignOut(secondaryAuth).catch(() => {});
      }

      if (!authUpdated) {
        setNeedsOldPasswordPrompt(true);
        if (lastAuthErrCode === 'auth/user-not-found') {
          setHotelEditFeedback({
            type: 'error',
            text: `«${loginEmail}» የሚል መለያ በFirebase Auth ላይ አልተገኘም። እባክዎ የመግቢያ ኢሜሉን ያረጋግጡ።`,
          });
        } else {
          setHotelEditFeedback({
            type: 'error',
            text: 'የቀድሞው የመግቢያ (Auth) የይለፍ ቃል ስላልተዛመደ አልተቀየረም። ሆቴሉ ቀድሞ ይገባበት የነበረውን ቃል ከታች ያስገቡና «አስቀምጥ» ይጫኑ፤ ወይም «የማስተካከያ ሊንክ ላክ» ይጠቀሙ።',
          });
        }
        return;
      }

      await updateDoc(doc(db, 'users', targetUser.id), {
        password: cleanPass,
        initialPassword: cleanPass,
        updatedAt
      });
      const nextUsersScope = buildReportScopeKey(user?.uid, profile);
      setAllUsers((prev) => {
        const next = prev.map((u) =>
          u.id === targetUser.id ? { ...u, password: cleanPass, initialPassword: cleanPass, updatedAt } : u
        );
        void saveCachedUsersSnapshot(nextUsersScope, next);
        return next;
      });
      setPoliceUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id ? { ...u, password: cleanPass, initialPassword: cleanPass, updatedAt } : u
        )
      );
      setSelectedHotelCredentials((prev: any) => prev ? { ...prev, password: cleanPass, initialPassword: cleanPass } : null);
      setHotelEditForm((prev) => ({ ...prev, password: cleanPass }));
      setHotelEditFeedback({
        type: 'success',
        text: alreadyMatchesNewPassword
          ? 'ይህ የይለፍ ቃል አስቀድሞ በመግቢያው (Auth) ላይ እየሰራ ነው፤ መዝገቡም ተመሳስሏል!'
          : 'የይለፍ ቃሉ በተሳካ ሁኔታ ተቀይሯል! ተጠቃሚው ወዲያውኑ በአዲሱ የይለፍ ቃል መግባት ይችላል።',
      });
      setEditingPasswordMode(false);
      setNewPasswordInput('');
      setOldPasswordInput('');
      setNeedsOldPasswordPrompt(false);
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/too-many-requests') {
        setHotelEditFeedback({
          type: 'error',
          text: 'ብዙ ሙከራ ተደርጓል። እባክዎ ጥቂት ደቂቃ ቆይተው እንደገና ይሞክሩ።',
        });
      } else if (code === 'auth/weak-password') {
        setHotelEditFeedback({
          type: 'error',
          text: 'የይለፍ ቃሉ በጣም ቀላል ነው። እባክዎ ጠንካራ (ቢያንስ 6 ፊደላት) ይምረጡ።',
        });
      } else if (code === 'auth/network-request-failed') {
        setHotelEditFeedback({
          type: 'error',
          text: 'የኢንተርኔት ግንኙነት ተቋርጧል። እባክዎ ኔትወርክዎን አረጋግጠው እንደገና ይሞክሩ።',
        });
      } else {
        setHotelEditFeedback({
          type: 'error',
          text: 'የይለፍ ቃል መቀየር አልተቻለም: ' + (err?.message || 'Error'),
        });
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleUpdateHotelDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHotelCredentials) return;
    if (profile?.role !== 'regional_police') {
      setHotelEditFeedback({
        type: 'error',
        text: 'የሆቴል መረጃና ዩዘርኔም መቀየር የሚችለው የክልሉ ፖሊስ አድሚን ብቻ ነው! / Only Regional Admin can edit credentials.',
      });
      return;
    }

    const targetUser = selectedHotelCredentials;
    const isReceptionistTarget = targetUser.role === 'receptionist';
    const cleanHotelName = hotelEditForm.hotelName.trim();
    const cleanFullName = hotelEditForm.fullName.trim();
    const cleanPhone = hotelEditForm.phoneNumber.trim();
    // For existing Firebase Auth accounts, preserve the real Auth login email so username login never breaks.
    const cleanEmail = targetUser.isPreRegistered
      ? hotelEditForm.email.trim().toLowerCase()
      : String(targetUser.email || hotelEditForm.email || '').trim().toLowerCase();
    const rawUsername = hotelEditForm.username.trim().toLowerCase().replace(/\s+/g, '_');

    if (isReceptionistTarget && !cleanHotelName) {
      setHotelEditFeedback({ type: 'error', text: 'እባክዎ የሆቴሉን ስም ያስገቡ / Hotel name is required.' });
      return;
    }
    if (!cleanFullName) {
      setHotelEditFeedback({ type: 'error', text: 'እባክዎ የኃላፊውን ስም ያስገቡ / Full name is required.' });
      return;
    }
    if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(cleanEmail)) {
      setHotelEditFeedback({ type: 'error', text: 'እባክዎ ትክክለኛ ኢሜል ያስገቡ / Please enter a valid email.' });
      return;
    }
    if (rawUsername && !/^[a-z0-9._-]{2,60}$/.test(rawUsername)) {
      setHotelEditFeedback({
        type: 'error',
        text: 'ዩዘርኔም ከ2–60 የእንግሊዝኛ ፊደላት/ቁጥሮች (a-z, 0-9, . _ -) ብቻ መሆን አለበት! / Username must use ASCII letters, numbers, dot, underscore, or hyphen.',
      });
      return;
    }
    const cleanUsername = rawUsername;

    const targetUid = targetUser.uid || targetUser.id;
    if (cleanUsername) {
      const duplicate = allUsers.some(
        (u: any) =>
          u.id !== targetUser.id &&
          (u.username || '').trim().toLowerCase() === cleanUsername
      );
      if (duplicate) {
        setHotelEditFeedback({
          type: 'error',
          text: 'ይህ ዩዘርኔም ቀድሞም በሌላ ተጠቃሚ ተይዟል! እባክዎ ሌላ ይምረጡ። / Username already in use.',
        });
        return;
      }
      if (!targetUser.isPreRegistered) {
        try {
          const existingMappingSnap = await getDoc(doc(db, 'usernames', cleanUsername));
          if (
            existingMappingSnap.exists() &&
            existingMappingSnap.data()?.uid &&
            existingMappingSnap.data()?.uid !== targetUid
          ) {
            setHotelEditFeedback({
              type: 'error',
              text: 'ይህ ዩዘርኔም ቀድሞም በሌላ ተጠቃሚ ተይዟል! እባክዎ ሌላ ይምረጡ። / Username already reserved.',
            });
            return;
          }
        } catch {
          // If rule check/network prevents pre-check, setDoc below will report exact error
        }
      }
    }

    const isPoliceTarget = ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(
      targetUser.role
    );
    let normalizedAddress: StructuredAddress | undefined;
    if (isReceptionistTarget || isPoliceTarget) {
      const ha = hotelEditForm.hotelAddress;
      const isZoneAddr = ha.locationType === 'zone';
      const isCityOrZonePolice =
        targetUser.role === 'city_police' || targetUser.role === 'zone_police';
      const isWeredaPolice = targetUser.role === 'wereda_police';
      const isKebelePolice = targetUser.role === 'kebele_police';
      if (!isZoneAddr && !ha.city.trim()) {
        setHotelEditFeedback({ type: 'error', text: 'እባክዎ ከተማ አስተዳደር ይምረጡ / Please select a City Administration.' });
        return;
      }
      if (isZoneAddr && !ha.zone.trim()) {
        setHotelEditFeedback({ type: 'error', text: 'እባክዎ ዞን ይምረጡ / Please select a Zone.' });
        return;
      }
      if (
        (isReceptionistTarget || isWeredaPolice || isKebelePolice) &&
        isWeredaRequiredForAddress(ha) &&
        !ha.wereda.trim()
      ) {
        setHotelEditFeedback({ type: 'error', text: 'እባክዎ ወረዳውን ይምረጡ ወይም ይጻፉ / Please enter Wereda.' });
        return;
      }
      const normalizedKebele = canonicalizeKebeleInput(ha.kebele);
      if ((isReceptionistTarget || isKebelePolice) && !normalizedKebele) {
        setHotelEditFeedback({ type: 'error', text: 'እባክዎ ቀበሌውን ይምረጡ ወይም ይጻፉ / Please enter Kebele.' });
        return;
      }
      normalizedAddress = {
        region: REGION_NAME,
        locationType: ha.locationType || (isZoneAddr ? 'zone' : 'city_admin'),
        zone: isZoneAddr ? ha.zone.trim() : '',
        city: !isZoneAddr ? ha.city.trim() : '',
        wereda: isCityOrZonePolice ? '' : ha.wereda.trim(),
        kebele: isReceptionistTarget || isKebelePolice ? normalizedKebele : '',
      };
    }

    try {
      setIsSavingHotelDetails(true);
      setHotelEditFeedback(null);
      const nowIso = new Date().toISOString();
      const updatePayload: Record<string, any> = {
        fullName: cleanFullName,
        phoneNumber: cleanPhone,
        email: cleanEmail,
        username: cleanUsername,
        updatedAt: nowIso,
      };
      // Intentionally never modify password or initialPassword when editing user details.
      if (isReceptionistTarget && normalizedAddress) {
        updatePayload.hotelName = cleanHotelName;
        updatePayload.hotelAddress = normalizedAddress;
      } else if (isPoliceTarget && normalizedAddress) {
        updatePayload.policeJurisdiction = normalizedAddress;
      }

      if (targetUser.isPreRegistered) {
        await updateDoc(doc(db, 'pre_registered_users', targetUser.id), updatePayload);
        setPreRegisteredList((prev) => {
          const next = prev.map((p) =>
            p.id === targetUser.id ? { ...p, ...updatePayload } : p
          );
          void saveCachedCollectionSnapshot('pre_registered_users', next);
          return next;
        });
      } else {
        // Save the username->email mapping FIRST so login works immediately with the new username
        if (cleanUsername) {
          await setDoc(doc(db, 'usernames', cleanUsername), {
            email: cleanEmail,
            uid: targetUid,
            updatedAt: nowIso,
          });
        }
        await updateDoc(doc(db, 'users', targetUser.id), updatePayload);
        const oldUsername = (targetUser.username || '')
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '_')
          .replace(/[^a-z0-9._-]/g, '');
        if (oldUsername && oldUsername !== cleanUsername) {
          await deleteDoc(doc(db, 'usernames', oldUsername)).catch(() => {});
        }
        const nextUsersScope = buildReportScopeKey(user?.uid, profile);
        setAllUsers((prev) => {
          const next = prev.map((u) =>
            u.id === targetUser.id ? { ...u, ...updatePayload } : u
          );
          void saveCachedUsersSnapshot(nextUsersScope, next);
          return next;
        });
        setPoliceUsers((prev) =>
          prev.map((u) => (u.id === targetUser.id ? { ...u, ...updatePayload } : u))
        );
        if (!isReceptionistTarget && isPoliceTarget) {
          const contactPatch = {
            uid: targetUid,
            fullName: cleanFullName.slice(0, 100),
            phoneNumber: cleanPhone.slice(0, 30),
            role: targetUser.role,
            policeJurisdiction: normalizedAddress || targetUser.policeJurisdiction || targetUser.jurisdiction || {},
            updatedAt: nowIso,
          };
          await setDoc(
            doc(db, 'police_contacts', targetUid),
            contactPatch,
            { merge: true }
          ).catch((syncErr) => console.warn('police_contacts update sync:', syncErr));
          setPoliceContacts((prev) => {
            const next = prev.map((c) =>
              c.id === targetUid || c.uid === targetUid ? { ...c, ...contactPatch } : c
            );
            void saveCachedCollectionSnapshot('police_contacts', next);
            return next;
          });
        }
      }

      setSelectedHotelCredentials((prev: any) =>
        prev
          ? {
              ...prev,
              ...updatePayload,
            }
          : null
      );
      setIsEditingHotelDetails(false);
      setHotelEditFeedback({
        type: 'success',
        text: 'የተጠቃሚው መረጃ እና ዩዘርኔም በተሳካ ሁኔታ ተቀይሯል (የይለፍ ቃሉ አልተቀየረም)! / Details updated (password unchanged).',
      });
    } catch (err: any) {
      console.error('Error updating hotel details:', err);
      setHotelEditFeedback({
        type: 'error',
        text: 'መረጃውን ማዘመን አልተቻለም: ' + (err?.message || 'Permission or network error'),
      });
    } finally {
      setIsSavingHotelDetails(false);
    }
  };

  const handleDeletePreRegistered = async (id: string) => {
    if (!window.confirm('ይህንን ቅድመ-ምዝገባ መሰረዝ እርግጠኛ ነዎት? / Are you sure you want to delete this pre-registration?')) return;
    try {
      await deleteDoc(doc(db, 'pre_registered_users', id));
      setPreRegisteredList((prev) => {
        const next = prev.filter((p) => p.id !== id);
        void saveCachedCollectionSnapshot('pre_registered_users', next);
        return next;
      });
    } catch (err: any) {
      console.error(err);
      alert('መሰረዝ አልተቻለም: ' + err.message);
    }
  };

  const renderReceptionistPoliceGroup = (
    officers: any[],
    roleTitle: string,
    emptyLabel: string,
    scopePrefix: string
  ) => (
    <div className="rounded-xl border border-amber-200/80 bg-white/95 p-2.5 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 flex items-center gap-1">
          <Shield className="w-3 h-3 text-amber-600 shrink-0" />
          {roleTitle}
        </span>
      </div>
      {officers.length === 0 ? (
        <p className="text-[11px] text-slate-400 font-medium">{emptyLabel}</p>
      ) : (
        <div className="space-y-1.5">
          {officers.map((officer) => {
            const oId = officer.uid || officer.id;
            const copyKey = `${scopePrefix}-${oId}`;
            const isCopied = copiedField === `phone-${copyKey}`;
            return (
              <div
                key={copyKey}
                className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 border border-slate-200/80 rounded-lg px-2.5 py-2"
              >
                <div className="min-w-0 flex-1 basis-[150px]">
                  <p className="text-xs font-extrabold text-slate-900 break-words whitespace-normal leading-snug">
                    {officer.fullName}
                  </p>
                  {officer.phoneNumber ? (
                    <a
                      href={`tel:${sanitizePhoneHref(officer.phoneNumber)}`}
                      className="text-xs font-extrabold text-amber-700 hover:underline tabular-nums inline-flex items-center gap-1 mt-0.5 break-all"
                    >
                      <Phone className="w-3 h-3 shrink-0" />
                      {officer.phoneNumber}
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">ስልክ አልተመዘገበም</span>
                  )}
                </div>
                {officer.phoneNumber && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyPhoneNumber(officer.phoneNumber, copyKey)}
                      className={cn(
                        'px-2.5 py-1 rounded-md text-[10px] font-extrabold border transition inline-flex items-center gap-1 cursor-pointer',
                        isCopied
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white hover:bg-amber-50 border-slate-200 text-slate-700'
                      )}
                      title="ስልክ ቁጥሩን ኮፒ አድርግ / Copy Phone"
                    >
                      {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {isCopied ? 'ተገልብጧል' : 'ኮፒ'}
                    </button>
                    <a
                      href={`tel:${sanitizePhoneHref(officer.phoneNumber)}`}
                      className="px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white transition inline-flex items-center gap-1"
                      title="አሁን ይደውሉ / Call Now"
                    >
                      <Phone className="w-3 h-3" />
                      ደውል
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (

    <div
      className={cn(
        'print:min-h-0 print:block print:bg-white bg-slate-900/5 flex font-sans antialiased text-slate-900',
        isExpandedFallback ? 'fixed inset-0 z-40 h-[100dvh] w-screen overflow-hidden bg-slate-100' : 'min-h-screen'
      )}
    >
      {/* Sidebar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            {/* Mobile Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => closeTopOverlay('mobileMenu', () => setIsSidebarOpen(false))}
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 lg:hidden no-print"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              className="fixed lg:relative z-50 w-72 max-w-[85vw] h-[100dvh] bg-slate-950 border-r border-slate-800/80 flex flex-col shadow-2xl text-slate-200"
            >
            <div className="p-5 sm:p-6 border-b border-slate-800/80 bg-slate-950/60">
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {isSafeImageSrc(config.logoUrl) ? (
                    <img
                      src={config.logoUrl!}
                      alt="Police Logo"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="w-7 h-7 text-amber-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <h1 className="text-base font-extrabold text-white leading-tight">ቤንሻንጉል ጉሙዝ</h1>
                  <p className="text-xs font-bold text-amber-400 truncate">ፖሊስ ኮሚሽን</p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-slate-800/60">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Guest Monitoring</span>
                <span className="inline-flex items-center text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />
                  Live System
                </span>
              </div>
            </div>

            <div className="flex-1 p-3 space-y-1.5 overflow-y-auto">
              <SidebarItem 
                icon={LayoutDashboard} 
                label="Dashboard" 
                active={activeTab === 'overview'} 
                onClick={() => selectTab('overview')} 
              />
              <SidebarItem 
                icon={FileText} 
                label="Reports / ሪፖርቶች" 
                active={activeTab === 'reports'} 
                onClick={() => selectTab('reports')} 
                badge={notifications.length > 0 ? notifications.length : undefined}
              />
              {profile?.role !== 'receptionist' && (
                <>
                  {profile?.role === 'regional_police' && (
                    <SidebarItem 
                      icon={Users} 
                      label="User Management / ተጠቃሚዎች" 
                      active={activeTab === 'users'} 
                      onClick={() => selectTab('users')} 
                    />
                  )}
                  <SidebarItem 
                    icon={Building2} 
                    label="Hotel Directory / ሆቴሎች" 
                    active={activeTab === 'hotels'} 
                    onClick={() => selectTab('hotels')} 
                  />
                </>
              )}
              {profile?.role !== 'receptionist' && (
                <SidebarItem 
                  icon={ShieldAlert} 
                  label="Wanted List / ተፈላጊዎች" 
                  active={activeTab === 'wanted'} 
                  onClick={() => selectTab('wanted')} 
                />
              )}
              <SidebarItem 
                icon={MessageSquare} 
                label="መልዕክቶችና ማስታወቂያ" 
                active={activeTab === 'messages'} 
                onClick={() => {
                  setMessagesSubTab(
                    unackActiveAnnouncements.length > 0 && unreadDirectMessages.length === 0
                      ? 'announcements'
                      : 'private'
                  );
                  selectTab('messages');
                }} 
                badge={totalUnreadCommsCount > 0 ? totalUnreadCommsCount : undefined}
              />
              <SidebarItem 
                icon={BookOpen} 
                label="Manual / መመሪያ" 
                active={activeTab === 'manual'} 
                onClick={() => selectTab('manual')} 
              />
              <SidebarItem 
                icon={Presentation} 
                label="ሰነድ / Docs (PPT & PDF)" 
                active={activeTab === 'docs'} 
                onClick={() => selectTab('docs')} 
              />
              <SidebarItem 
                icon={Settings} 
                label="Settings / ሴቲንግ" 
                active={activeTab === 'settings'} 
                onClick={() => selectTab('settings')} 
              />

              {/* Official YouTube Channel Sidebar Link */}
              <div className="pt-2">
                <a
                  href="https://www.youtube.com/channel/UCiai-rT4Ei1G0KmSxX8n4UA"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-red-950/60 to-red-900/40 hover:from-red-900/80 hover:to-red-800/60 border border-red-500/30 text-red-200 hover:text-white transition-all shadow-md active:scale-[0.98] group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-xl bg-red-600 flex items-center justify-center text-white shadow-sm group-hover:scale-110 transition-transform">
                      <Youtube className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-xs font-black leading-tight text-white">YouTube ቻናል</p>
                      <p className="text-[10px] text-red-300 font-bold">Subscribe / ቤተሰብ ይሁኑ</p>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-red-400 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </div>
            </div>

            <div className="p-4 border-t border-slate-800/80 bg-slate-950/80">
              <div className="flex items-center p-3 bg-slate-900/90 rounded-2xl border border-slate-800 mb-3 shadow-sm">
                <div className="w-10 h-10 bg-amber-500/20 border border-amber-400/30 rounded-xl flex items-center justify-center mr-3 shrink-0">
                  <UserIcon className="w-5 h-5 text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-white truncate">{profile?.fullName}</p>
                  <p className="text-[10px] text-amber-300/80 uppercase font-bold tracking-wider truncate">{profile?.role?.replace('_', ' ')}</p>
                </div>
              </div>
              <button 
                onClick={() => explicitSignOut()}
                className="w-full flex items-center justify-center px-4 py-2.5 text-rose-300 hover:text-white bg-slate-900/70 hover:bg-rose-600/90 rounded-xl transition-all font-bold text-xs border border-slate-800 hover:border-rose-600 shadow-sm active:scale-[0.98]"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout / ውጣ
              </button>
            </div>
          </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-[100dvh] overflow-hidden bg-slate-100/60 min-w-0">
        {/* Header */}
        <header className="relative h-16 sm:h-20 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-3 sm:px-6 md:px-8 flex items-center justify-between gap-2 shrink-0 shadow-xs z-30">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <button 
              onClick={() => {
                if (isSidebarOpen && typeof window !== 'undefined' && window.innerWidth < 1024) {
                  closeTopOverlay('mobileMenu', () => setIsSidebarOpen(false));
                } else {
                  setIsSidebarOpen(!isSidebarOpen);
                }
              }}
              className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition border border-slate-200/80 shadow-2xs active:scale-[0.98] shrink-0"
              title="Toggle Menu"
            >
              {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            {canGoBack && (
              <button
                type="button"
                onClick={handleGoBack}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-extrabold text-slate-800 hover:text-amber-900 bg-slate-100 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-xl transition shadow-2xs active:scale-[0.98] shrink-0 cursor-pointer"
                title="ወደ ኋላ ተመለስ / Go Back"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span className="sm:hidden">ተመለስ</span>
                <span className="hidden sm:inline">ተመለስ / Back</span>
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg md:text-xl font-extrabold text-slate-900 capitalize tracking-tight truncate">
                {activeTab === 'overview' && 'Dashboard Overview / አጠቃላይ እይታ'}
                {activeTab === 'reports' && 'Guest Reports / የእንግዶች ሪፖርቶች'}
                {activeTab === 'users' && 'User Management / የተጠቃሚዎች መቆጣጠሪያ'}
                {activeTab === 'hotels' && 'Hotel Directory / የአልጋ ቤቶች ማህደር'}
                {activeTab === 'wanted' && 'Wanted Persons / የተፈላጊዎች መዝገብ'}
                {activeTab === 'messages' && 'መልዕክቶችና ማስታወቂያ / Messages & Notices'}
                {activeTab === 'manual' && 'System Manual / የሲስተሙ መመሪያ'}
                {activeTab === 'docs' && 'System Docs / ሙሉ ሰነድ (PPT & PDF)'}
                {activeTab === 'settings' && 'System Settings / መቼቶች'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="relative hidden md:block">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                value={reportSearchQuery}
                onChange={(e) => {
                  setReportSearchQuery(e.target.value);
                  if (activeTab !== 'reports' && e.target.value.trim()) {
                    setActiveTab('reports');
                  }
                }}
                placeholder="Search guest name or ID..." 
                className="pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 rounded-xl outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 w-44 xl:w-56 text-xs font-medium transition-all shadow-2xs"
              />
            </div>

            {/* Top-Right Police Contact Trigger Button (All Pages for Receptionist; Police Directory for Police) */}
            {profile?.role === 'receptionist' ? (
              <div ref={policeContactPopoverRef} className="relative no-print">
                <button
                  type="button"
                  onClick={() => setShowPoliceContactPopover((prev) => !prev)}
                  className={cn(
                    'flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border transition shadow-2xs cursor-pointer text-left',
                    showPoliceContactPopover
                      ? 'bg-amber-100 border-amber-400 text-slate-950'
                      : 'bg-amber-50/90 hover:bg-amber-100/80 border-amber-300/80 text-slate-900'
                  )}
                  title="ለሚያጋጥምዎት ችግር የቀበሌና የወረዳ ፖሊስ ስልክ ቁጥር ይመልከቱ"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <div className="hidden sm:block min-w-0">
                    <p className="text-[10px] font-black text-amber-950 leading-tight whitespace-nowrap">
                      ለችግር ለፖሊስ ይደውሉ
                    </p>
                    <p className="text-[10px] font-bold text-slate-700 leading-tight truncate max-w-[180px] xl:max-w-[260px] tabular-nums">
                      {matchedReceptionistPolice.kebele[0] || matchedReceptionistPolice.wereda[0]
                        ? [
                            matchedReceptionistPolice.kebele[0]
                              ? `ቀበሌ: ${matchedReceptionistPolice.kebele[0].fullName}${matchedReceptionistPolice.kebele[0].phoneNumber ? ` (${matchedReceptionistPolice.kebele[0].phoneNumber})` : ''}`
                              : null,
                            matchedReceptionistPolice.wereda[0]
                              ? `ወረዳ: ${matchedReceptionistPolice.wereda[0].fullName}${matchedReceptionistPolice.wereda[0].phoneNumber ? ` (${matchedReceptionistPolice.wereda[0].phoneNumber})` : ''}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : 'የቀበሌና የወረዳ ፖሊስ ስልክ'}
                    </p>
                  </div>
                  <span className="sm:hidden text-[10px] font-black text-amber-950 whitespace-nowrap">
                    የፖሊስ ስልክ
                  </span>
                  <ChevronDown
                    className={cn(
                      'w-3.5 h-3.5 text-amber-800 shrink-0 transition-transform',
                      showPoliceContactPopover && 'rotate-180'
                    )}
                  />
                </button>
              </div>
            ) : (
              <div ref={policeContactPopoverRef} className="relative no-print">
                <button
                  type="button"
                  onClick={() => setShowPoliceContactPopover((prev) => !prev)}
                  className={cn(
                    'flex items-center gap-1.5 px-2 sm:px-2.5 py-2 rounded-xl border text-xs font-bold transition shadow-2xs cursor-pointer',
                    showPoliceContactPopover
                      ? 'bg-amber-50 border-amber-400 text-amber-900'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                  )}
                  title="የፖሊስ አባላት ስልክ ቁጥር / Police Contacts"
                >
                  <Phone className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="hidden xl:inline whitespace-nowrap">የፖሊስ ስልኮች</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-2 sm:py-2.5 rounded-xl border transition shadow-2xs active:scale-[0.98] no-print cursor-pointer',
                isFullscreen
                  ? 'bg-slate-900 border-slate-900 text-amber-300 hover:bg-slate-800'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
              )}
              title={
                isFullscreen
                  ? 'ከሙሉ ስክሪን ውጣ / Exit Fullscreen'
                  : 'ሙሉ ስክሪን አድርግ / Fullscreen'
              }
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              ) : (
                <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              )}
              <span className="hidden xl:inline text-xs font-bold whitespace-nowrap">
                {isFullscreen ? 'ውጣ' : 'ሙሉ ስክሪን'}
              </span>
            </button>
            <button 
              onClick={() => window.print()}
              className="p-2.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition shadow-2xs active:scale-[0.98] no-print"
              title="Print Page"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMessagesSubTab(
                  unackActiveAnnouncements.length > 0 && unreadDirectMessages.length === 0
                    ? 'announcements'
                    : 'private'
                );
                selectTab('messages');
              }}
              className={cn(
                'relative p-2.5 rounded-xl border transition shadow-2xs active:scale-[0.98] no-print cursor-pointer',
                activeTab === 'messages'
                  ? 'bg-amber-50 border-amber-400 text-amber-800'
                  : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
              )}
              title="መልዕክቶችና ማስታወቂያ / Messages & Announcements"
            >
              <MessageSquare className="w-5 h-5" />
              {totalUnreadCommsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center rounded-full border-2 border-white shadow-sm animate-pulse tabular-nums">
                  {totalUnreadCommsCount}
                </span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('reports')}
              className="relative p-2.5 text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition shadow-2xs active:scale-[0.98]"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center rounded-full border-2 border-white shadow-sm animate-pulse">
                  {notifications.length}
                </span>
              )}
            </button>
          </div>

          {/* Responsive Header-Anchored Police Contact Box (Never clipped on mobile or desktop) */}
          {showPoliceContactPopover && (
            <div
              ref={policeContactPanelRef}
              className={cn(
                'absolute inset-x-2 sm:left-auto sm:right-4 md:right-6 top-full mt-1.5 sm:w-[390px] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-5.25rem)] bg-white rounded-2xl shadow-2xl z-50 flex flex-col overflow-hidden no-print border',
                profile?.role === 'receptionist' ? 'border-amber-200' : 'border-slate-200'
              )}
            >
              {profile?.role === 'receptionist' ? (
                <>
                  <div className="px-3.5 py-2.5 bg-slate-950 text-white flex items-start justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-amber-300 leading-snug">
                        ለሚያጋጥምዎት ችግር በዚህ ስልክ ቁጥር ለፖሊሱ ይደውሉ
                      </p>
                      <p className="text-[11px] text-slate-300 break-words whitespace-normal mt-0.5">
                        አድራሻ: {formatAddressSummary(profile?.hotelAddress)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPoliceContactPopover(false)}
                      className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-3 bg-amber-50/40 space-y-2.5 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                    {renderReceptionistPoliceGroup(
                      matchedReceptionistPolice.kebele,
                      'የቀበሌ ፖሊስ / Kebele Police',
                      'የዚህ ቀበሌ ፖሊስ ስልክ ገና አልተመዘገበም',
                      'hdr-kebele'
                    )}
                    {renderReceptionistPoliceGroup(
                      matchedReceptionistPolice.wereda,
                      'የወረዳ ፖሊስ / Wereda Police',
                      'የዚህ ወረዳ ፖሊስ ስልክ ገና አልተመዘገበም',
                      'hdr-wereda'
                    )}
                    {matchedReceptionistPolice.cityOrZone.length > 0 &&
                      renderReceptionistPoliceGroup(
                        matchedReceptionistPolice.cityOrZone,
                        'የከተማ / ዞን ፖሊስ',
                        '',
                        'hdr-cityzone'
                      )}
                  </div>
                </>
              ) : (
                <>
                  <div className="px-3.5 py-2.5 bg-slate-950 text-white flex items-start justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        የፖሊስ አባላት ስልክ ማውጫ
                      </p>
                      <p className="text-[11px] text-slate-300 break-words whitespace-normal mt-0.5">
                        ፖሊሶችን በስልክ ደውለው ለማግኘት (ያለ የይለፍ ቃል)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPoliceContactPopover(false)}
                      className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-2.5 border-b border-slate-100 bg-slate-50 shrink-0">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={policeContactSearch}
                        onChange={(e) => setPoliceContactSearch(e.target.value)}
                        placeholder="ስም፣ ስልክ ወይም አድራሻ ፈልግ..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>
                  <div className="p-2.5 space-y-2 flex-1 min-h-0 overflow-y-auto custom-scrollbar">
                    {(() => {
                      const q = policeContactSearch.trim().toLowerCase();
                      const filtered = policeContacts
                        .filter((c) => {
                          if (!q) return true;
                          const hay = [
                            c.fullName,
                            c.phoneNumber,
                            c.role,
                            formatAddressSummary(c.policeJurisdiction),
                          ]
                            .filter(Boolean)
                            .join(' ')
                            .toLowerCase();
                          return hay.includes(q);
                        })
                        .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || ''));
                      if (filtered.length === 0) {
                        return (
                          <p className="text-center text-xs text-slate-400 py-5">
                            ምንም የተመዘገበ የፖሊስ ስልክ አልተገኘም
                          </p>
                        );
                      }
                      return filtered.map((c) => {
                        const cid = c.uid || c.id;
                        const copyKey = `pdir-${cid}`;
                        const isCopied = copiedField === `phone-${copyKey}`;
                        return (
                          <div
                            key={cid}
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1 basis-[170px]">
                              <p className="text-xs font-bold text-slate-900 break-words whitespace-normal leading-snug">
                                {c.fullName}
                              </p>
                              <p className="text-[11px] font-semibold text-slate-500 break-words whitespace-normal leading-snug mt-0.5">
                                {c.role?.replace('_', ' ')} · {formatAddressSummary(c.policeJurisdiction)}
                              </p>
                              {c.phoneNumber ? (
                                <a
                                  href={`tel:${sanitizePhoneHref(c.phoneNumber)}`}
                                  className="text-xs font-extrabold text-amber-700 hover:underline tabular-nums inline-flex items-center gap-1 mt-1 break-all"
                                >
                                  <Phone className="w-3 h-3 shrink-0" />
                                  {c.phoneNumber}
                                </a>
                              ) : (
                                <span className="text-[10px] text-slate-400 block mt-0.5">ስልክ የለም</span>
                              )}
                            </div>
                            {c.phoneNumber && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleCopyPhoneNumber(c.phoneNumber, copyKey)}
                                  className={cn(
                                    'px-2.5 py-1 rounded-md text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1',
                                    isCopied
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-white hover:bg-amber-50 border-slate-200 text-slate-700'
                                  )}
                                >
                                  {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                  {isCopied ? 'ተገልብጧል' : 'ኮፒ'}
                                </button>
                                <a
                                  href={`tel:${sanitizePhoneHref(c.phoneNumber)}`}
                                  className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3" />
                                  ደውል
                                </a>
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </>
              )}
            </div>
          )}
        </header>

        {/* Content Area */}
        {/* Real-Time Police Jurisdiction Toast Notification */}
        <AnimatePresence>
          {profile?.role !== 'receptionist' && realtimeToast && (
            <motion.div
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              className={cn(
                "fixed top-24 right-4 sm:right-6 z-[110] w-[calc(100%-2rem)] max-w-md rounded-2xl border shadow-2xl p-4 no-print",
                realtimeToast.report.isWantedMatch
                  ? "bg-rose-950 text-white border-rose-500/80 shadow-rose-950/50"
                  : "bg-slate-950 text-white border-amber-500/60 shadow-slate-950/50"
              )}
              role="status"
              aria-live="polite"
            >
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border",
                    realtimeToast.report.isWantedMatch
                      ? "bg-rose-500/20 border-rose-400/50 text-rose-300"
                      : "bg-amber-500/20 border-amber-400/50 text-amber-300"
                  )}
                >
                  {realtimeToast.report.isWantedMatch ? (
                    <ShieldAlert className="w-5 h-5 animate-pulse" />
                  ) : (
                    <Bell className="w-5 h-5" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "text-[11px] font-black uppercase tracking-wider",
                        realtimeToast.report.isWantedMatch ? "text-rose-300" : "text-amber-300"
                      )}
                    >
                      {realtimeToast.report.isWantedMatch
                        ? "Wanted Match Alert / የተፈላጊ ማስጠንቀቂያ"
                        : "New Guest Entry / አዲስ እንግዳ ተመዝግቧል"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRealtimeToast(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0"
                      aria-label="Dismiss notification"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm font-extrabold text-white truncate mt-1">
                    {realtimeToast.report.guestName}
                    {realtimeToast.count > 1 && (
                      <span className="ml-2 text-xs font-bold text-amber-300 tabular-nums">
                        (+{realtimeToast.count - 1} more)
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-300 truncate mt-0.5">
                    {realtimeToast.report.hotelName} · Room {realtimeToast.report.roomNumber}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">
                    {formatAddressSummary(realtimeToast.report.hotelAddress)}
                  </p>

                  <div className="flex items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedReport(realtimeToast.report);
                        markAsRead(realtimeToast.report.id);
                      }}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-extrabold transition whitespace-nowrap shrink-0",
                        realtimeToast.report.isWantedMatch
                          ? "bg-rose-600 hover:bg-rose-500 text-white"
                          : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      )}
                    >
                      View Details / ዝርዝር እይ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('reports');
                        setRealtimeToast(null);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 text-slate-200 transition whitespace-nowrap shrink-0"
                    >
                      Open Log / ሪፖርቶች
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Real-Time Incoming Direct Message Toast Notification */}
        <AnimatePresence>
          {realtimeMsgToast && (
            <motion.div
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              className={cn(
                'fixed right-4 sm:right-6 z-[111] w-[calc(100%-2rem)] max-w-md rounded-2xl border border-amber-400/70 bg-slate-950 text-white shadow-2xl p-4 no-print',
                realtimeToast ? 'top-60' : 'top-24'
              )}
              role="status"
              aria-live="polite"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                      አዲስ የግል መልዕክት / New Private Message
                    </span>
                    <button
                      type="button"
                      onClick={() => setRealtimeMsgToast(null)}
                      className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-sm font-extrabold text-white truncate mt-1">
                    {realtimeMsgToast.senderName}
                  </p>
                  <p className="text-xs text-slate-300 line-clamp-2 mt-0.5">
                    {realtimeMsgToast.body}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMessagePeerUid(realtimeMsgToast.senderUid);
                        setMessagesSubTab('private');
                        setActiveTab('messages');
                        setRealtimeMsgToast(null);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 transition whitespace-nowrap cursor-pointer"
                    >
                      ክፈትና መልስ ጻፍ / Reply
                    </button>
                    <button
                      type="button"
                      onClick={() => setRealtimeMsgToast(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 text-slate-200 transition cursor-pointer"
                    >
                      ዝጋ
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Success Toast */}
        <AnimatePresence>
          {showSuccessToast && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className={cn(
                "fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] flex items-center px-6 py-4 text-white rounded-2xl shadow-2xl space-x-3 max-w-[92vw] no-print",
                offlineQueuedNotice ? "bg-amber-600" : "bg-emerald-600"
              )}
            >
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-sm">
                  {offlineQueuedNotice
                    ? 'ሪፖርቱ በስርዓት ተመዝግቦ ተቀምጧል — ሰርቨሩ/ኢንተርኔቱ ዝግጁ ሲሆን ወዲያውኑ በራሱ ይላካል!'
                    : 'እንግዳው በተሳካ ሁኔታ ተመዝግቧል!'}
                </p>
                <p className="text-[10px] opacity-85 uppercase font-bold tracking-wider">
                  {offlineQueuedNotice
                    ? 'Report queued safely — will sync automatically'
                    : 'Guest registered successfully!'}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div id="printable-content" className="flex-1 overflow-y-auto p-4 md:p-8 touch-pan-y flex flex-col justify-between bg-slate-100/50">
          <div>
            {/* Benishangul Gumuz Police Commission Header Banner */}
            <div className="mb-6 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 rounded-3xl p-5 md:p-7 text-white shadow-xl border border-amber-500/30 flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-96 h-full bg-gradient-to-l from-amber-500/10 to-transparent pointer-events-none" />
              <div className="flex items-center space-x-4 relative z-10">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-amber-500/20 border-2 border-amber-400/40 flex items-center justify-center overflow-hidden shrink-0 shadow-lg">
                  {isSafeImageSrc(config.logoUrl) ? (
                    <img
                      src={config.logoUrl!}
                      alt="Official Police Logo"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Shield className="w-8 h-8 sm:w-9 sm:h-9 text-amber-400" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-amber-300 tracking-wide">
                    የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን
                  </h2>
                  <p className="text-xs md:text-sm font-bold text-slate-300 uppercase tracking-widest mt-0.5">
                    Benishangul Gumuz Region Police Commission
                  </p>
                </div>
              </div>

              {/* Motto */}
              <div className="bg-amber-500/15 border border-amber-400/40 rounded-2xl px-5 py-3 text-center shadow-inner relative z-10">
                <span className="text-[10px] text-amber-300 font-extrabold uppercase tracking-widest block mb-0.5">መሪ ቃል / Motto</span>
                <p className="text-sm md:text-base font-extrabold text-white">
                  "በጀግንነት መጠበቅ ፤ በሰብዓዊነት ማገልገል"
                </p>
              </div>
            </div>

            {/* Active Admin Announcements On-Screen Banner (Shown on Entry Until Expired or Deleted by Admin) */}
            {profile?.role !== 'regional_police' &&
              activeAnnouncements.length > 0 &&
              !bannerAnnouncementDismissed && (
                <div
                  className={cn(
                    'mb-4 rounded-2xl border p-4 shadow-sm no-print space-y-2.5',
                    activeAnnouncements[0].priority === 'urgent'
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-amber-50 border-amber-300 text-slate-900'
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white',
                          activeAnnouncements[0].priority === 'urgent'
                            ? 'bg-rose-600'
                            : 'bg-amber-600'
                        )}
                      >
                        <Megaphone className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-black uppercase tracking-wider text-amber-900">
                            {activeAnnouncements[0].priority === 'urgent'
                              ? 'አስቸኳይ የአድሚን ማስታወቂያ / Urgent Notice'
                              : 'የክልል ፖሊስ አድሚን ማስታወቂያ / Official Announcement'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white/90 border border-amber-200 text-[10px] font-bold text-slate-700 tabular-nums">
                            {getAnnouncementRemainingInfo(activeAnnouncements[0].expiresAt, nowTimestampMs).label}
                          </span>
                          {activeAnnouncements.length > 1 && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold tabular-nums">
                              +{activeAnnouncements.length - 1} ተጨማሪ
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-extrabold text-slate-900 mt-1">
                          {activeAnnouncements[0].title}
                        </p>
                        <p className="text-xs text-slate-700 mt-0.5 whitespace-pre-wrap line-clamp-3">
                          {activeAnnouncements[0].body}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          acknowledgeAnnouncement(activeAnnouncements[0]);
                          setSelectedMessagePeerUid(ADMIN_DESK_UID);
                          setMessagesSubTab('private');
                          setActiveTab('messages');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                        <span>ለአድሚኑ መልስ ጻፍ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMessagesSubTab('announcements');
                          setActiveTab('messages');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-300 text-amber-950 text-xs font-bold cursor-pointer"
                      >
                        ሁሉንም እይ ({activeAnnouncements.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          acknowledgeAnnouncement(activeAnnouncements[0]);
                          setBannerAnnouncementDismissed(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/70 cursor-pointer"
                        title="ለጊዜው ደብቅ / Dismiss for now"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

            {/* On-Screen Unread Private Message Alert (Shown on Entry / Any Tab Until Read) */}
            {unreadDirectMessages.length > 0 && activeTab !== 'messages' && (
              <div className="mb-4 rounded-2xl border border-slate-300 bg-white p-3.5 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 no-print">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0 relative">
                    <MessageSquare className="w-4 h-4" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                      ያልተነበቡ {unreadDirectMessages.length} መልዕክት(ቶች) / ጥያቄ(ዎች) አሉዎት!
                    </p>
                    <p className="text-xs text-slate-600 truncate">
                      ከ <span className="font-bold">{unreadDirectMessages[unreadDirectMessages.length - 1].senderName}</span>:{' '}
                      {unreadDirectMessages[unreadDirectMessages.length - 1].body}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const latest = unreadDirectMessages[unreadDirectMessages.length - 1];
                    setSelectedMessagePeerUid(latest.senderUid);
                    setMessagesSubTab('private');
                    setActiveTab('messages');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>መልዕክቱን ክፈትና መልስ ጻፍ</span>
                </button>
              </div>
            )}

            {/* Real-Time Jurisdiction Guest Entry Banner (Police Officers) */}
            <AnimatePresence>
              {profile?.role !== 'receptionist' && liveAlertReports.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={cn(
                    "mb-6 rounded-2xl border p-4 sm:p-5 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print",
                    liveAlertReports[0].isWantedMatch
                      ? "bg-rose-50 border-rose-300 text-rose-950"
                      : "bg-amber-50 border-amber-300 text-slate-900"
                  )}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                        liveAlertReports[0].isWantedMatch
                          ? "bg-rose-600 text-white"
                          : "bg-amber-600 text-white"
                      )}
                    >
                      {liveAlertReports[0].isWantedMatch ? (
                        <ShieldAlert className="w-5 h-5" />
                      ) : (
                        <Bell className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider",
                            liveAlertReports[0].isWantedMatch ? "text-rose-700" : "text-amber-800"
                          )}
                        >
                          <span
                            className={cn(
                              "w-2 h-2 rounded-full animate-pulse",
                              liveAlertReports[0].isWantedMatch ? "bg-rose-600" : "bg-amber-600"
                            )}
                          />
                          {liveAlertReports[0].isWantedMatch
                            ? "Real-Time Wanted Alert / የተፈላጊ አዲስ ምዝገባ"
                            : "Live Jurisdiction Alert / በስራ ክልልዎ አዲስ እንግዳ ተመዝግቧል"}
                        </span>
                        {liveAlertReports.length > 1 && (
                          <span className="text-xs font-extrabold text-slate-600 tabular-nums">
                            · {liveAlertReports.length} new entries
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-extrabold text-slate-900 mt-1 truncate">
                        {liveAlertReports[0].guestName}
                        <span className="font-semibold text-slate-600 ml-2">
                          @ {liveAlertReports[0].hotelName} (Room {liveAlertReports[0].roomNumber})
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 font-medium mt-0.5 flex flex-wrap items-center gap-x-2">
                        <span>{formatAddressSummary(liveAlertReports[0].hotelAddress)}</span>
                        {liveAlertReports[0].createdAt && (
                          <span className="tabular-nums text-slate-500">
                            · {formatEthiopiaTime(liveAlertReports[0].createdAt, true)}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        const target = liveAlertReports[0];
                        setSelectedReport(target);
                        markAsRead(target.id);
                      }}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-extrabold text-white transition shadow-xs whitespace-nowrap shrink-0",
                        liveAlertReports[0].isWantedMatch
                          ? "bg-rose-600 hover:bg-rose-700"
                          : "bg-amber-600 hover:bg-amber-700"
                      )}
                    >
                      Inspect Guest / ዝርዝር እይ
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reports')}
                      className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 transition whitespace-nowrap shrink-0"
                    >
                      Reports Log / ሪፖርቶች
                    </button>
                    <button
                      type="button"
                      onClick={() => setLiveAlertReports([])}
                      className="px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-white/70 transition whitespace-nowrap shrink-0"
                    >
                      Dismiss / ዝጋ
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'users' && renderUserManagement()}
            {activeTab === 'hotels' && renderHotelDirectory()}
            {activeTab === 'wanted' && renderWanted()}
            {activeTab === 'messages' && (
              <MessagingCenter
                myCommUid={myCommUid}
                myDisplayName={
                  profile?.role === 'regional_police'
                    ? 'የክልል ፖሊስ አድሚን / Regional Admin'
                    : profile?.role === 'receptionist'
                      ? profile?.hotelName || profile?.fullName || 'Hotel'
                      : profile?.fullName || 'Police Officer'
                }
                myRole={profile?.role || 'user'}
                isRegionalAdmin={profile?.role === 'regional_police'}
                contacts={messagingContacts}
                directMessages={directMessages}
                announcements={announcements}
                activeAnnouncements={activeAnnouncements}
                acknowledgedMap={acknowledgedAnnouncements}
                initialSubTab={messagesSubTab}
                selectedPeerUid={selectedMessagePeerUid}
                onSelectPeerUid={setSelectedMessagePeerUid}
                onSendDirectMessage={handleSendDirectMessage}
                onSendBulkDirectMessage={
                  profile?.role === 'regional_police'
                    ? handleSendBulkDirectMessage
                    : undefined
                }
                onMarkMessagesRead={handleMarkMessagesRead}
                onDeleteDirectMessage={handleDeleteDirectMessage}
                onCreateAnnouncement={handleCreateAnnouncement}
                onToggleAnnouncementActive={handleToggleAnnouncementActive}
                onUpdateAnnouncementDuration={handleUpdateAnnouncementDuration}
                onDeleteAnnouncement={handleDeleteAnnouncement}
                onAcknowledgeAnnouncement={acknowledgeAnnouncement}
                commsError={commsError}
              />
            )}
            {activeTab === 'reports' && renderReports()}
            {activeTab === 'manual' && renderManual()}
            {activeTab === 'docs' && (
              <React.Suspense
                fallback={
                  <div className="bg-white rounded-3xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
                    <Loader2 className="w-8 h-8 animate-spin text-amber-600" />
                    <p className="text-sm font-bold">የሲስተሙ ሰነድ (PPT & PDF) በመከፈት ላይ...</p>
                  </div>
                }
              >
                <SystemDocumentation
                  logoUrl={config.logoUrl}
                  isFullScreen={docsFullScreen}
                  onSetFullScreen={(next) => {
                    if (!next && docsFullScreen) {
                      closeTopOverlay('docsFullScreen', () => setDocsFullScreen(false));
                    } else {
                      setDocsFullScreen(next);
                    }
                  }}
                />
              </React.Suspense>
            )}
            {activeTab === 'settings' && renderSettings()}
          </div>

          {/* System Footer */}
          <footer className="mt-12 pt-6 pb-4 border-t border-slate-200 text-center no-print">
            <p className="text-xs font-bold text-slate-500">
              በቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን ቴክኖሎጂ ማስፋፊያና መረጃ ማዕከል የበለፀገ
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Benishangul Gumuz Region Police Commission Technology & Information Center © {new Date().getFullYear()}
            </p>
          </footer>
        </div>

        {/* Mobile Bottom Navigation Bar (< md) for 1-Tap Access to Reports, Home, Sync & Messages */}
        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden shrink-0 bg-slate-950 text-slate-200 border-t border-slate-800/90 px-1.5 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around z-30 no-print"
        >
          <button
            type="button"
            onClick={() => selectTab('overview')}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition min-w-[56px] cursor-pointer',
              activeTab === 'overview' ? 'text-amber-400 bg-white/10' : 'text-slate-400 hover:text-white'
            )}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>ዳሽቦርድ</span>
          </button>

          <button
            type="button"
            onClick={() => selectTab('reports')}
            className={cn(
              'relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition min-w-[56px] cursor-pointer',
              activeTab === 'reports' ? 'text-amber-400 bg-white/10' : 'text-slate-400 hover:text-white'
            )}
          >
            <FileText className="w-4 h-4" />
            <span>ሪፖርቶች</span>
            {notifications.length > 0 && (
              <span className="absolute top-0.5 right-2 min-w-4 h-4 px-1 bg-rose-600 text-white text-[9px] font-black rounded-full flex items-center justify-center tabular-nums">
                {notifications.length > 99 ? '99+' : notifications.length}
              </span>
            )}
          </button>

          {profile?.role === 'receptionist' ? (
            <button
              type="button"
              onClick={() => {
                setReportFormError(null);
                setShowReportModal(true);
              }}
              className="flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[10px] font-extrabold bg-amber-600 text-white shadow-sm min-w-[58px] cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>አዲስ</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => selectTab('hotels')}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition min-w-[56px] cursor-pointer',
                activeTab === 'hotels' ? 'text-amber-400 bg-white/10' : 'text-slate-400 hover:text-white'
              )}
            >
              <Building2 className="w-4 h-4" />
              <span>ሆቴሎች</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMessagesSubTab(
                unackActiveAnnouncements.length > 0 && unreadDirectMessages.length === 0
                  ? 'announcements'
                  : 'private'
              );
              selectTab('messages');
            }}
            className={cn(
              'relative flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold transition min-w-[56px] cursor-pointer',
              activeTab === 'messages' ? 'text-amber-400 bg-white/10' : 'text-slate-400 hover:text-white'
            )}
          >
            <MessageSquare className="w-4 h-4" />
            <span>መልዕክት</span>
            {totalUnreadCommsCount > 0 && (
              <span className="absolute top-0.5 right-2 min-w-4 h-4 px-1 bg-rose-600 text-white text-[9px] font-black rounded-full flex items-center justify-center tabular-nums">
                {totalUnreadCommsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={isSyncingScopedReports || isLoadingAllReports}
            onClick={() => {
              void flushPendingOutbox({ ignorePause: true });
              if (profile?.role === 'regional_police') {
                allArchiveLoadedRef.current = false;
                allArchiveMapRef.current.clear();
                setArchiveSyncTrigger((n) => n + 1);
                void syncStatsDailyFromCounts();
              } else {
                scopedRefreshRef.current('manual');
              }
            }}
            className="flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-bold text-amber-300 hover:text-white transition min-w-[52px] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={cn('w-4 h-4', (isSyncingScopedReports || isLoadingAllReports) && 'animate-spin')} />
            <span>አድስ</span>
          </button>
        </nav>
      </main>

      {/* Report Modal (Receptionist & Field Police Offline/Online Entry) */}
      <AnimatePresence>
        {showReportModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() =>
                closeTopOverlay('showReportModal', () => {
                  setShowReportModal(false);
                  setReportFormError(null);
                })
              }
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={cn(
                'relative w-full bg-white shadow-2xl overflow-hidden flex flex-col transition-all',
                reportFormFullscreen
                  ? 'fixed inset-0 z-10 h-[100dvh] max-w-none max-h-none rounded-none'
                  : 'max-w-2xl rounded-2xl max-h-[90vh]'
              )}
            >
              <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between shrink-0 gap-2">
                <h3 className="text-base sm:text-xl font-bold text-slate-800 truncate">New Guest Registration / አዲስ እንግዳ መመዝገቢያ</h3>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setReportFormFullscreen((prev) => !prev)}
                    className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded-lg transition cursor-pointer"
                    title={reportFormFullscreen ? 'መደበኛ መጠን / Exit Fullscreen' : 'ሙሉ ስክሪን / Fullscreen'}
                  >
                    {reportFormFullscreen ? (
                      <Minimize2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    ) : (
                      <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      closeTopOverlay('showReportModal', () => {
                        setShowReportModal(false);
                        setReportFormError(null);
                      })
                    }
                    className="p-2 hover:bg-slate-50 rounded-lg shrink-0 cursor-pointer"
                  >
                    <X className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleAddReport} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 touch-pan-y">
                {profile?.role === 'receptionist' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <p className="text-[11px] font-extrabold text-amber-950 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        ለሚያጋጥምዎት ችግር በዚህ ስልክ ቁጥር ለፖሊሱ ይደውሉ
                      </p>
                      <span className="text-[10px] font-semibold text-amber-800 break-words whitespace-normal">
                        {formatAddressSummary(profile?.hotelAddress)}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {renderReceptionistPoliceGroup(
                        matchedReceptionistPolice.kebele,
                        'የቀበሌ ፖሊስ / Kebele Police',
                        'የዚህ ቀበሌ ፖሊስ ስልክ ገና አልተመዘገበም',
                        'modal-kebele'
                      )}
                      {renderReceptionistPoliceGroup(
                        matchedReceptionistPolice.wereda,
                        'የወረዳ ፖሊስ / Wereda Police',
                        'የዚህ ወረዳ ፖሊስ ስልክ ገና አልተመዘገበም',
                        'modal-wereda'
                      )}
                      {matchedReceptionistPolice.cityOrZone.length > 0 &&
                        matchedReceptionistPolice.wereda.length === 0 && (
                          <div className="sm:col-span-2">
                            {renderReceptionistPoliceGroup(
                              matchedReceptionistPolice.cityOrZone,
                              'የከተማ / ዞን ፖሊስ',
                              '',
                              'modal-cityzone'
                            )}
                          </div>
                        )}
                    </div>
                  </div>
                )}

                {reportFormError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{reportFormError}</span>
                  </div>
                )}

                {profile?.role !== 'receptionist' && (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-amber-900 uppercase">
                        Select Hotel / Guest House / ሆቴል ወይም አልጋ ቤት ይምረጡ *
                      </label>
                      <select
                        className="w-full px-4 py-2.5 rounded-xl border border-amber-200 bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm font-semibold text-slate-800"
                        value={formData.targetHotelUid}
                        onChange={(e) => setFormData({ ...formData, targetHotelUid: e.target.value })}
                      >
                        <option value="">-- ሌላ በእጅ አስገባ / Enter hotel name manually --</option>
                        {scopedRegisteredHotels.map((hotel) => (
                          <option key={hotel.uid || hotel.id} value={hotel.uid || hotel.id}>
                            {hotel.hotelName} ({formatAddressSummary(hotel.hotelAddress)})
                          </option>
                        ))}
                      </select>
                    </div>
                    {!formData.targetHotelUid && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 uppercase">
                          Manual Hotel Name / የሆቴሉ ወይም የአልጋ ቤቱ ስም *
                        </label>
                        <input
                          required={!formData.targetHotelUid}
                          placeholder="e.g. Assosa Grand Hotel / ለምሳሌ አሶሳ ግራንድ ሆቴል"
                          className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                          value={formData.manualHotelName}
                          onChange={(e) => setFormData({ ...formData, manualHotelName: e.target.value })}
                        />
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Guest Name / የእንግዳ ስም</label>
                    <input 
                      required
                      placeholder="e.g. Abebe Kebede / ለምሳሌ አበበ ከበደ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.guestName}
                      onChange={(e) => setFormData({...formData, guestName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Phone / ስልክ</label>
                    <input 
                      required
                      placeholder="e.g. 0911223344 / ለምሳሌ 0911223344"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Origin / የመጣበት ቦታ</label>
                    <input 
                      required
                      placeholder="e.g. Addis Ababa / ለምሳሌ አዲስ አበባ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.origin}
                      onChange={(e) => setFormData({...formData, origin: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Purpose / የመጣበት ምክንያት</label>
                    <input 
                      required
                      placeholder="e.g. Business / ለምሳሌ ለስራ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.purpose}
                      onChange={(e) => setFormData({...formData, purpose: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Nationality / ዜግነት</label>
                    <input 
                      required
                      placeholder="e.g. Ethiopian / ለምሳሌ ኢትዮጵያዊ"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.nationality}
                      onChange={(e) => setFormData({...formData, nationality: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Room Number / የአልጋ ቁጥር</label>
                    <input 
                      required
                      placeholder="e.g. 204 / ለምሳሌ 204"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500"
                      value={formData.roomNumber}
                      onChange={(e) => setFormData({...formData, roomNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">ID / Passport Number / የመታወቂያ ቁጥር</label>
                    <input 
                      placeholder="e.g. ET-12345678 or Kebele ID No."
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                      value={formData.idNumber}
                      onChange={(e) => setFormData({...formData, idNumber: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Check-in Date & Time / የገባበት ቀንና ሰዓት (Auto)</label>
                    <input
                      type="text"
                      readOnly
                      value={formatEthiopiaDateTime(liveModalNowMs, { includeSeconds: true, separator: ' · ' })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-800 font-bold text-sm outline-none cursor-not-allowed tabular-nums"
                    />
                    <p className="text-[11px] text-emerald-700 font-semibold">
                      ሲላክ ትክክለኛው የኢትዮጵያ ቀንና ሰዓት በራሱ ይመዘገባል
                    </p>
                  </div>
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">
                      Stay Duration (Days) / ስንት ቀን ይቆያል? *
                    </label>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                      <input
                        type="number"
                        required
                        min={1}
                        max={365}
                        className="w-full sm:w-36 px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 font-bold tabular-nums"
                        value={formData.stayDays}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            stayDays: Math.max(1, Math.min(365, parseInt(e.target.value || '1', 10) || 1)),
                          })
                        }
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[1, 2, 3, 5, 7].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setFormData({ ...formData, stayDays: d })}
                            className={cn(
                              'px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer',
                              formData.stayDays === d
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                            )}
                          >
                            {d} ቀን
                          </button>
                        ))}
                      </div>
                      <span className="text-xs text-slate-500 font-medium sm:ml-auto tabular-nums">
                        መውጫ ቀን:{' '}
                        <strong className="text-slate-800">
                          {formatEthiopiaDate(
                            liveModalNowMs + Math.max(1, Number(formData.stayDays) || 1) * 86400000
                          )}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">ID Card Photo / የመታወቂያ ፎቶ</label>
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-6 bg-slate-50 hover:bg-slate-100 transition-all group relative overflow-hidden">
                    {isSafeImageSrc(formData.idCardUrl) ? (
                      <div className="relative w-full aspect-video rounded-xl overflow-hidden">
                        <img 
                          src={formData.idCardUrl} 
                          alt="ID Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <button 
                          type="button"
                          onClick={() => setFormData({...formData, idCardUrl: ''})}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg shadow-lg hover:bg-red-700 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-4 group-hover:scale-110 transition-transform">
                          {isUploading ? (
                            <Loader2 className="w-8 h-8 text-amber-600 animate-spin" />
                          ) : (
                            <Camera className="w-8 h-8 text-slate-400" />
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-700 mb-1">
                          {isUploading ? 'Uploading...' : 'Take Photo or Upload / ፎቶ አንሳ ወይም ጫን'}
                        </p>
                        <p className="text-xs text-slate-400">Supports Camera & Gallery</p>
                        
                        <div className="mt-4 flex space-x-2">
                          <label className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition flex items-center">
                            <Upload className="w-4 h-4 mr-2" />
                            Gallery
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={handleFileUpload}
                              disabled={isUploading}
                            />
                          </label>
                          <label className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold cursor-pointer hover:bg-amber-700 transition flex items-center shadow-lg shadow-amber-100">
                            <Camera className="w-4 h-4 mr-2" />
                            Camera
                            <input 
                              type="file" 
                              accept="image/*" 
                              capture="environment" 
                              className="hidden" 
                              onChange={handleFileUpload}
                              disabled={isUploading}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button 
                    type="button"
                    disabled={isSubmittingReport}
                    onClick={() =>
                      closeTopOverlay('showReportModal', () => {
                        setShowReportModal(false);
                        setReportFormError(null);
                      })
                    }
                    className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition disabled:opacity-50"
                  >
                    Cancel / ሰርዝ
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmittingReport || isUploading}
                    className="px-8 py-2.5 bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-200 hover:bg-amber-700 transition disabled:opacity-60 flex items-center gap-2"
                  >
                    {isSubmittingReport && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSubmittingReport ? 'Saving... / በማስቀመጥ ላይ...' : 'Submit Report / ሪፖርት ላክ'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Wanted Modal (Regional Police) */}
      <AnimatePresence>
        {showWantedModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => closeTopOverlay('showWantedModal', () => setShowWantedModal(false))}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between shrink-0 gap-2">
                <h3 className="text-base sm:text-xl font-bold text-slate-800 truncate">
                  {editingWantedId ? 'Edit Wanted Person / ተፈላጊን ቀይር' : 'Add Wanted Person / ተፈላጊ ጨምር'}
                </h3>
                <button onClick={() => closeTopOverlay('showWantedModal', () => setShowWantedModal(false))} className="p-2 hover:bg-slate-50 rounded-lg shrink-0">
                  <X className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400" />
                </button>
              </div>
              <form onSubmit={handleAddWanted} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 touch-pan-y">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Full Name / ሙሉ ስም</label>
                  <input 
                    required
                    placeholder="e.g. Abebe Kebede / ለምሳሌ አበበ ከበደ"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-red-500"
                    value={wantedFormData.fullName}
                    onChange={(e) => setWantedFormData({...wantedFormData, fullName: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Description / መግለጫ</label>
                  <textarea 
                    required
                    rows={3}
                    placeholder="Describe why this person is wanted... / ይህ ሰው ለምን እንደሚፈለግ ይግለጹ..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-red-500"
                    value={wantedFormData.description}
                    onChange={(e) => setWantedFormData({...wantedFormData, description: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase">Photo / ፎቶ</label>
                  <div className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-4 sm:p-6 bg-slate-50 hover:bg-slate-100 transition-all group relative overflow-hidden">
                    {isSafeImageSrc(wantedFormData.photoUrl) ? (
                      <div className="relative w-full aspect-square rounded-xl overflow-hidden">
                        <img 
                          src={wantedFormData.photoUrl} 
                          alt="Wanted Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <button 
                          type="button"
                          onClick={() => setWantedFormData({...wantedFormData, photoUrl: ''})}
                          className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg shadow-lg hover:bg-red-700 transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-4 group-hover:scale-110 transition-transform">
                          {isUploading ? (
                            <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
                          ) : (
                            <Camera className="w-8 h-8 text-slate-400" />
                          )}
                        </div>
                        <p className="text-sm font-bold text-slate-700 mb-1">
                          {isUploading ? 'Uploading...' : 'Upload Photo / ፎቶ ጫን'}
                        </p>
                        
                        <div className="mt-4 flex space-x-2">
                          <label className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 cursor-pointer hover:bg-slate-50 transition flex items-center">
                            <Upload className="w-4 h-4 mr-2" />
                            Gallery
                            <input 
                              type="file" 
                              accept="image/*" 
                              className="hidden" 
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file || !user) return;
                                if (!file.type.startsWith('image/') || file.type.toLowerCase().includes('svg')) {
                                  alert('እባክዎ ትክክለኛ ፎቶ (PNG/JPG/WebP) ይምረጡ! / Please choose a valid PNG/JPG/WebP image.');
                                  return;
                                }
                                try {
                                  setIsUploading(true);
                                  
                                  // Lightweight mobile-friendly compression
                                  const options = {
                                    maxSizeMB: 0.18,
                                    maxWidthOrHeight: 720,
                                    initialQuality: 0.78,
                                    useWebWorker: true
                                  };
                                  const compressedFile = await imageCompression(file, options);

                                  const reader = new FileReader();
                                  reader.readAsDataURL(compressedFile);
                                  reader.onloadend = () => {
                                    const base64data = reader.result as string;
                                    setWantedFormData(prev => ({ ...prev, photoUrl: base64data }));
                                    setIsUploading(false);
                                  };
                                } catch (err) {
                                  console.error(err);
                                  alert("Upload failed");
                                  setIsUploading(false);
                                }
                              }}
                              disabled={isUploading}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="pt-4 flex justify-end space-x-3">
                  <button 
                    type="button"
                    onClick={() => closeTopOverlay('showWantedModal', () => setShowWantedModal(false))}
                    className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition"
                  >
                    Cancel / ሰርዝ
                  </button>
                  <button 
                    type="submit"
                    className="px-8 py-2.5 bg-red-600 text-white font-bold rounded-xl shadow-lg shadow-red-200 hover:bg-red-700 transition"
                  >
                    {editingWantedId ? 'Update Wanted / አድስ' : 'Post Wanted / ተፈላጊውን ለጥፍ'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Registration Modal */}
      <AnimatePresence>
        {showUserModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => closeTopOverlay('showUserModal', () => setShowUserModal(false))}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
            >
              <div className="p-4 sm:p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-950 text-white gap-2">
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-extrabold text-white truncate">የፖሊስ ተጠቃሚ መመዝገቢያ / Register Police User</h3>
                  <p className="text-[11px] sm:text-xs text-amber-300 font-medium mt-0.5 truncate">ዩዘርኔም፣ ፓስዎርድና የስራ አድራሻ በመምረጥ ቀጥታ አካውንት ይክፈቱ</p>
                </div>
                <button onClick={() => closeTopOverlay('showUserModal', () => setShowUserModal(false))} className="p-2 hover:bg-white/10 rounded-lg text-slate-300 shrink-0">
                  <X className="w-5 h-5 sm:w-6 sm:h-6" />
                </button>
              </div>
              <form onSubmit={handleRegisterPolice} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 touch-pan-y">
                {userRegisterError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 font-medium flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{userRegisterError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 uppercase">Full Name / ሙሉ ስም *</label>
                    <input 
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                      placeholder="Officer Full Name"
                      value={userFormData.fullName}
                      onChange={(e) => setUserFormData({...userFormData, fullName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 uppercase">Phone / ስልክ *</label>
                    <input 
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                      placeholder="09..."
                      value={userFormData.phoneNumber}
                      onChange={(e) => setUserFormData({...userFormData, phoneNumber: e.target.value})}
                    />
                  </div>
                </div>

                {/* Hierarchical Address + Oversight Level */}
                <div className="p-4 bg-slate-50/90 rounded-2xl border border-slate-200 space-y-4">
                  {/* Oversight Level Selector (City/Zone, Wereda, Kebele) */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 uppercase">
                      የቁጥጥር ደረጃ / Police Oversight Level *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const isZone = userFormData.jurisdiction.locationType === 'zone';
                          setUserFormData({
                            ...userFormData,
                            role: isZone ? 'zone_police' : 'city_police',
                            jurisdiction: {
                              ...userFormData.jurisdiction,
                              wereda: '',
                              kebele: '',
                            }
                          });
                        }}
                        className={cn(
                          "py-2.5 px-3 rounded-xl border text-xs font-bold transition text-left",
                          (userFormData.role === 'city_police' || userFormData.role === 'zone_police')
                            ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:border-amber-300"
                        )}
                      >
                        {userFormData.jurisdiction.locationType === 'zone'
                          ? (isSpecialWeredaZone(userFormData.jurisdiction.zone)
                            ? 'የልዩ ወረዳ ፖሊስ (Special Wereda)'
                            : 'የዞን ፖሊስ (Zone)')
                          : 'የከተማ ፖሊስ (City)'}
                        <span className="block text-[10px] font-medium opacity-85 mt-0.5">
                          {isSpecialWeredaZone(userFormData.jurisdiction.zone)
                            ? 'ሙሉ ልዩ ወረዳ'
                            : 'ሙሉ ከተማ / ዞን'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const hasWeredas = isWeredaRequiredForAddress(userFormData.jurisdiction);
                          setUserFormData({
                            ...userFormData,
                            role: hasWeredas ? 'wereda_police' : 'kebele_police',
                            jurisdiction: {
                              ...userFormData.jurisdiction,
                              kebele: hasWeredas ? '' : userFormData.jurisdiction.kebele,
                            }
                          });
                        }}
                        disabled={!isWeredaRequiredForAddress(userFormData.jurisdiction)}
                        className={cn(
                          "py-2.5 px-3 rounded-xl border text-xs font-bold transition text-left",
                          userFormData.role === 'wereda_police'
                            ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:border-amber-300",
                          !isWeredaRequiredForAddress(userFormData.jurisdiction) &&
                            "opacity-45 cursor-not-allowed"
                        )}
                      >
                        የወረዳ ፖሊስ (Wereda)
                        <span className="block text-[10px] font-medium opacity-85 mt-0.5">
                          {!isWeredaRequiredForAddress(userFormData.jurisdiction)
                            ? (isSpecialWeredaZone(userFormData.jurisdiction.zone) ? 'ራሱ ልዩ ወረዳ ነው' : 'ወረዳ የለውም')
                            : 'በተመረጠው ወረዳ ብቻ'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setUserFormData({
                            ...userFormData,
                            role: 'kebele_police',
                          })
                        }
                        className={cn(
                          "py-2.5 px-3 rounded-xl border text-xs font-bold transition text-left",
                          userFormData.role === 'kebele_police'
                            ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-200 hover:border-amber-300"
                        )}
                      >
                        የቀበሌ ፖሊስ (Kebele)
                        <span className="block text-[10px] font-medium opacity-85 mt-0.5">
                          በራሱ ቀበሌ ብቻ
                        </span>
                      </button>
                    </div>
                  </div>

                  <AddressSelector
                    value={userFormData.jurisdiction}
                    onChange={(nextAddr) => {
                      let nextRole = userFormData.role;
                      const nextHasWeredas = isWeredaRequiredForAddress(nextAddr);

                      if (nextRole === 'city_police' || nextRole === 'zone_police') {
                        nextRole = nextAddr.locationType === 'zone' ? 'zone_police' : 'city_police';
                      } else if (nextRole === 'wereda_police' && !nextHasWeredas) {
                        nextRole = 'kebele_police';
                      }

                      setUserFormData({
                        ...userFormData,
                        role: nextRole,
                        jurisdiction: nextAddr,
                      });
                    }}
                    theme="light"
                    hideSubLevels={userFormData.role === 'city_police' || userFormData.role === 'zone_police'}
                    hideKebele={userFormData.role === 'wereda_police'}
                    requireWereda={
                      (userFormData.role === 'wereda_police' || userFormData.role === 'kebele_police') &&
                      isWeredaRequiredForAddress(userFormData.jurisdiction)
                    }
                    requireKebele={userFormData.role === 'kebele_police'}
                  />
                </div>

                {/* Username, Email & Password */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 uppercase">Username / ዩዘርኔም *</label>
                    <input 
                      type="text"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm font-mono"
                      placeholder="e.g. assosa_k1"
                      value={userFormData.username}
                      onChange={(e) => {
                        setUserRegisterError(null);
                        setUserFormData({...userFormData, username: e.target.value});
                      }}
                    />
                    <span className="text-[10px] text-slate-500 block">
                      በእንግሊዝኛ ፊደላትና ቁጥሮች ብቻ (a-z, 0-9, _, ., -)
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 uppercase">Email / ኢሜል (Optional)</label>
                    <input 
                      type="email"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm"
                      placeholder={userFormData.username ? `${userFormData.username.trim().toLowerCase().replace(/\s+/g, '_')}@bgpolice.et` : 'officer@bgpolice.et'}
                      value={userFormData.email}
                      onChange={(e) => setUserFormData({...userFormData, email: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 uppercase">Password / የይለፍ ቃል *</label>
                  <input 
                    type="text"
                    required
                    minLength={6}
                    placeholder="ቢያንስ 6 ፊደላት ወይም ቁጥሮች (Min 6 chars)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white outline-none focus:ring-2 focus:ring-amber-500 text-sm font-mono"
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({...userFormData, password: e.target.value})}
                  />
                  <p className="text-[11px] text-slate-500">
                    የፖሊስ አባሉ በዚህ ዩዘርኔም (ወይም ኢሜል) እና የይለፍ ቃል ወዲያውኑ ወደ ሲስተሙ መግባት ይችላል፤ በሞላላቸው አድራሻ መሰረትም ከአልጋ ቤቶች የሚላኩ ሪፖርቶች ይደርሳቸዋል።
                  </p>
                </div>

                <div className="pt-4 flex justify-end space-x-3 border-t border-slate-100">
                  <button 
                    type="button"
                    onClick={() => closeTopOverlay('showUserModal', () => setShowUserModal(false))}
                    className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition"
                  >
                    Cancel / ሰርዝ
                  </button>
                  <button 
                    type="submit"
                    disabled={isUploading}
                    className="px-8 py-2.5 bg-amber-600 text-white font-bold rounded-xl shadow-lg shadow-amber-200 hover:bg-amber-700 transition flex items-center disabled:opacity-50"
                  >
                    {isUploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                    Save Officer / አባልን መዝግብ
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report Detail Modal */}
      <AnimatePresence>
        {selectedReport && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 report-modal-overlay">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => closeTopOverlay('selectedReport', () => setSelectedReport(null))}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm report-modal-backdrop"
            />
            <motion.div 
              id="printable-report"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className={cn(
                'relative w-full bg-white shadow-2xl overflow-hidden flex flex-col transition-all print:relative print:inset-auto print:h-auto print:max-h-none print:max-w-2xl print:rounded-2xl',
                reportDetailFullscreen
                  ? 'fixed inset-0 z-10 h-[100dvh] max-w-none max-h-none rounded-none'
                  : 'max-w-2xl rounded-2xl max-h-[90vh]'
              )}
            >
              <div className="p-4 sm:p-6 print:p-2 print:pb-2 border-b border-slate-100 print:border-slate-300 flex items-center justify-between bg-slate-50 print:bg-white shrink-0 gap-2">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 print:w-9 print:h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center overflow-hidden shrink-0">
                    {isSafeImageSrc(config.logoUrl) ? (
                      <img
                        src={config.logoUrl!}
                        alt="Police Logo"
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Shield className="w-6 h-6 text-amber-600" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg print:text-sm font-bold text-slate-800 truncate">የእንግዳ መረጃ ዝርዝር / Guest Details</h3>
                    <p className="text-[11px] print:text-[10px] text-slate-500 font-medium truncate">ቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን • Report ID: {selectedReport.id}</p>
                  </div>
                </div>
                <div className="hidden print:block text-right text-[9px] text-slate-500 shrink-0 tabular-nums leading-tight">
                  <p className="font-bold text-slate-700">የታተመበት / Printed</p>
                  <p>{formatEthiopiaDateTime(getAccurateNow())}</p>
                </div>
                <div className="flex items-center space-x-2 no-print shrink-0">
                  <button
                    type="button"
                    onClick={() => setReportDetailFullscreen((prev) => !prev)}
                    className="p-2 hover:bg-slate-200 text-slate-600 hover:text-slate-900 rounded-lg transition cursor-pointer"
                    title={reportDetailFullscreen ? 'መደበኛ መጠን / Exit Fullscreen' : 'ሙሉ ስክሪን / Fullscreen'}
                  >
                    {reportDetailFullscreen ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>
                  <button 
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition shadow-sm cursor-pointer"
                    title="Print / አትም"
                  >
                    <Printer className="w-4 h-4" />
                    <span>አትም / Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => closeTopOverlay('selectedReport', () => setSelectedReport(null))}
                    className="p-2 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                  >
                    <X className="w-5 h-5 text-slate-500" />
                  </button>
                </div>
              </div>
              {(() => {
                const stay = getGuestStayInfo(selectedReport);
                const canManageStay = canManageReportStay(selectedReport);
                const currentAccMs = getAccurateNowMs();
                const previewBaseMs = Math.max(
                  stay.expectedCheckOutDate?.getTime() || currentAccMs,
                  currentAccMs
                );
                const previewNewExpected = new Date(
                  previewBaseMs + Math.max(1, extendDaysInput) * 86400000
                );
                const isLeavingEarlyNow =
                  stay.expectedCheckOutDate !== null &&
                  currentAccMs < stay.expectedCheckOutDate.getTime();

                return (
                  <div className="report-modal-body p-4 md:p-8 print:p-0 print:pt-2.5 space-y-5 print:space-y-2.5 overflow-y-auto flex-1 touch-pan-y">
                    <div
                      className={cn(
                        'p-3.5 print:p-2 rounded-2xl print:rounded-lg border flex flex-wrap items-center justify-between gap-3 print:gap-2',
                        stay.isCheckedOut
                          ? 'bg-slate-100 border-slate-300 text-slate-800'
                          : stay.isOverdue
                            ? 'bg-rose-50 border-rose-300 text-rose-950'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            'w-2.5 h-2.5 rounded-full shrink-0',
                            stay.isCheckedOut
                              ? 'bg-slate-500'
                              : stay.isOverdue
                                ? 'bg-rose-600 animate-pulse'
                                : 'bg-emerald-600'
                          )}
                        />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm print:text-[11px] font-extrabold">
                            {stay.isCheckedOut
                              ? 'እንግዳው ከሆቴሉ ወጥቷል (አሁን ሆቴሉ ውስጥ የለም) / Guest Has Left Hotel'
                              : stay.isOverdue
                                ? `መውጫ ቀኑ አልፏል (${stay.overdueLabel}) — ሆቴሉ ውስጥ ይኖራል ወይስ ወጥቷል?`
                                : 'እንግዳው አሁን ሆቴሉ ውስጥ ይገኛል (Active / Present in Hotel)'}
                          </p>
                          {stay.actualCheckOutDate ? (
                            <p className="text-[11px] print:text-[10px] opacity-80 tabular-nums">
                              የወጡበት ቀንና ሰዓት: {formatEthiopiaDateTime(stay.actualCheckOutDate)}
                            </p>
                          ) : stay.expectedCheckOutDate ? (
                            <p className="text-[11px] print:text-[10px] opacity-80 tabular-nums">
                              የታቀደ መውጫ ቀን: {formatEthiopiaDateTime(stay.expectedCheckOutDate)}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <span className={cn('px-2.5 py-1 print:px-2 print:py-0.5 rounded-lg border text-xs print:text-[10px] font-extrabold', stay.badgeTone)}>
                        {stay.badgeText}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-[1.25fr_0.95fr] gap-8 print:gap-4 print:items-start">
                      <div className="space-y-6 print:space-y-2.5">
                      <section className="print:border print:border-slate-200 print:rounded-lg print:p-2">
                        <h4 className="text-[10px] print:text-[9px] font-bold text-slate-400 print:text-slate-600 uppercase tracking-widest mb-3 print:mb-1.5 print:border-b print:border-slate-100 print:pb-0.5">Identity / ማንነት</h4>
                        <div className="space-y-3 print:space-y-1">
                          <DetailRow label="Full Name / ሙሉ ስም" value={selectedReport.guestName} />
                          <DetailRow label="ID / Passport No." value={selectedReport.idNumber || 'Not provided / አልተገለጸም'} />
                          <DetailRow label="Phone / ስልክ" value={selectedReport.phoneNumber} />
                          <DetailRow label="Nationality / ዜግነት" value={selectedReport.nationality} />
                        </div>
                      </section>
                      <section className="print:border print:border-slate-200 print:rounded-lg print:p-2">
                        <h4 className="text-[10px] print:text-[9px] font-bold text-slate-400 print:text-slate-600 uppercase tracking-widest mb-3 print:mb-1.5 print:border-b print:border-slate-100 print:pb-0.5">Visit & Stay Info / የጉብኝት እና የቆይታ መረጃ</h4>
                        <div className="space-y-3 print:space-y-1">
                          <DetailRow label="Origin / የመጣበት" value={selectedReport.origin} />
                          <DetailRow label="Purpose / ጉዳይ" value={selectedReport.purpose} />
                          <DetailRow label="Room / ክፍል" value={selectedReport.roomNumber} />
                          {stay.checkInDate && (
                            <DetailRow
                              label="Check-in / የገባበት ቀን"
                              value={formatEthiopiaDateTime(stay.checkInDate)}
                            />
                          )}
                          {stay.stayDays !== null && (
                            <DetailRow
                              label="Stay Days / የቆይታ ቀናት"
                              value={`${stay.stayDays} ቀን${stay.extendedDays > 0 ? ` (+${stay.extendedDays} የተራዘመ)` : ''}`}
                            />
                          )}
                          {stay.expectedCheckOutDate && (
                            <DetailRow
                              label="Expected Out / የሚወጣበት"
                              value={formatEthiopiaDateTime(stay.expectedCheckOutDate)}
                            />
                          )}
                          {stay.actualCheckOutDate && (
                            <DetailRow
                              label="Checked Out / የወጣበት ቀን"
                              value={formatEthiopiaDateTime(stay.actualCheckOutDate)}
                            />
                          )}
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-sm print:text-[11px] text-slate-500">Stay Status / ሁኔታ</span>
                            <span className={cn('px-2.5 py-0.5 print:px-1.5 print:py-0 rounded-md border text-xs print:text-[10px] font-semibold', stay.badgeTone)}>
                              {stay.badgeText}
                            </span>
                          </div>
                        </div>
                      </section>
                      <section className="print:border print:border-slate-200 print:rounded-lg print:p-2">
                        <h4 className="text-[10px] print:text-[9px] font-bold text-slate-400 print:text-slate-600 uppercase tracking-widest mb-3 print:mb-1.5 print:border-b print:border-slate-100 print:pb-0.5">Hotel Info / የሆቴል መረጃ</h4>
                        <div className="space-y-3 print:space-y-1">
                          <DetailRow label="Hotel / ሆቴል" value={selectedReport.hotelName} />
                          <DetailRow 
                            label="Location / አድራሻ" 
                            value={formatAddressSummary(selectedReport.hotelAddress)} 
                          />
                          {profile?.role !== 'receptionist' && (() => {
                            const reportHotel = allUsers.find(
                              (u) => (u.uid || u.id) === selectedReport.receptionistUid
                            );
                            if (!reportHotel) return null;
                            const copyKey = `detail-hotel-${selectedReport.id}`;
                            const isCopied = copiedField === `phone-${copyKey}`;
                            return (
                              <>
                                {reportHotel.fullName && (
                                  <DetailRow label="Receptionist / ኃላፊ" value={reportHotel.fullName} />
                                )}
                                <div className="flex justify-between items-center gap-2">
                                  <span className="text-sm print:text-[11px] text-slate-500 shrink-0">Hotel Phone / ስልክ</span>
                                  {reportHotel.phoneNumber ? (
                                    <div className="flex items-center gap-1.5">
                                      <a
                                        href={`tel:${sanitizePhoneHref(reportHotel.phoneNumber)}`}
                                        className="text-sm print:text-[11px] font-bold text-amber-700 print:text-slate-900 hover:underline print:no-underline inline-flex items-center gap-1 tabular-nums"
                                      >
                                        <Phone className="w-3.5 h-3.5 print:w-3 print:h-3" />
                                        {reportHotel.phoneNumber}
                                      </a>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyPhoneNumber(reportHotel.phoneNumber, copyKey)}
                                        className="no-print px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-amber-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        {isCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                                        {isCopied ? 'ተገልብጧል' : 'ኮፒ'}
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-sm print:text-[11px] text-slate-400">አልተገለጸም</span>
                                  )}
                                </div>
                              </>
                            );
                          })()}
                        </div>
                      </section>
                    </div>
                    <div className="space-y-5 print:space-y-2.5">
                      <div>
                        <h4 className="text-[10px] print:text-[9px] font-bold text-slate-400 print:text-slate-600 uppercase tracking-widest mb-3 print:mb-1.5">ID Document / መታወቂያ</h4>
                        <div
                          className="aspect-[4/3] print:aspect-auto print:h-[195px] bg-slate-100 print:bg-white rounded-2xl print:rounded-lg border-2 print:border border-dashed print:border-solid border-slate-200 print:border-slate-300 flex items-center justify-center overflow-hidden group relative cursor-pointer"
                          onClick={() => isSafeImageSrc(selectedReport.idCardUrl) && setEnlargedImage(selectedReport.idCardUrl)}
                        >
                          {isSafeImageSrc(selectedReport.idCardUrl) ? (
                            <img 
                              src={selectedReport.idCardUrl} 
                              alt="ID Card" 
                              className="w-full h-full object-cover print:object-contain"
                              referrerPolicy="no-referrer"
                            />
                          ) : isLoadingSelectedPhoto ? (
                            <div className="text-center p-6 print:p-3">
                              <Loader2 className="w-8 h-8 text-amber-600 animate-spin mx-auto mb-2" />
                              <p className="text-xs text-slate-500 font-semibold">ፎቶ በመጫን ላይ... / Loading ID photo...</p>
                            </div>
                          ) : (
                            <div className="text-center p-6 print:p-3">
                              <FileText className="w-12 h-12 print:w-8 print:h-8 text-slate-300 mx-auto mb-2" />
                              <p className="text-xs print:text-[11px] text-slate-400">No ID photo uploaded / የመታወቂያ ፎቶ የለም</p>
                            </div>
                          )}
                          {isSafeImageSrc(selectedReport.idCardUrl) && (
                            <div className="no-print absolute inset-x-0 bottom-3 flex justify-center md:inset-0 md:bottom-0 md:bg-slate-900/40 md:opacity-0 md:group-hover:opacity-100 transition md:items-center">
                              <button 
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEnlargedImage(selectedReport.idCardUrl);
                                }}
                                className="px-4 py-2 bg-white/95 text-slate-900 rounded-xl font-bold text-xs sm:text-sm shadow-xl flex items-center"
                              >
                                <ZoomIn className="w-4 h-4 mr-2" />
                                View Full Size
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {stayActionFeedback && (
                        <div
                          className={cn(
                            'no-print p-3 rounded-xl border text-xs font-semibold',
                            stayActionFeedback.type === 'success'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          )}
                        >
                          {stayActionFeedback.text}
                        </div>
                      )}

                      {canManageStay && !stay.isCheckedOut && (
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 no-print">
                          <h4 className="text-xs font-bold text-slate-800">
                            የቆይታ ቀን ማስተካከያ / Extend or Check Out
                          </h4>
                          <div className="space-y-2">
                            <label className="text-[11px] font-semibold text-slate-600 block">
                              ከተባለው ቀን አሳልፎ የሚቆይ ከሆነ ቀን አራዝም (Extend Days):
                            </label>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {[1, 2, 3].map((d) => (
                                <button
                                  key={d}
                                  type="button"
                                  onClick={() => setExtendDaysInput(d)}
                                  className={cn(
                                    'px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer',
                                    extendDaysInput === d
                                      ? 'bg-amber-600 text-white border-amber-600'
                                      : 'bg-white text-slate-700 border-slate-200'
                                  )}
                                >
                                  +{d} ቀን
                                </button>
                              ))}
                              <input
                                type="number"
                                min={1}
                                max={365}
                                value={extendDaysInput}
                                onChange={(e) =>
                                  setExtendDaysInput(Math.max(1, Math.min(365, parseInt(e.target.value || '1', 10) || 1)))
                                }
                                className="w-16 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold tabular-nums"
                              />
                              <button
                                type="button"
                                disabled={isUpdatingStay}
                                onClick={() => handleExtendGuestStay(selectedReport, extendDaysInput)}
                                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition disabled:opacity-50 cursor-pointer"
                              >
                                ቀን አራዝም / Extend
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              አዲሱ መውጫ ቀን: {formatEthiopiaDate(previewNewExpected)}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-200">
                            <button
                              type="button"
                              disabled={isUpdatingStay}
                              onClick={() => handleCheckOutGuest(selectedReport)}
                              className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                            >
                              <LogOut className="w-3.5 h-3.5 text-emerald-400" />
                              {isLeavingEarlyNow
                                ? 'ከተባለው ቀን ቀድሞ ወጥቷል ብለህ መዝግብ / Mark Early Check-Out'
                                : 'እንግዳው ወጥቷል ብለህ መዝግብ / Mark Checked Out'}
                            </button>
                          </div>
                        </div>
                      )}

                      {canManageStay && stay.isCheckedOut && (
                        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 no-print">
                          <h4 className="text-xs font-bold text-slate-800">
                            እንግዳው አሁንም ሆቴሉ ውስጥ አለ? / Re-activate Stay
                          </h4>
                          <p className="text-[11px] text-slate-600">
                            እንግዳው በስህተት ወጥቷል ተብሎ ከተመዘገበ ወይም ተመልሶ ከገባ «ሆቴሉ ውስጥ አለ» ብለው ይመልሱ።
                          </p>
                          <button
                            type="button"
                            disabled={isUpdatingStay}
                            onClick={() => handleReactivateGuest(selectedReport)}
                            className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            እንግዳው ሆቴሉ ውስጥ አለ (Active መልስ) / Mark Present Again
                          </button>
                        </div>
                      )}

                      {selectedReport.isWantedMatch && profile?.role !== 'receptionist' && (
                        <div className="p-4 print:p-2 bg-red-50 border border-red-100 print:border-red-300 rounded-2xl print:rounded-lg flex items-start">
                          <ShieldAlert className="w-6 h-6 print:w-4 print:h-4 text-red-600 mr-3 print:mr-2 shrink-0" />
                          <div>
                            <p className="text-sm print:text-xs font-bold text-red-700">Wanted Person Alert!</p>
                            <p className="text-xs print:text-[10px] text-red-600 mt-1 print:mt-0.5">This guest matches a profile in the regional wanted database.</p>
                          </div>
                        </div>
                      )}

                      <div className="hidden print:block p-2 rounded-lg border border-slate-200 bg-slate-50/70 text-[10px] text-slate-600 space-y-1.5">
                        <p className="font-bold text-slate-800">ማረጋገጫ / Official Verification</p>
                        <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                          <span>የተመዘገበበት ሆቴል: {selectedReport.hotelName || '—'}</span>
                          <span>ፊርማ / Signature: ______________</span>
                        </div>
                      </div>
                    </div>
                    </div>

                    <div className="hidden print:flex items-center justify-between pt-2 border-t border-slate-200 text-[9px] text-slate-500 tabular-nums">
                      <span>ቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን · ቤጉ እንግዳ (Begu Engeda)</span>
                      <span>ገጽ 1 / 1</span>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* User Credentials & Hotel Info Edit Modal */}
      <AnimatePresence>
        {selectedHotelCredentials && profile?.role === 'regional_police' && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() =>
                closeTopOverlay('selectedHotelCredentials', () => {
                  setSelectedHotelCredentials(null);
                  setEditingPasswordMode(false);
                  setNewPasswordInput('');
                  setOldPasswordInput('');
                  setNeedsOldPasswordPrompt(false);
                  setIsEditingHotelDetails(false);
                  setHotelEditFeedback(null);
                })
              }
              className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col border border-slate-200"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white flex items-center justify-between shrink-0 gap-2">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Key className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-white truncate">
                      {selectedHotelCredentials.role === 'receptionist'
                        ? selectedHotelCredentials.hotelName || 'የሆቴል መረጃና የይለፍ ቃል'
                        : 'የፖሊስ አባል መረጃና የይለፍ ቃል'}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-amber-200/80 truncate">
                      Hotel Details, Username & Password Management
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {(selectedHotelCredentials.role === 'receptionist' || profile?.role === 'regional_police') && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!isEditingHotelDetails) {
                          openHotelCredentialsModal(selectedHotelCredentials, true);
                        } else {
                          setIsEditingHotelDetails(false);
                          setHotelEditFeedback(null);
                        }
                      }}
                      className={cn(
                        'px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition cursor-pointer',
                        isEditingHotelDetails
                          ? 'bg-white/20 text-white hover:bg-white/30'
                          : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                      )}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {isEditingHotelDetails ? 'እይታ / View' : 'መረጃ ቀይር / Edit'}
                    </button>
                  )}
                  <button
                    onClick={() =>
                      closeTopOverlay('selectedHotelCredentials', () => {
                        setSelectedHotelCredentials(null);
                        setEditingPasswordMode(false);
                        setNewPasswordInput('');
                        setOldPasswordInput('');
                        setNeedsOldPasswordPrompt(false);
                        setIsEditingHotelDetails(false);
                        setHotelEditFeedback(null);
                      })
                    }
                    className="p-2 hover:bg-white/10 rounded-xl text-white/80 hover:text-white transition shrink-0 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 touch-pan-y custom-scrollbar">
                {hotelEditFeedback && (
                  <div
                    className={cn(
                      'p-3 rounded-xl border text-xs font-medium',
                      hotelEditFeedback.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    )}
                  >
                    {hotelEditFeedback.text}
                  </div>
                )}

                {isEditingHotelDetails ? (
                  <form onSubmit={handleUpdateHotelDetails} className="space-y-4">
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-950">
                      የሆቴሉን ስም፣ የኃላፊውን መረጃ፣ አድራሻ፣ ዩዘርኔም እና የይለፍ ቃል በቀጥታ ማስተካከል ይችላሉ።
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedHotelCredentials.role === 'receptionist' && (
                        <div className="sm:col-span-2">
                          <label className="text-xs font-semibold text-slate-700 block mb-1">
                            የሆቴሉ / ማረፊያው ስም (Hotel Name)
                          </label>
                          <input
                            type="text"
                            required
                            value={hotelEditForm.hotelName}
                            onChange={(e) => setHotelEditForm((prev) => ({ ...prev, hotelName: e.target.value }))}
                            className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                          />
                        </div>
                      )}

                      <div>
                        <label className="text-xs font-semibold text-slate-700 block mb-1">
                          የኃላፊው / ሪሴፕሽኑ ስም (Full Name)
                        </label>
                        <input
                          type="text"
                          required
                          value={hotelEditForm.fullName}
                          onChange={(e) => setHotelEditForm((prev) => ({ ...prev, fullName: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-700 block mb-1">
                          ስልክ ቁጥር (Phone Number)
                        </label>
                        <input
                          type="text"
                          value={hotelEditForm.phoneNumber}
                          onChange={(e) => setHotelEditForm((prev) => ({ ...prev, phoneNumber: e.target.value }))}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-700 block mb-1">
                          ዩዘርኔም (Username)
                        </label>
                        <input
                          type="text"
                          value={hotelEditForm.username}
                          onChange={(e) => setHotelEditForm((prev) => ({ ...prev, username: e.target.value }))}
                          placeholder="ለምሳሌ: assosa_hotel"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-medium outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-700 block mb-1">
                          ኢሜል (Email)
                        </label>
                        <input
                          type="email"
                          required
                          readOnly={!selectedHotelCredentials.isPreRegistered}
                          value={selectedHotelCredentials.isPreRegistered ? hotelEditForm.email : (selectedHotelCredentials.email || hotelEditForm.email)}
                          onChange={(e) => {
                            if (selectedHotelCredentials.isPreRegistered) {
                              setHotelEditForm((prev) => ({ ...prev, email: e.target.value }));
                            }
                          }}
                          className={cn(
                            'w-full px-3 py-2 border rounded-xl text-xs font-mono font-medium outline-none',
                            selectedHotelCredentials.isPreRegistered
                              ? 'bg-slate-50 border-slate-300 focus:ring-2 focus:ring-amber-500 focus:bg-white'
                              : 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                          )}
                        />
                        {!selectedHotelCredentials.isPreRegistered && (
                          <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                            የመግቢያ ኢሜል ከFirebase Auth ጋር የተያያዘ ስለሆነ አይቀየርም፤ ከላይ ያለውን «ዩዘርኔም» በነፃነት መቀየር ይችላሉ።
                          </p>
                        )}
                      </div>

                      <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2 text-xs text-slate-600 font-semibold">
                        <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          የይለፍ ቃል በዚህ ቅጽ አይቀየርም። ተጠቃሚው ራሱ ከመቼት (Settings) ውስጥ በፈለገው ጊዜ መቀየር ይችላል።
                        </span>
                      </div>
                    </div>

                    {(selectedHotelCredentials.role === 'receptionist' ||
                      ['zone_police', 'city_police', 'wereda_police', 'kebele_police'].includes(
                        selectedHotelCredentials.role
                      )) && (
                      <div className="pt-2 border-t border-slate-200">
                        <label className="text-xs font-semibold text-slate-700 block mb-2">
                          {selectedHotelCredentials.role === 'receptionist'
                            ? 'የሆቴሉ አድራሻ (Hotel Address)'
                            : 'የፖሊስ የስራ ክልል (Police Jurisdiction)'}
                        </label>
                        <AddressSelector
                          value={hotelEditForm.hotelAddress}
                          onChange={(nextAddr) =>
                            setHotelEditForm((prev) => ({ ...prev, hotelAddress: nextAddr }))
                          }
                          theme="light"
                          hideSubLevels={
                            selectedHotelCredentials.role === 'city_police' ||
                            selectedHotelCredentials.role === 'zone_police'
                          }
                          hideKebele={selectedHotelCredentials.role === 'wereda_police'}
                          requireWereda={
                            (selectedHotelCredentials.role === 'receptionist' ||
                              selectedHotelCredentials.role === 'wereda_police' ||
                              selectedHotelCredentials.role === 'kebele_police') &&
                            isWeredaRequiredForAddress(hotelEditForm.hotelAddress)
                          }
                          requireKebele={
                            selectedHotelCredentials.role === 'receptionist' ||
                            selectedHotelCredentials.role === 'kebele_police'
                          }
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingHotelDetails(false);
                          setHotelEditFeedback(null);
                        }}
                        className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        ሰርዝ / Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSavingHotelDetails}
                        className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                      >
                        {isSavingHotelDetails ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        ለውጦችን አስቀምጥ / Save Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {/* Admin Notice */}
                    <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 text-xs text-amber-950 space-y-1">
                      <p className="font-bold flex items-center text-amber-900">
                        <Sparkles className="w-4 h-4 mr-1.5 text-amber-600" />
                        የፖሊስ መቆጣጠሪያ መመሪያ / Access Notice:
                      </p>
                      <p className="text-slate-700 leading-relaxed">
                        የሆቴሉን መረጃ፣ ዩዘርኔም እና የይለፍ ቃል መመልከት፣ ኮፒ አድርገው መላክ ወይም ከላይ <b>"መረጃ ቀይር / Edit"</b> የሚለውን ተጭነው ማስተካከል ይችላሉ።
                      </p>
                    </div>

                    {/* Profile Information Box */}
                    <div className="bg-slate-50 rounded-2xl p-4 space-y-2.5 border border-slate-200/80">
                      <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                        <span className="text-slate-500 font-semibold">
                          {selectedHotelCredentials.role === 'receptionist' ? 'የሆቴሉ / ማረፊያው ስም:' : 'የተጠቃሚው ሙሉ ስም:'}
                        </span>
                        <span className="font-bold text-slate-900">
                          {selectedHotelCredentials.hotelName || selectedHotelCredentials.fullName}
                        </span>
                      </div>

                      {selectedHotelCredentials.role === 'receptionist' && selectedHotelCredentials.hotelName && (
                        <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                          <span className="text-slate-500 font-semibold">የኃላፊው / ሪሴፕሽኑ ስም:</span>
                          <span className="font-semibold text-slate-800">{selectedHotelCredentials.fullName}</span>
                        </div>
                      )}

                      <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                        <span className="text-slate-500 font-semibold">ድርሻ / Role:</span>
                        <span className="font-semibold px-2 py-0.5 bg-amber-100 text-amber-900 rounded text-[11px] uppercase">
                          {selectedHotelCredentials.role?.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-xs pb-2 border-b border-slate-200/60">
                        <span className="text-slate-500 font-semibold">ስልክ ቁጥር:</span>
                        <a href={`tel:${sanitizePhoneHref(selectedHotelCredentials.phoneNumber)}`} className="font-semibold text-amber-700 hover:underline">
                          {selectedHotelCredentials.phoneNumber || 'ያልተሞላ'}
                        </a>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-500 font-semibold">አድራሻ / Location:</span>
                        <span className="font-semibold text-slate-700 text-right">
                          {selectedHotelCredentials.role === 'receptionist'
                            ? formatAddressSummary(selectedHotelCredentials.hotelAddress)
                            : formatAddressSummary(selectedHotelCredentials.policeJurisdiction || selectedHotelCredentials.jurisdiction)}
                        </span>
                      </div>
                    </div>

                    {/* Login Credentials Box */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                        የመግቢያ መረጃዎች / Login Access Credentials
                      </h4>

                      {/* Username Box */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                            Username (ዩዘርኔም)
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-900 truncate block">
                            {selectedHotelCredentials.username || 'ያልተመዘገበ (Not set)'}
                          </span>
                        </div>
                        {selectedHotelCredentials.username && (
                          <button
                            onClick={() => handleCopyEmail(selectedHotelCredentials.username)}
                            className="px-3 py-1.5 bg-white hover:bg-slate-100 rounded-xl text-slate-700 border border-slate-200 text-xs font-semibold flex items-center shadow-2xs transition cursor-pointer shrink-0"
                            title="Copy Username"
                          >
                            <Copy className="w-3.5 h-3.5 mr-1" />
                            ኮፒ
                          </button>
                        )}
                      </div>

                      {/* Email Box */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">
                            Email (ኢሜል መለያ)
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-900 truncate block">{selectedHotelCredentials.email}</span>
                        </div>
                        <button
                          onClick={() => handleCopyEmail(selectedHotelCredentials.email)}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 rounded-xl text-slate-700 border border-slate-200 text-xs font-semibold flex items-center shadow-2xs transition cursor-pointer shrink-0"
                          title="Copy Email"
                        >
                          <Copy className="w-3.5 h-3.5 mr-1" />
                          ኮፒ
                        </button>
                      </div>

                      {/* Password Box */}
                      <div className="p-4 bg-amber-50/80 border-2 border-amber-400 rounded-2xl flex flex-col space-y-3 shadow-sm">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] text-amber-900 font-bold block uppercase tracking-wider flex items-center">
                              <Key className="w-3.5 h-3.5 mr-1 text-amber-600" />
                              የተመዘገበው የይለፍ ቃል (Password)
                            </span>
                            <span className="font-mono text-lg font-extrabold text-amber-950 tracking-wider break-all">
                              {selectedHotelCredentials.password ||
                                selectedHotelCredentials.initialPassword ||
                                '••••••••'}
                            </span>
                          </div>
                          {Boolean(selectedHotelCredentials.password || selectedHotelCredentials.initialPassword) && (
                            <button
                              onClick={() => handleCopyPassword(selectedHotelCredentials.password || selectedHotelCredentials.initialPassword || '')}
                              className={cn(
                                'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center shadow-sm transition shrink-0 cursor-pointer',
                                copiedPassword ? 'bg-green-600 text-white' : 'bg-amber-600 hover:bg-amber-700 text-white'
                              )}
                            >
                              {copiedPassword ? <Check className="w-4 h-4 mr-1.5" /> : <Copy className="w-4 h-4 mr-1.5" />}
                              {copiedPassword ? 'ተገልብጧል!' : 'ኮፒ አድርግ'}
                            </button>
                          )}
                        </div>

                        {/* Admin explicit password update & optional reset email */}
                        {!editingPasswordMode ? (
                          <div className="pt-2 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2">
                            {!selectedHotelCredentials.isPreRegistered &&
                            selectedHotelCredentials.email &&
                            !String(selectedHotelCredentials.email).toLowerCase().endsWith('@bgpolice.et') ? (
                              <button
                                type="button"
                                disabled={isSendingResetEmail}
                                onClick={() => handleSendPasswordResetLink(selectedHotelCredentials)}
                                className="px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                {isSendingResetEmail ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Mail className="w-3.5 h-3.5" />
                                )}
                                የማስተካከያ ሊንክ ላክ
                              </button>
                            ) : (
                              <span />
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPasswordMode(true);
                                setNewPasswordInput(selectedHotelCredentials.password || selectedHotelCredentials.initialPassword || '');
                                setOldPasswordInput('');
                                setNeedsOldPasswordPrompt(false);
                              }}
                              className="text-xs text-amber-800 hover:text-amber-950 font-bold flex items-center hover:underline cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5 mr-1" />
                              የይለፍ ቃል ቀይር / Edit Password
                            </button>
                          </div>
                        ) : (
                          <div className="pt-3 border-t border-amber-300 space-y-2.5 bg-white/85 p-3 rounded-xl">
                            <label className="text-xs font-bold text-slate-700 block">አዲስ የይለፍ ቃል ያስገቡ (New Password):</label>
                            {!selectedHotelCredentials.isPreRegistered && (
                              <p className="text-[10px] text-emerald-800 font-semibold leading-snug">
                                አዲሱ የይለፍ ቃል በቀጥታ በመግቢያው (Firebase Auth) ላይ ስለሚቀየር ተጠቃሚው ወዲያውኑ መግባት ይችላል።
                              </p>
                            )}
                            {needsOldPasswordPrompt && !selectedHotelCredentials.isPreRegistered && (
                              <div className="space-y-1">
                                <label className="text-[11px] font-bold text-rose-700 block">
                                  የቀድሞው የይለፍ ቃል (ሆቴሉ ቀድሞ ይገባበት የነበረው):
                                </label>
                                <input
                                  type="text"
                                  value={oldPasswordInput}
                                  onChange={(e) => setOldPasswordInput(e.target.value)}
                                  placeholder="የቀድሞውን የይለፍ ቃል እዚህ ያስገቡ..."
                                  className="w-full px-3 py-1.5 bg-rose-50/60 border border-rose-300 rounded-lg text-sm font-mono outline-none focus:ring-2 focus:ring-rose-500"
                                />
                              </div>
                            )}
                            <div className="flex items-center space-x-2">
                              <input
                                type="text"
                                value={newPasswordInput}
                                onChange={(e) => setNewPasswordInput(e.target.value)}
                                placeholder="አዲስ የይለፍ ቃል..."
                                className="flex-1 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-mono outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <button
                                type="button"
                                onClick={() => handleUpdateUserPassword(selectedHotelCredentials, newPasswordInput, oldPasswordInput)}
                                disabled={isUpdatingPassword}
                                className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-bold flex items-center shadow-sm disabled:opacity-50 cursor-pointer"
                              >
                                {isUpdatingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Save className="w-3.5 h-3.5 mr-1" />}
                                አስቀምጥ
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPasswordMode(false);
                                  setNewPasswordInput('');
                                  setOldPasswordInput('');
                                  setNeedsOldPasswordPrompt(false);
                                }}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold cursor-pointer"
                              >
                                ሰርዝ
                              </button>
                            </div>
                            {needsOldPasswordPrompt &&
                              !selectedHotelCredentials.isPreRegistered &&
                              selectedHotelCredentials.email &&
                              !String(selectedHotelCredentials.email).toLowerCase().endsWith('@bgpolice.et') && (
                                <button
                                  type="button"
                                  disabled={isSendingResetEmail}
                                  onClick={() => handleSendPasswordResetLink(selectedHotelCredentials)}
                                  className="w-full py-1.5 px-3 bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  {isSendingResetEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                                  የቀድሞውን ቃል ካላወቁ የማስተካከያ ሊንክ ወደ ኢሜሉ ላክ
                                </button>
                              )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Big Share CTA Button */}
                    <div className="pt-1">
                      <button
                        onClick={() => handleCopyFormattedMessage(selectedHotelCredentials)}
                        className={cn(
                          'w-full py-3 px-4 rounded-2xl font-bold text-xs sm:text-sm transition flex items-center justify-center shadow-sm cursor-pointer',
                          copiedMessage
                            ? 'bg-green-600 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        )}
                      >
                        {copiedMessage ? <CheckCheck className="w-4 h-4 mr-2" /> : <Send className="w-4 h-4 mr-2 text-amber-400" />}
                        {copiedMessage ? 'ሙሉ መልዕክቱ ተገልብጧል! (Ready for SMS/Telegram)' : 'መረጃውን ለተጠቃሚው ለመላክ ሙሉ ኮፒ አድርግ (Copy Message)'}
                      </button>
                    </div>

                    {/* Trade License (if available) */}
                    {selectedHotelCredentials.role === 'receptionist' && (() => {
                      const licenseUrl = selectedHotelCredentials.tradeLicenseUrl || selectedHotelCredentials.licenseDocUrl;
                      return (
                        <div>
                          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">
                            የንግድ ፈቃድ / መመዝገቢያ ሰነድ (Trade License)
                          </h4>
                          {isSafeImageSrc(licenseUrl) ? (
                            <div
                              className="relative rounded-2xl border border-slate-200 overflow-hidden bg-slate-50 group cursor-pointer"
                              onClick={() => setEnlargedImage(licenseUrl)}
                            >
                              <img
                                src={licenseUrl}
                                alt="Trade License"
                                className="w-full h-44 object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div className="absolute inset-x-0 bottom-3 flex justify-center md:inset-0 md:bottom-0 md:bg-slate-900/40 md:opacity-0 md:group-hover:opacity-100 transition md:items-center">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEnlargedImage(licenseUrl);
                                  }}
                                  className="px-4 py-2 bg-white/95 text-slate-900 font-bold text-xs rounded-xl shadow-lg flex items-center cursor-pointer"
                                >
                                  <ZoomIn className="w-4 h-4 mr-1" />
                                  ሙሉ መጠን እይ (Full Preview)
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center text-xs text-slate-400">
                              ምንም የተያያዘ የንግድ ፈቃድ ሰነድ የለም / No document uploaded
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() =>
                    closeTopOverlay('selectedHotelCredentials', () => {
                      setSelectedHotelCredentials(null);
                      setEditingPasswordMode(false);
                      setNewPasswordInput('');
                      setOldPasswordInput('');
                      setNeedsOldPasswordPrompt(false);
                      setIsEditingHotelDetails(false);
                      setHotelEditFeedback(null);
                    })
                  }
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  ዝጋ / Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Image Enlargement Modal */}
      <AnimatePresence>
        {isSafeImageSrc(enlargedImage) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-black/95 flex items-center justify-center p-4 md:p-12"
            onClick={() => closeTopOverlay('enlargedImage', () => setEnlargedImage(null))}
          >
            <button 
              className="absolute top-6 right-6 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition"
              onClick={() => closeTopOverlay('enlargedImage', () => setEnlargedImage(null))}
            >
              <X className="w-8 h-8" />
            </button>
            <motion.img 
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              src={enlargedImage!} 
              alt="Enlarged ID" 
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
              referrerPolicy="no-referrer"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Automatic Strict Warning Startup Notice Modal for All Users */}
      <AnimatePresence>
        {showStrictWarningModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-950/75 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 18 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="strict-warning-modal-title"
              className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-rose-300 overflow-hidden max-h-[90dvh] flex flex-col"
            >
              <div className="p-4 sm:p-5 bg-gradient-to-r from-rose-950 via-rose-900 to-slate-950 text-white flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-md">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="strict-warning-modal-title"
                      className="text-sm sm:text-base font-black text-rose-100 uppercase tracking-wider truncate"
                    >
                      ጥብቅ ማሳሰቢያ / STRICT WARNING
                    </h3>
                    <p className="text-[11px] text-rose-200/85 truncate">
                      የቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን · የግዴታ ማስታወቂያ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStrictWarningModal(false)}
                  aria-label="ዝጋ / Close"
                  className="p-1.5 rounded-lg text-rose-200 hover:text-white hover:bg-white/10 cursor-pointer transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto">
                <div className="bg-rose-50/90 border-l-4 border-rose-600 p-4 sm:p-5 rounded-r-2xl space-y-3">
                  <p className="text-rose-900 text-sm sm:text-base leading-relaxed font-extrabold">
                    በሆቴሉ ወይም አልጋ ቤት ውስጥ አልጋ የያዙ እንግዶችን ሳይመዘግብ የቀረ እና መረጃውን ሞልቶ ለፖሊስ ያልላከ ሪሴፕሽን ተጠያቂ ይሆናል፤ እንግዳው ለሚፈጥረው ለእያንዳንዱ ነገር ኃላፊነቱን የሚወስድ ይሆናል፡፡
                  </p>
                  <p className="text-rose-700 text-xs sm:text-sm leading-relaxed font-semibold italic">
                    Any receptionist who fails to register guests staying in the hotel or guest house and fails to send the information to the police will be held accountable; they will be responsible for everything the guest creates.
                  </p>
                </div>
              </div>

              <div className="p-4 sm:px-6 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <p className="text-xs font-medium text-slate-600">
                  ማሳሰቢያውን አንብበው ከጨረሱ በኋላ ዘግተው ወደ ሲስተሙ ይግቡ።
                </p>
                <button
                  type="button"
                  onClick={() => setShowStrictWarningModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer transition shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>አንብቤያለሁ · ዝግተህ ግባ / Close &amp; Enter</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Automatic On-Screen Announcement Modal Popup on Login / New Admin Broadcast */}
      <AnimatePresence>
        {!showStrictWarningModal &&
          showAnnouncementPopup &&
          profile?.role !== 'regional_police' &&
          unackActiveAnnouncements.length > 0 && (
            <div className="fixed inset-0 z-[115] flex items-center justify-center p-4 no-print">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  unackActiveAnnouncements.forEach(acknowledgeAnnouncement);
                  setShowAnnouncementPopup(false);
                }}
                className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 18 }}
                className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-amber-300 overflow-hidden max-h-[88dvh] flex flex-col"
              >
                <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950 text-white flex items-center justify-between gap-3 shrink-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                      <Megaphone className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-black text-amber-300 truncate">
                        አስፈላጊ የአድሚን ማስታወቂያ / Official Announcement
                      </h3>
                      <p className="text-[11px] text-slate-300 truncate">
                        ከቤንሻንጉል ጉሙዝ ክልል ፖሊስ ኮሚሽን አድሚን
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      unackActiveAnnouncements.forEach(acknowledgeAnnouncement);
                      setShowAnnouncementPopup(false);
                    }}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
                  {unackActiveAnnouncements.map((ann) => {
                    const rem = getAnnouncementRemainingInfo(ann.expiresAt, nowTimestampMs);
                    return (
                      <div
                        key={ann.id}
                        className={cn(
                          'rounded-2xl border p-4 space-y-2',
                          ann.priority === 'urgent'
                            ? 'bg-rose-50 border-rose-300'
                            : 'bg-amber-50/60 border-amber-200'
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded-md text-[10px] font-black uppercase',
                              ann.priority === 'urgent'
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-900 text-amber-300'
                            )}
                          >
                            {ann.priority === 'urgent' ? 'አስቸኳይ / Urgent' : 'ማስታወቂያ / Notice'}
                          </span>
                          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md tabular-nums">
                            {rem.label}
                          </span>
                        </div>
                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {ann.title}
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                          {ann.body}
                        </p>
                        <p className="text-[10px] text-slate-500 tabular-nums">
                          የተለቀቀበት: {formatEthiopiaDateTime(ann.createdAt)} · የሚያበቃበት:{' '}
                          {formatEthiopiaDate(ann.expiresAt)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      unackActiveAnnouncements.forEach(acknowledgeAnnouncement);
                      setShowAnnouncementPopup(false);
                      setSelectedMessagePeerUid(ADMIN_DESK_UID);
                      setMessagesSubTab('private');
                      setActiveTab('messages');
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4 text-amber-400" />
                    <span>ለአድሚኑ በግል መልስ ጻፍ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unackActiveAnnouncements.forEach(acknowledgeAnnouncement);
                      setShowAnnouncementPopup(false);
                    }}
                    className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>ተረድቻለሁ / Acknowledge</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
      </AnimatePresence>
    </div>
  );
};

const DetailRow = ({ label, value }: any) => (
  <div className="flex justify-between items-start gap-3 print:gap-2">
    <span className="text-sm print:text-[11px] print:leading-tight text-slate-500 shrink-0">{label}</span>
    <span className="text-sm print:text-[11px] print:leading-tight font-bold text-slate-800 text-right break-words">{value}</span>
  </div>
);

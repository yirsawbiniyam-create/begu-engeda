import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FolderOpen,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { cn, sanitizePhoneHref } from '../lib/utils';
import { formatAddressSummary } from '../lib/locations';
import {
  formatEthiopiaDate,
  getAccurateNow,
  getEthiopiaDayKey,
  getEthiopiaWeekday,
} from '../lib/serverTime';
import {
  resolveHotelDayCompliance,
  type ComplianceDayBucket,
  type ComplianceHistoryStore,
  type ComplianceSyncProgress,
} from '../lib/complianceHistory';

function parseEthiopiaDayKeyToNoonUtc(dayKey: string): number {
  const parts = String(dayKey || '').split('-').map(Number);
  const [yy, mm, dd] = parts;
  if (!Number.isInteger(yy) || !Number.isInteger(mm) || !Number.isInteger(dd)) {
    return Date.now();
  }
  return Date.UTC(yy, mm - 1, dd, 12, 0, 0, 0);
}

function enumerateCalendarDaysDescending(
  startCandidate: Date,
  endDate: Date,
  maxDays = 3650
): { dateKey: string; displayDate: string; relativeLabel: string }[] {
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
}

interface ComplianceHistoryFolderProps {
  registeredHotels: any[];
  todayKey: string;
  complianceStore: ComplianceHistoryStore | null;
  syncProgress: ComplianceSyncProgress;
  onSyncFullHistory: (forceFull?: boolean) => void;
  onSelectHotel?: (hotel: any, dateKey?: string) => void;
  areaLabel?: string;
}

type HistorySubView = 'by_date' | 'reported' | 'not_reported';
type DayFilterMode = 'all' | 'has_missed' | 'all_reported';

const PAGE_SIZE_DAYS = 20;
const PAGE_SIZE_ROWS = 40;

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const ComplianceHistoryFolder: React.FC<ComplianceHistoryFolderProps> = ({
  registeredHotels,
  todayKey,
  complianceStore,
  syncProgress,
  onSyncFullHistory,
  onSelectHotel,
  areaLabel,
}) => {
  const [subView, setSubView] = useState<HistorySubView>('by_date');
  const [dayFilter, setDayFilter] = useState<DayFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHotelUid, setSelectedHotelUid] = useState<string>('all');
  const [expandedDateKey, setExpandedDateKey] = useState<string>(todayKey);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [page, setPage] = useState<number>(1);

  const hotelsByUid = useMemo(() => {
    const map = new Map<string, any>();
    registeredHotels.forEach((h) => {
      const uid = String(h.uid || h.id || '');
      if (uid) map.set(uid, h);
    });
    return map;
  }, [registeredHotels]);

  const hotelCreatedDayMap = useMemo(() => {
    const map = new Map<string, string>();
    registeredHotels.forEach((h) => {
      const uid = String(h.uid || h.id || '');
      if (!uid || !h.createdAt) return;
      const ms = new Date(h.createdAt).getTime();
      if (!Number.isNaN(ms)) {
        map.set(uid, getEthiopiaDayKey(new Date(ms)));
      }
    });
    return map;
  }, [registeredHotels]);

  const activeHotels = useMemo(() => {
    if (selectedHotelUid === 'all') return registeredHotels;
    const found = hotelsByUid.get(selectedHotelUid);
    return found ? [found] : [];
  }, [registeredHotels, selectedHotelUid, hotelsByUid]);

  // Build every single day from the very first recorded report or hotel registration to today — NO 365-day cap!
  const allDaysData = useMemo(() => {
    const daysMap: Record<string, ComplianceDayBucket> = complianceStore?.days || {};
    let earliestDayKey = todayKey;

    Object.keys(daysMap).forEach((dk) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dk) && dk < earliestDayKey) {
        earliestDayKey = dk;
      }
    });
    hotelCreatedDayMap.forEach((dk) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dk) && dk < earliestDayKey) {
        earliestDayKey = dk;
      }
    });

    const startDate = new Date(parseEthiopiaDayKeyToNoonUtc(earliestDayKey));
    const endDate = new Date(parseEthiopiaDayKeyToNoonUtc(todayKey));
    const spanDays = Math.max(
      1,
      Math.min(3650, Math.ceil((endDate.getTime() - startDate.getTime()) / 86400000) + 1)
    );
    const calendarDays = enumerateCalendarDaysDescending(startDate, endDate, spanDays);

    return calendarDays.map((calDay) => {
      const bucket = daysMap[calDay.dateKey];
      const reportedHotels: Array<{
        hotel: any;
        uid: string;
        count: number;
        lastSubmittedTime: string;
      }> = [];
      const notReportedHotels: Array<{
        hotel: any;
        uid: string;
      }> = [];

      let totalForScope = 0;

      activeHotels.forEach((hotel) => {
        const uid = String(hotel.uid || hotel.id || '');
        const resolved = resolveHotelDayCompliance(
          bucket,
          uid,
          hotel.hotelName || hotel.fullName
        );
        if (resolved.count > 0) {
          totalForScope += resolved.count;
          reportedHotels.push({
            hotel,
            uid,
            count: resolved.count,
            lastSubmittedTime: resolved.lastSubmittedTime,
          });
        } else {
          const createdDayKey = hotelCreatedDayMap.get(uid) || '';
          const wasRegistered = !createdDayKey || createdDayKey <= calDay.dateKey;
          if (wasRegistered) {
            notReportedHotels.push({ hotel, uid });
          }
        }
      });

      reportedHotels.sort((a, b) => b.count - a.count);
      notReportedHotels.sort((a, b) =>
        String(a.hotel.hotelName || a.hotel.fullName || '').localeCompare(
          String(b.hotel.hotelName || b.hotel.fullName || '')
        )
      );

      return {
        dateKey: calDay.dateKey,
        displayDate: calDay.displayDate,
        relativeLabel: calDay.relativeLabel,
        totalReports: totalForScope,
        reportedHotels,
        notReportedHotels,
      };
    });
  }, [complianceStore?.days, hotelCreatedDayMap, activeHotels, todayKey]);

  const searchLower = searchQuery.trim().toLowerCase();

  const matchesHotelSearch = (hotel: any) => {
    if (!searchLower) return true;
    const hay = [
      hotel.hotelName,
      hotel.fullName,
      hotel.phoneNumber,
      formatAddressSummary(hotel.hotelAddress),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(searchLower);
  };

  const filteredDays = useMemo(() => {
    return allDaysData.filter((day) => {
      if (dateFrom && day.dateKey < dateFrom) return false;
      if (dateTo && day.dateKey > dateTo) return false;
      if (dayFilter === 'has_missed' && day.notReportedHotels.length === 0) return false;
      if (dayFilter === 'all_reported' && day.notReportedHotels.length > 0) return false;
      if (dayFilter === 'all_reported' && day.reportedHotels.length === 0) return false;
      if (!searchLower) return true;
      if (day.dateKey.includes(searchLower) || day.displayDate.toLowerCase().includes(searchLower)) {
        return true;
      }
      return (
        day.reportedHotels.some((r) => matchesHotelSearch(r.hotel)) ||
        day.notReportedHotels.some((m) => matchesHotelSearch(m.hotel))
      );
    });
  }, [allDaysData, dateFrom, dateTo, dayFilter, searchLower]);

  const flatReportedRows = useMemo(() => {
    const rows: Array<{
      key: string;
      dateKey: string;
      displayDate: string;
      hotel: any;
      count: number;
      lastSubmittedTime: string;
    }> = [];
    for (const day of allDaysData) {
      if (dateFrom && day.dateKey < dateFrom) continue;
      if (dateTo && day.dateKey > dateTo) continue;
      for (const r of day.reportedHotels) {
        if (
          searchLower &&
          !day.dateKey.includes(searchLower) &&
          !day.displayDate.toLowerCase().includes(searchLower) &&
          !matchesHotelSearch(r.hotel)
        ) {
          continue;
        }
        rows.push({
          key: `${day.dateKey}::${r.uid}`,
          dateKey: day.dateKey,
          displayDate: day.displayDate,
          hotel: r.hotel,
          count: r.count,
          lastSubmittedTime: r.lastSubmittedTime,
        });
      }
    }
    return rows;
  }, [allDaysData, dateFrom, dateTo, searchLower]);

  const flatNotReportedRows = useMemo(() => {
    const rows: Array<{
      key: string;
      dateKey: string;
      displayDate: string;
      hotel: any;
    }> = [];
    for (const day of allDaysData) {
      if (dateFrom && day.dateKey < dateFrom) continue;
      if (dateTo && day.dateKey > dateTo) continue;
      for (const m of day.notReportedHotels) {
        if (
          searchLower &&
          !day.dateKey.includes(searchLower) &&
          !day.displayDate.toLowerCase().includes(searchLower) &&
          !matchesHotelSearch(m.hotel)
        ) {
          continue;
        }
        rows.push({
          key: `${day.dateKey}::${m.uid}`,
          dateKey: day.dateKey,
          displayDate: day.displayDate,
          hotel: m.hotel,
        });
      }
    }
    return rows;
  }, [allDaysData, dateFrom, dateTo, searchLower]);

  const totalReportedHotelDays = flatReportedRows.length;
  const totalMissedHotelDays = flatNotReportedRows.length;
  const earliestDateLabel =
    allDaysData.length > 0 ? allDaysData[allDaysData.length - 1].dateKey : todayKey;

  const totalItems =
    subView === 'by_date'
      ? filteredDays.length
      : subView === 'reported'
        ? flatReportedRows.length
        : flatNotReportedRows.length;
  const pageSize = subView === 'by_date' ? PAGE_SIZE_DAYS : PAGE_SIZE_ROWS;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;

  const handleExportCsv = () => {
    const headers = [
      'Date (12:00-12:00 EAT)',
      'Display Date',
      'Hotel / Lodge Name',
      'Manager',
      'Phone',
      'Address',
      'Status',
      'Report Count',
      'Last Submitted Time',
    ];
    const lines: string[] = [headers.map(csvEscape).join(',')];

    for (const day of filteredDays) {
      if (subView !== 'not_reported') {
        for (const r of day.reportedHotels) {
          if (!matchesHotelSearch(r.hotel) && !day.dateKey.includes(searchLower)) continue;
          lines.push(
            [
              day.dateKey,
              day.displayDate,
              r.hotel.hotelName || r.hotel.fullName || '',
              r.hotel.fullName || '',
              r.hotel.phoneNumber || '',
              formatAddressSummary(r.hotel.hotelAddress),
              'Reported / የላከ',
              r.count,
              r.lastSubmittedTime || '',
            ]
              .map(csvEscape)
              .join(',')
          );
        }
      }
      if (subView !== 'reported') {
        for (const m of day.notReportedHotels) {
          if (!matchesHotelSearch(m.hotel) && !day.dateKey.includes(searchLower)) continue;
          lines.push(
            [
              day.dateKey,
              day.displayDate,
              m.hotel.hotelName || m.hotel.fullName || '',
              m.hotel.fullName || '',
              m.hotel.phoneNumber || '',
              formatAddressSummary(m.hotel.hotelAddress),
              'Not Reported / ያልላከ',
              0,
              '',
            ]
              .map(csvEscape)
              .join(',')
          );
        }
      }
    }

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `begu_engeda_compliance_${earliestDateLabel}_to_${todayKey}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleChangeSubView = (next: HistorySubView) => {
    setSubView(next);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Dedicated Folder Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-4 sm:p-6 shadow-md border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <FolderOpen className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base sm:text-lg font-black tracking-tight">
                  የላኩና ያልላኩ ሙሉ ታሪክ ፎልደር / Full Compliance History
                </h4>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  የ50,000 ገደብ መከላከያ (በፈቃድ ብቻ)
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                ከመጀመሪያው ቀን ({earliestDateLabel}) እስከ ዛሬ ({todayKey}) ድረስ የተቀመጡትን ሪፖርት የላኩና ያልላኩ አልጋ ቤቶች ያሳያል፤ ዕለታዊ የ50,000 ሪድ ገደብ እንዳያልፍ በራሱ ጊዜ አይጭንም
                {areaLabel ? ` · ${areaLabel}` : ''}።
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={syncProgress.isRunning}
              onClick={() => onSyncFullHistory(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
            >
              {syncProgress.isRunning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {syncProgress.isRunning ? 'በመሰብሰብ ላይ...' : 'ሙሉ መረጃ አድስ / Full Sync'}
            </button>
            <button
              type="button"
              disabled={allDaysData.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Excel / CSV አውርድ
            </button>
          </div>
        </div>

        {/* Live Progress Banner */}
        {syncProgress.isRunning && (
          <div className="px-3.5 py-2.5 rounded-2xl bg-amber-500/15 border border-amber-400/35 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
            <span className="inline-flex items-center gap-2 font-bold">
              <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
              {syncProgress.mode === 'full'
                ? 'ከመጀመሪያው ጀምሮ ሁሉም ሪፖርቶች በትክክል እየተሰበሰቡ ነው...'
                : 'አዳዲስ ሪፖርቶች እየተጨመሩ ነው...'}
            </span>
            <span className="font-mono font-bold tabular-nums text-amber-200">
              {syncProgress.totalScanned.toLocaleString()} ሪፖርቶች · {syncProgress.daysCount} ቀናት
            </span>
          </div>
        )}

        {syncProgress.error && (
          <div className="px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-xs text-rose-100 font-semibold">
            የመረጃ መሰብሰብ ማስጠንቀቂያ፡ {syncProgress.error}
          </div>
        )}

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[11px] text-slate-400 font-semibold block">የተሸፈኑ ቀናት / Days</span>
            <span className="text-xl font-black tabular-nums text-white">{allDaysData.length.toLocaleString()}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5 tabular-nums">{earliestDateLabel} → {todayKey}</span>
          </div>
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
            <span className="text-[11px] text-slate-400 font-semibold block">የተሰበሰቡ ሪፖርቶች / Verified</span>
            <span className="text-xl font-black tabular-nums text-amber-300">
              {(complianceStore?.totalScannedReports || 0).toLocaleString()}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              {complianceStore?.complete ? 'ሙሉ ተሰብስቧል (Complete)' : 'በመሰብሰብ ላይ...'}
            </span>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-400/25">
            <span className="text-[11px] text-emerald-200 font-semibold block">የላኩ (በቀን×ሆቴል)</span>
            <span className="text-xl font-black tabular-nums text-emerald-300">
              {totalReportedHotelDays.toLocaleString()}
            </span>
            <span className="text-[10px] text-emerald-200/80 block mt-0.5">Reported entries</span>
          </div>
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-400/25">
            <span className="text-[11px] text-rose-200 font-semibold block">ያልላኩ (በቀን×ሆቴል)</span>
            <span className="text-xl font-black tabular-nums text-rose-300">
              {totalMissedHotelDays.toLocaleString()}
            </span>
            <span className="text-[10px] text-rose-200/80 block mt-0.5">Missed entries</span>
          </div>
        </div>
      </div>

      {/* Controls Bar inside the Folder */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-xl gap-0.5">
            <button
              type="button"
              onClick={() => handleChangeSubView('by_date')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer',
                subView === 'by_date' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              በቀን / By Date ({filteredDays.length})
            </button>
            <button
              type="button"
              onClick={() => handleChangeSubView('reported')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer',
                subView === 'reported' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-emerald-700 hover:bg-emerald-50'
              )}
            >
              የላኩ ብቻ ({flatReportedRows.length.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => handleChangeSubView('not_reported')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer',
                subView === 'not_reported' ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-700 hover:bg-rose-50'
              )}
            >
              ያልላኩ ብቻ ({flatNotReportedRows.length.toLocaleString()})
            </button>
          </div>

          {subView === 'by_date' && (
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl gap-0.5">
              <button
                type="button"
                onClick={() => { setDayFilter('all'); setPage(1); }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer',
                  dayFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                )}
              >
                ሁሉም ቀናት
              </button>
              <button
                type="button"
                onClick={() => { setDayFilter('has_missed'); setPage(1); }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer',
                  dayFilter === 'has_missed' ? 'bg-rose-600 text-white shadow-2xs' : 'text-rose-700'
                )}
              >
                ያልላኩ ያለባቸው
              </button>
              <button
                type="button"
                onClick={() => { setDayFilter('all_reported'); setPage(1); }}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer',
                  dayFilter === 'all_reported' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-emerald-700'
                )}
              >
                ሁሉም የላኩበት
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              placeholder="የሆቴል ስም፣ ኃላፊ፣ ስልክ፣ አድራሻ ወይም ቀን ፈልግ..."
              className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setPage(1); }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={selectedHotelUid}
            onChange={(e) => { setSelectedHotelUid(e.target.value); setPage(1); }}
            aria-label="ሆቴል ይምረጡ"
            className="md:col-span-3 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
          >
            <option value="all">ሁሉም ሆቴሎች ({registeredHotels.length})</option>
            {registeredHotels
              .slice()
              .sort((a, b) =>
                String(a.hotelName || a.fullName || '').localeCompare(
                  String(b.hotelName || b.fullName || '')
                )
              )
              .map((h) => {
                const uid = String(h.uid || h.id || '');
                return (
                  <option key={uid} value={uid}>
                    {h.hotelName || h.fullName}
                  </option>
                );
              })}
          </select>

          <div className="md:col-span-4 flex items-center gap-1.5">
            <input
              type="date"
              value={dateFrom}
              max={dateTo || todayKey}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              aria-label="ከቀን"
              className="flex-1 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
            />
            <span className="text-xs text-slate-400 font-bold">→</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              max={todayKey}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              aria-label="እስከ ቀን"
              className="flex-1 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => { setDateFrom(''); setDateTo(''); setPage(1); }}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                title="ቀን አጽዳ"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Sub-View 1: By Date (Accordion showing both Reported and Not Reported side-by-side) */}
      {subView === 'by_date' && (
        <div className="space-y-2.5">
          {filteredDays.slice(startIdx, startIdx + pageSize).map((day) => {
            const isExpanded = expandedDateKey === day.dateKey;
            const visibleReported = searchLower
              ? day.reportedHotels.filter((r) => matchesHotelSearch(r.hotel) || day.dateKey.includes(searchLower))
              : day.reportedHotels;
            const visibleMissed = searchLower
              ? day.notReportedHotels.filter((m) => matchesHotelSearch(m.hotel) || day.dateKey.includes(searchLower))
              : day.notReportedHotels;

            return (
              <div
                key={day.dateKey}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setExpandedDateKey(isExpanded ? '' : day.dateKey)}
                  className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50 transition text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={cn(
                        'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                        day.notReportedHotels.length > 0
                          ? 'bg-rose-50 text-rose-600 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      )}
                    >
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-slate-900 tabular-nums">
                          {day.dateKey}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">
                          {day.displayDate} · {day.relativeLabel}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 font-medium">
                        ጠቅላላ ሪፖርት: <b className="text-slate-800 tabular-nums">{day.totalReports.toLocaleString()}</b>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      የላኩ: {day.reportedHotels.length}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold tabular-nums">
                      <XCircle className="w-3.5 h-3.5" />
                      ያልላኩ: {day.notReportedHotels.length}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 p-4 bg-slate-50/60 grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Reported Column */}
                    <div className="bg-white rounded-2xl border border-emerald-200/80 overflow-hidden">
                      <div className="px-3.5 py-2.5 bg-emerald-50 border-b border-emerald-200/70 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-900 inline-flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ሪፖርት የላኩ ({visibleReported.length})
                        </span>
                        <span className="text-[11px] font-bold text-emerald-800 tabular-nums">
                          {day.totalReports} ሪፖርቶች
                        </span>
                      </div>
                      {visibleReported.length === 0 ? (
                        <div className="p-4 text-xs text-slate-400 text-center">
                          በዚህ ቀን ሪፖርት የላከ አልጋ ቤት የለም
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                          {visibleReported.map((item) => (
                            <div
                              key={item.uid}
                              onClick={() => onSelectHotel?.(item.hotel, day.dateKey)}
                              className={cn(
                                'px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs',
                                onSelectHotel && 'hover:bg-emerald-50/50 cursor-pointer transition'
                              )}
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">
                                  {item.hotel.hotelName || item.hotel.fullName}
                                </p>
                                <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                                  <span className="inline-flex items-center gap-0.5 truncate">
                                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                    {formatAddressSummary(item.hotel.hotelAddress)}
                                  </span>
                                  {item.hotel.phoneNumber && (
                                    <a
                                      href={`tel:${sanitizePhoneHref(item.hotel.phoneNumber)}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold hover:underline"
                                    >
                                      <Phone className="w-3 h-3" />
                                      {item.hotel.phoneNumber}
                                    </a>
                                  )}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="inline-flex px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-black tabular-nums">
                                  {item.count}
                                </span>
                                {item.lastSubmittedTime && (
                                  <span className="block text-[10px] text-slate-400 mt-0.5 tabular-nums">
                                    {item.lastSubmittedTime}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Not Reported Column */}
                    <div className="bg-white rounded-2xl border border-rose-200/80 overflow-hidden">
                      <div className="px-3.5 py-2.5 bg-rose-50 border-b border-rose-200/70 flex items-center justify-between">
                        <span className="text-xs font-extrabold text-rose-900 inline-flex items-center gap-1.5">
                          <XCircle className="w-4 h-4 text-rose-600" />
                          ሪፖርት ያልላኩ ({visibleMissed.length})
                        </span>
                        <span className="text-[11px] font-bold text-rose-800">
                          {day.dateKey}
                        </span>
                      </div>
                      {visibleMissed.length === 0 ? (
                        <div className="p-4 text-xs text-emerald-700 font-semibold text-center">
                          ሁሉም የተመዘገቡ አልጋ ቤቶች ሪፖርት ልከዋል!
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                          {visibleMissed.map((item) => (
                            <div
                              key={item.uid}
                              onClick={() => onSelectHotel?.(item.hotel, day.dateKey)}
                              className={cn(
                                'px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs',
                                onSelectHotel && 'hover:bg-rose-50/50 cursor-pointer transition'
                              )}
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">
                                  {item.hotel.hotelName || item.hotel.fullName}
                                </p>
                                <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                                  <span className="inline-flex items-center gap-0.5 truncate">
                                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                    {formatAddressSummary(item.hotel.hotelAddress)}
                                  </span>
                                </p>
                              </div>
                              {item.hotel.phoneNumber ? (
                                <a
                                  href={`tel:${sanitizePhoneHref(item.hotel.phoneNumber)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 font-bold text-[11px] shrink-0"
                                >
                                  <Phone className="w-3 h-3" />
                                  {item.hotel.phoneNumber}
                                </a>
                              ) : (
                                <span className="text-[10px] text-slate-400 shrink-0">ስልክ የለም</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredDays.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400 text-xs">
              <Building2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              በዚህ መስፈርት የተገኘ ቀን የለም
            </div>
          )}
        </div>
      )}

      {/* Sub-View 2: Reported Only Ledger */}
      {subView === 'reported' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-emerald-900 text-emerald-50 text-[11px] font-bold">
                  <th className="px-3 py-2.5 w-10">#</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">ቀን / Date</th>
                  <th className="px-3 py-2.5">ሆቴል / Lodge</th>
                  <th className="px-3 py-2.5">አድራሻ / Area</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">ስልክ / Phone</th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-right">ብዛት / Count</th>
                  <th className="px-3 py-2.5 whitespace-nowrap text-right">መጨረሻ ሰዓት</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {flatReportedRows.slice(startIdx, startIdx + pageSize).map((row, idx) => (
                  <tr
                    key={row.key}
                    onClick={() => onSelectHotel?.(row.hotel, row.dateKey)}
                    className={cn(
                      'hover:bg-emerald-50/40 transition',
                      onSelectHotel && 'cursor-pointer'
                    )}
                  >
                    <td className="px-3 py-2 text-slate-400 tabular-nums">{startIdx + idx + 1}</td>
                    <td className="px-3 py-2 font-mono font-bold text-slate-800 whitespace-nowrap tabular-nums">
                      {row.dateKey}
                    </td>
                    <td className="px-3 py-2 font-bold text-slate-900">
                      {row.hotel.hotelName || row.hotel.fullName}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{formatAddressSummary(row.hotel.hotelAddress)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {row.hotel.phoneNumber ? (
                        <a
                          href={`tel:${sanitizePhoneHref(row.hotel.phoneNumber)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-emerald-700 font-semibold hover:underline"
                        >
                          {row.hotel.phoneNumber}
                        </a>
                      ) : '—'}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="inline-flex px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-black tabular-nums">
                        {row.count}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right text-slate-500 whitespace-nowrap tabular-nums">
                      {row.lastSubmittedTime || '—'}
                    </td>
                  </tr>
                ))}
                {flatReportedRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-400 text-xs">
                      ምንም የተላከ ሪፖርት መዝገብ አልተገኘም
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Sub-View 3: Not Reported Only Ledger */}
      {subView === 'not_reported' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-rose-900 text-rose-50 text-[11px] font-bold">
                  <th className="px-3 py-2.5 w-10">#</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">ቀን / Date</th>
                  <th className="px-3 py-2.5">ሆቴል / Lodge</th>
                  <th className="px-3 py-2.5">ኃላፊ / Manager</th>
                  <th className="px-3 py-2.5">አድራሻ / Area</th>
                  <th className="px-3 py-2.5 whitespace-nowrap">ስልክ / Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {flatNotReportedRows.slice(startIdx, startIdx + pageSize).map((row, idx) => (
                  <tr
                    key={row.key}
                    onClick={() => onSelectHotel?.(row.hotel, row.dateKey)}
                    className={cn(
                      'hover:bg-rose-50/40 transition',
                      onSelectHotel && 'cursor-pointer'
                    )}
                  >
                    <td className="px-3 py-2 text-slate-400 tabular-nums">{startIdx + idx + 1}</td>
                    <td className="px-3 py-2 font-mono font-bold text-rose-800 whitespace-nowrap tabular-nums">
                      {row.dateKey}
                    </td>
                    <td className="px-3 py-2 font-bold text-slate-900">
                      {row.hotel.hotelName || row.hotel.fullName}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{row.hotel.fullName || '—'}</td>
                    <td className="px-3 py-2 text-slate-600">{formatAddressSummary(row.hotel.hotelAddress)}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {row.hotel.phoneNumber ? (
                        <a
                          href={`tel:${sanitizePhoneHref(row.hotel.phoneNumber)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-rose-700 font-bold hover:underline"
                        >
                          {row.hotel.phoneNumber}
                        </a>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
                {flatNotReportedRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-emerald-700 font-semibold text-xs">
                      በዚህ መስፈርት ሪፖርት ያልላከ አልጋ ቤት የለም!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5 rounded-2xl border border-slate-200 text-xs">
          <span className="text-slate-500 font-medium tabular-nums">
            ገጽ {safePage} / {totalPages} · ጠቅላላ {totalItems.toLocaleString()}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer disabled:opacity-40"
            >
              ቀዳሚ / Prev
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer disabled:opacity-40"
            >
              ቀጣይ / Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

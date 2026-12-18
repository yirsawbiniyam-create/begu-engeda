import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  Check,
} from 'lucide-react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { cn } from '../lib/utils';
import { getAccurateNow, getEthiopiaDayKey } from '../lib/serverTime';

export interface DateRangeValue {
  from: string; // 'yyyy-MM-dd' or ''
  to: string;   // 'yyyy-MM-dd' or ''
}

export interface DateRangePreset {
  id: string;
  label: string;
  getRange: () => DateRangeValue;
}

interface DateRangePickerProps {
  label: string;
  placeholder?: string;
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  presets?: DateRangePreset[];
  accent?: 'amber' | 'sky';
  align?: 'left' | 'right';
}

const safeParseIsoDate = (dateStr: string): Date | null => {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const parsed = parseISO(dateStr);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDisplayDate = (dateStr: string): string => {
  const parsed = safeParseIsoDate(dateStr);
  return parsed ? format(parsed, 'MMM dd, yyyy') : dateStr;
};

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  label,
  placeholder = 'Select date range',
  value,
  onChange,
  presets = [],
  accent = 'amber',
  align = 'left',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    return safeParseIsoDate(value.from) || safeParseIsoDate(value.to) || new Date();
  });
  const [hoveredDateStr, setHoveredDateStr] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const targetMonth = safeParseIsoDate(value.from) || safeParseIsoDate(value.to);
    if (targetMonth) {
      setViewMonth(startOfMonth(targetMonth));
    }
  }, [isOpen, value.from, value.to]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setHoveredDateStr(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setHoveredDateStr(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const hasValue = Boolean(value.from || value.to);

  const summaryText = (() => {
    if (value.from && value.to) {
      if (value.from === value.to) return formatDisplayDate(value.from);
      return `${formatDisplayDate(value.from)} – ${formatDisplayDate(value.to)}`;
    }
    if (value.from) return `From ${formatDisplayDate(value.from)}`;
    if (value.to) return `Until ${formatDisplayDate(value.to)}`;
    return placeholder;
  })();

  const handleDayClick = (dayStr: string) => {
    if (!value.from || (value.from && value.to)) {
      onChange({ from: dayStr, to: '' });
      return;
    }
    if (dayStr < value.from) {
      onChange({ from: dayStr, to: value.from });
    } else {
      onChange({ from: value.from, to: dayStr });
    }
    setHoveredDateStr(null);
  };

  // Build calendar grid (Monday-first or Sunday-first; Sunday-first matches standard Ethiopian/international calendars)
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(monthStart);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const calendarDays: Date[] = [];
  let cursor = gridStart;
  while (cursor <= gridEnd) {
    calendarDays.push(cursor);
    cursor = addDays(cursor, 1);
  }

  const effectivePreviewStart =
    value.from && !value.to && hoveredDateStr
      ? hoveredDateStr < value.from
        ? hoveredDateStr
        : value.from
      : value.from;
  const effectivePreviewEnd =
    value.from && !value.to && hoveredDateStr
      ? hoveredDateStr < value.from
        ? value.from
        : hoveredDateStr
      : value.to;

  const isAmber = accent === 'amber';
  const activeBadgeCls = isAmber
    ? 'border-amber-400 bg-amber-50/70 text-amber-950'
    : 'border-sky-400 bg-sky-50/70 text-sky-950';
  const iconCls = isAmber ? 'text-amber-600' : 'text-sky-600';
  const selectedDayCls = isAmber
    ? 'bg-amber-600 text-white font-semibold shadow-xs'
    : 'bg-sky-600 text-white font-semibold shadow-xs';
  const rangeBandCls = isAmber
    ? 'bg-amber-100/80 text-amber-950'
    : 'bg-sky-100/80 text-sky-950';

  return (
    <div ref={containerRef} className="relative">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className={cn(
          'flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl border text-xs transition cursor-pointer select-none min-w-[205px]',
          hasValue
            ? activeBadgeCls
            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:border-slate-300',
          isOpen && (isAmber ? 'ring-2 ring-amber-500/30 border-amber-500' : 'ring-2 ring-sky-500/30 border-sky-500')
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Calendar className={cn('w-3.5 h-3.5 shrink-0', hasValue ? iconCls : 'text-slate-400')} />
          <div className="min-w-0 text-left">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 block leading-none mb-0.5">
              {label}
            </span>
            <span className={cn('block truncate text-[11px]', hasValue ? 'font-semibold' : 'text-slate-500')}>
              {summaryText}
            </span>
          </div>
        </div>
        {hasValue && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange({ from: '', to: '' });
            }}
            className="p-0.5 rounded-md hover:bg-slate-200/70 text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
            title="Clear date range"
            aria-label={`Clear ${label}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          className={cn(
            'absolute z-50 mt-2 w-[310px] sm:w-[340px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-slate-200 shadow-2xl p-3.5 space-y-3',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {/* Presets */}
          {presets.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-2 border-b border-slate-100">
              {presets.map((preset) => {
                const presetRange = preset.getRange();
                const isActive =
                  value.from === presetRange.from && value.to === presetRange.to;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onChange(presetRange);
                      const target = safeParseIsoDate(presetRange.from);
                      if (target) setViewMonth(startOfMonth(target));
                    }}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer',
                      isActive
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Month Navigation */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-900">
              {format(viewMonth, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-slate-400">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div
            className="grid grid-cols-7 gap-y-1 text-center text-xs"
            onMouseLeave={() => setHoveredDateStr(null)}
          >
            {(() => {
              const ethiopiaTodayKey = getEthiopiaDayKey(getAccurateNow());
              return calendarDays.map((day) => {
                const dayStr = format(day, 'yyyy-MM-dd');
                const inCurrentMonth = isSameMonth(day, monthStart);
                const isToday = dayStr === ethiopiaTodayKey;
              const isStart = Boolean(effectivePreviewStart && dayStr === effectivePreviewStart);
              const isEnd = Boolean(effectivePreviewEnd && dayStr === effectivePreviewEnd);
              const isInRange = Boolean(
                effectivePreviewStart &&
                  effectivePreviewEnd &&
                  dayStr > effectivePreviewStart &&
                  dayStr < effectivePreviewEnd
              );

              return (
                <button
                  key={dayStr}
                  type="button"
                  onClick={() => handleDayClick(dayStr)}
                  onMouseEnter={() => {
                    if (value.from && !value.to) setHoveredDateStr(dayStr);
                  }}
                  className={cn(
                    'h-8 w-full flex items-center justify-center text-[11px] transition cursor-pointer relative',
                    !inCurrentMonth && !isStart && !isEnd && 'text-slate-300',
                    inCurrentMonth && !isStart && !isEnd && !isInRange && 'text-slate-700 hover:bg-slate-100 rounded-lg',
                    isInRange && rangeBandCls,
                    (isStart || isEnd) && cn(selectedDayCls, 'rounded-lg'),
                    isToday && !isStart && !isEnd && 'ring-1 ring-inset ring-slate-300 font-bold rounded-lg'
                  )}
                >
                  {format(day, 'd')}
                </button>
              );
              });
            })()}
          </div>

          {/* Exact Manual Date Inputs */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            <div>
              <label className="text-[10px] font-semibold text-slate-500 block mb-1">
                ከቀን / From
              </label>
              <input
                type="date"
                aria-label={`${label} from date`}
                value={value.from}
                onChange={(e) => {
                  const nextFrom = e.target.value;
                  if (value.to && nextFrom && nextFrom > value.to) {
                    onChange({ from: nextFrom, to: nextFrom });
                  } else {
                    onChange({ from: nextFrom, to: value.to });
                  }
                }}
                className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="text-[10px] font-semibold text-slate-500 block mb-1">
                እስከ ቀን / To
              </label>
              <input
                type="date"
                aria-label={`${label} to date`}
                value={value.to}
                onChange={(e) => {
                  const nextTo = e.target.value;
                  if (value.from && nextTo && nextTo < value.from) {
                    onChange({ from: nextTo, to: value.from });
                  } else {
                    onChange({ from: value.from, to: nextTo });
                  }
                }}
                className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                onChange({ from: '', to: '' });
                setHoveredDateStr(null);
              }}
              className="px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            >
              አጽዳ / Clear
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer"
            >
              <Check className="w-3 h-3" />
              ተግብር / Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

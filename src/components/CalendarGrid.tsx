import React from 'react';
import { Plus, X } from 'lucide-react';
import {
  AR_DAYS,
  formatDateKey,
  getCycleDays,
  getEntryDisplayText,
  getEntryTone,
  getShiftShortCode,
  MONTHS_META,
  normalizeEntries,
  parseEntry,
} from '../lib/payroll';
import { DaysData } from '../types/payroll';

interface CalendarGridProps {
  month: string;
  daysData: DaysData;
  selectedType: string | null;
  onDayClick: (dateKey: string) => void;
  onDeleteEntry: (dateKey: string, entryIndex: number) => void;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  month,
  daysData,
  selectedType,
  onDayClick,
  onDeleteEntry,
}) => {
  const days = getCycleDays(month);
  const todayKey = formatDateKey(new Date());

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-7 gap-2.5">
      {days.map((dateObj) => {
        const key = formatDateKey(dateObj);
        const entries = normalizeEntries(daysData[key]);
        const isToday = key === todayKey;
        const isFriday = dateObj.getDay() === 5;
        const isMonthStart = dateObj.getDate() === 26 || dateObj.getDate() === 1;
        const monthShort = MONTHS_META[dateObj.getMonth()]?.en || '';

        return (
          <div
            key={key}
            role="button"
            tabIndex={0}
            onClick={() => onDayClick(key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onDayClick(key);
              }
            }}
            className={`group rounded-xl p-2.5 min-h-[108px] flex flex-col justify-between text-right border transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
              isToday
                ? 'bg-[#152236] border-teal-400/80'
                : entries.length > 0
                ? 'bg-[#121c2e] border-slate-700/90 hover:border-teal-400/60'
                : 'bg-[#0e1525] border-slate-800/90 hover:border-slate-600'
            }`}
          >
            <div>
              {/* Upgraded Day Date Header */}
              <div className="flex items-start justify-between gap-1 pb-1.5 mb-2 border-b border-slate-800/80">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-num text-base font-extrabold text-white leading-none">
                    {dateObj.getDate()}
                  </span>
                  <span
                    className={`font-en text-[10px] font-bold uppercase ${
                      isMonthStart ? 'text-teal-400' : 'text-slate-500'
                    }`}
                  >
                    {monthShort}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {isToday && (
                    <span className="text-[10px] font-bold text-teal-300">اليوم ·</span>
                  )}
                  <span
                    className={`text-[11px] font-semibold ${
                      isFriday ? 'text-teal-400' : 'text-slate-400'
                    }`}
                  >
                    {AR_DAYS[dateObj.getDay()]}
                  </span>
                </div>
              </div>

              {/* Entries */}
              {entries.length > 0 ? (
                <div className="space-y-1.5">
                  {entries.map((entryString, idx) => {
                    const { type, shift } = parseEntry(entryString);
                    const tone = getEntryTone(type, shift);
                    const text = getEntryDisplayText(type);

                    return (
                      <div
                        key={`${key}-${idx}`}
                        className={`rounded-lg border px-2 py-1 text-[11px] font-semibold flex items-center justify-between gap-1 leading-tight ${tone}`}
                      >
                        <span className="truncate">{text}</span>
                        <span className="flex items-center gap-1 shrink-0">
                          {type !== 'annual' && type !== 'dayoff' && (
                            <span className="font-en text-[9px] opacity-80">
                              {getShiftShortCode(shift)}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(ev) => {
                              ev.stopPropagation();
                              onDeleteEntry(key, idx);
                            }}
                            className="w-5 h-5 rounded flex items-center justify-center hover:bg-black/30 text-current transition-colors cursor-pointer"
                            aria-label="حذف البند"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="h-10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Plus className="w-3 h-3" />
                    <span>{selectedType ? 'تطبيق' : 'إضافة'}</span>
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

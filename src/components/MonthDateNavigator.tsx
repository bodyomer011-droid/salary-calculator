import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import {
  formatCycleSpan,
  formatMonthTitle,
  getCurrentMonthKey,
  getSavedMonthsForYear,
  MONTHS_META,
  shiftMonthKey,
} from '../lib/payroll';

interface MonthDateNavigatorProps {
  month: string;
  onChange: (nextMonth: string) => void;
  username: string | null;
  isDemoMode: boolean;
}

export const MonthDateNavigator: React.FC<MonthDateNavigatorProps> = ({
  month,
  onChange,
  username,
  isDemoMode,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const currentMonthKey = getCurrentMonthKey();
  const { ar, en, year } = formatMonthTitle(month);
  const [pickerYear, setPickerYear] = useState(year);
  const cycleSpan = formatCycleSpan(month);

  const selectedMonthNum = Number(month.split('-')[1]) || 1;
  const savedMonths = useMemo(
    () => getSavedMonthsForYear(username, isDemoMode, pickerYear),
    [username, isDemoMode, pickerYear, pickerOpen]
  );

  const openPicker = () => {
    setPickerYear(year);
    setPickerOpen(true);
  };

  const handlePickMonth = (m: number) => {
    onChange(`${pickerYear}-${String(m).padStart(2, '0')}`);
    setPickerOpen(false);
  };

  return (
    <>
      <div className="rounded-2xl bg-[#121a2b] border border-slate-800 px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-2">
        {/* Previous Month (in RTL, right chevron goes back in time) */}
        <button
          type="button"
          onClick={() => onChange(shiftMonthKey(month, -1))}
          aria-label="الشهر السابق"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0b111e] hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Center Clickable Month & Cycle Range */}
        <button
          type="button"
          onClick={openPicker}
          className="flex-1 min-w-0 min-h-[44px] px-3 py-1 rounded-xl hover:bg-slate-800/60 transition-colors cursor-pointer text-center"
        >
          <div className="flex items-center justify-center gap-2">
            <CalendarDays className="w-4 h-4 text-teal-400 shrink-0" />
            <span className="text-base sm:text-lg font-extrabold text-white truncate">
              {ar} {year}
            </span>
            <span className="font-en text-xs font-semibold text-slate-400 hidden sm:inline">
              · {en}
            </span>
          </div>
          <div className="font-num text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate" dir="ltr">
            {cycleSpan}
          </div>
        </button>

        {/* Quick Jump to Today + Next Month */}
        <div className="flex items-center gap-1.5 shrink-0">
          {month !== currentMonthKey && (
            <button
              type="button"
              onClick={() => onChange(currentMonthKey)}
              title="الشهر الحالي"
              className="min-h-[44px] px-2.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-teal-300 text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">الحالي</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onChange(shiftMonthKey(month, 1))}
            aria-label="الشهر التالي"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#0b111e] hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Custom Month & Year Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#121a2b] border-t sm:border border-slate-700 p-5 pb-safe shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white">اختر الشهر والسنة · Select Month</h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Year Selector */}
            <div className="flex items-center justify-between bg-[#0b111e] border border-slate-800 rounded-xl p-1.5 mb-4">
              <button
                type="button"
                onClick={() => setPickerYear((y) => y - 1)}
                className="min-w-[42px] min-h-[40px] rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="السنة السابقة"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <span className="font-num text-base font-extrabold text-white">{pickerYear}</span>
              <button
                type="button"
                onClick={() => setPickerYear((y) => y + 1)}
                className="min-w-[42px] min-h-[40px] rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="السنة التالية"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* 12 Months Grid */}
            <div className="grid grid-cols-3 gap-2">
              {MONTHS_META.map((m) => {
                const isActive = pickerYear === year && m.num === selectedMonthNum;
                const hasData = savedMonths.has(m.num);
                return (
                  <button
                    key={m.num}
                    type="button"
                    onClick={() => handlePickMonth(m.num)}
                    className={`min-h-[56px] rounded-xl border px-2 py-2 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-teal-400 text-slate-950 border-teal-300'
                        : 'bg-[#0b111e] text-slate-200 border-slate-800 hover:border-teal-400/50 hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="text-xs font-bold">{m.ar}</span>
                    <span
                      className={`font-en text-[11px] font-semibold ${
                        isActive ? 'text-slate-900' : hasData ? 'text-teal-400' : 'text-slate-500'
                      }`}
                    >
                      {m.en} {hasData && !isActive ? '· مسجل' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

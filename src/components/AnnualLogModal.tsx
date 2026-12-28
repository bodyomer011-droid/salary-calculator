import React from 'react';
import { CalendarCheck2, X } from 'lucide-react';
import { AR_DAYS, MONTHS_META } from '../lib/payroll';
import { AnnualLeaveStats } from '../types/payroll';

interface AnnualLogModalProps {
  open: boolean;
  stats: AnnualLeaveStats;
  onClose: () => void;
  onJumpToDate: (dateKey: string) => void;
}

export const AnnualLogModal: React.FC<AnnualLogModalProps> = ({
  open,
  stats,
  onClose,
  onJumpToDate,
}) => {
  if (!open) return null;

  const pct = stats.quota > 0 ? Math.min(100, Math.round((stats.used / stats.quota) * 100)) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[85dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#121a2b] border-t sm:border border-slate-700 p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                Annual Leave · سجل السنوي ({stats.year})
              </h3>
              <p className="text-[11px] text-slate-400">Jan – Dec {stats.year}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-3 gap-2.5 mb-4">
          <div className="rounded-xl bg-[#0b111e] border border-slate-800 p-3 text-center">
            <div className="text-[11px] text-slate-400">الإجمالي</div>
            <div className="font-num text-xl font-extrabold text-white mt-0.5">{stats.quota}</div>
          </div>
          <div className="rounded-xl bg-[#0b111e] border border-slate-800 p-3 text-center">
            <div className="text-[11px] text-slate-400">المستخدم</div>
            <div className="font-num text-xl font-extrabold text-cyan-400 mt-0.5">{stats.used}</div>
          </div>
          <div className="rounded-xl bg-[#0b111e] border border-slate-800 p-3 text-center">
            <div className="text-[11px] text-slate-400">المتبقي</div>
            <div
              className={`font-num text-xl font-extrabold mt-0.5 ${
                stats.remaining < 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {stats.remaining}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                stats.remaining < 0 ? 'bg-rose-500' : 'bg-cyan-400'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Dates List */}
        <div>
          <div className="text-xs font-semibold text-slate-400 mb-2">
            الأيام المسجلة ({stats.dates.length})
          </div>
          {stats.dates.length === 0 ? (
            <div className="rounded-xl bg-[#0b111e] border border-slate-800 p-4 text-center text-xs text-slate-400">
              لم تسجل أي أيام Annual في سنة {stats.year} بعد.
            </div>
          ) : (
            <div className="space-y-1.5">
              {stats.dates.map((dateKey) => {
                const [y, m, d] = dateKey.split('-').map(Number);
                const dt = new Date(y, m - 1, d);
                const mMeta = MONTHS_META[m - 1];
                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => {
                      onJumpToDate(dateKey);
                      onClose();
                    }}
                    className="w-full min-h-[44px] rounded-xl bg-[#0b111e] hover:bg-slate-800 border border-slate-800 px-3.5 py-2 flex items-center justify-between text-xs transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-slate-200">
                      {AR_DAYS[dt.getDay()]} · {d} {mMeta?.ar}
                    </span>
                    <span className="font-num text-cyan-400 font-bold">{dateKey}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

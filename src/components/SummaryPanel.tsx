import React from 'react';
import { AlertTriangle, FileSpreadsheet, FileText } from 'lucide-react';
import { formatMoneyExact } from '../lib/payroll';
import { AnnualLeaveStats, PendingMonthAlert, SalarySummary } from '../types/payroll';

interface SummaryPanelProps {
  summary: SalarySummary;
  annualStats: AnnualLeaveStats;
  pendingAlerts: PendingMonthAlert[];
  isDemoMode: boolean;
  onOpenAnnualLog: () => void;
  onExportPDF: () => void;
  onExportSheets: () => void;
  busy: boolean;
}

export const SummaryPanel: React.FC<SummaryPanelProps> = ({
  summary,
  annualStats,
  pendingAlerts,
  isDemoMode,
  onOpenAnnualLog,
  onExportPDF,
  onExportSheets,
  busy,
}) => {
  return (
    <div className="space-y-4">
      {/* Net Salary Focal Card */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 p-5 text-white shadow-lg">
        <div className="flex items-center justify-between text-xs font-semibold text-emerald-100/90">
          <span>صافي المرتب</span>
          <span className="font-en">Net Salary</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-num text-3xl sm:text-4xl font-extrabold tracking-tight">
            {formatMoneyExact(summary.grandTotal)}
          </span>
          <span className="font-en text-sm font-bold text-emerald-100">EGP</span>
        </div>
        <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-emerald-50/90">
          <span>Hourly Rate</span>
          <span className="font-num font-bold">{summary.hourlyRate.toFixed(2)} EGP/h</span>
        </div>
      </div>

      {/* Pending Compensations Alert */}
      {pendingAlerts.length > 0 && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>تعويضات متبقية في شهور سابقة</span>
          </div>
          <div className="space-y-1.5">
            {pendingAlerts.map((item) => (
              <div
                key={item.month}
                className="flex items-center justify-between text-xs text-slate-200 py-1 border-t border-amber-500/15 first:border-t-0"
              >
                <span className="font-num">{item.month}</span>
                <span className="font-num text-amber-300 font-semibold">
                  +{item.surplusDays.toFixed(1)}d ({item.surplusValue.toFixed(0)} EGP)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Financial Breakdown */}
      <div className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4">
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">تفاصيل الصافي</h3>
          <span className="font-en text-xs text-slate-400">Breakdown</span>
        </div>

        <div className="divide-y divide-slate-800/80 text-sm">
          <Row label="الأساسي · Base" value={formatMoneyExact(summary.base)} />
          <Row label="إضافي · OT ×2" value={formatMoneyExact(summary.ot2Value)} tone="text-emerald-400" />
          <Row label="إضافي · OT ×1.5" value={formatMoneyExact(summary.otNightValue)} tone="text-violet-400" />
          <Row label="مكافأة · Bonus" value={formatMoneyExact(summary.bonus)} />
          <Row label="بدلات / فائض · Allowances" value={formatMoneyExact(summary.allowances)} tone="text-teal-400" />
          <Row
            label="الخصم الصافي · Deductions"
            value={summary.netDeductions > 0 ? `-${formatMoneyExact(summary.netDeductions)}` : '0'}
            tone="text-rose-400"
          />
        </div>
      </div>

      {/* Hours, Days & Annual Balance */}
      <div className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4">
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">رصيد الساعات والأيام</h3>
          <span className="font-en text-xs text-slate-400">Balance</span>
        </div>

        <div className="divide-y divide-slate-800/80 text-xs sm:text-sm">
          <button
            type="button"
            onClick={onOpenAnnualLog}
            className="w-full flex items-center justify-between gap-2 py-2.5 text-right hover:bg-slate-800/40 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
          >
            <span className="text-cyan-300 font-semibold">
              Annual ({annualStats.year}) · متبقي
            </span>
            <span
              className={`font-num font-bold ${
                annualStats.remaining < 0 ? 'text-rose-400' : 'text-cyan-300'
              }`}
            >
              {annualStats.remaining} / {annualStats.quota}d
            </span>
          </button>
          <Row
            label="ساعات ×2 (فعلي ← محتسب)"
            value={
              summary.rawX2Label === '0h'
                ? '0h'
                : `${summary.rawX2Label} → ${summary.totX2Label}`
            }
          />
          <Row
            label="ساعات ×1.5 (فعلي ← محتسب)"
            value={
              summary.rawNightLabel === '0h'
                ? '0h'
                : `${summary.rawNightLabel} → ${summary.totNightLabel}`
            }
          />
          <Row label="Double Paid · عيد" value={`${summary.holidayDaysCount}d`} />
          <Row label="Friday ×2 · جمعة" value={`${summary.fridayDaysCount}d`} />
          <Row label="Double · يوم" value={`${summary.doubleWorkDaysCount}d`} />
          <Row label="إجمالي الأيام الإضافية" value={summary.extraDaysLabel} tone="text-teal-300" />
          <Row label="قيمة التعويضات · Comp" value={`${formatMoneyExact(summary.compValue)} EGP`} tone="text-sky-400" />
          <Row label="إجمالي الخصم قبل التسوية" value={`${formatMoneyExact(summary.rawDeductions)} EGP`} tone="text-rose-400" />
          <Row
            label="صافي الأيام بعد التسوية"
            value={summary.netDaysLabel}
            tone={summary.isNetNegative ? 'text-rose-400' : 'text-emerald-400'}
          />
        </div>
      </div>

      {/* Export Actions */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={onExportPDF}
          className="min-h-[46px] rounded-xl bg-[#121a2b] hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          <FileText className="w-4 h-4 text-violet-400 shrink-0" />
          <span>تصدير PDF</span>
        </button>

        <button
          type="button"
          disabled={busy || isDemoMode}
          onClick={onExportSheets}
          title={isDemoMode ? 'متاح للحسابات المرتبطة فقط' : 'تصدير إلى Google Sheets'}
          className="min-h-[46px] rounded-xl bg-[#121a2b] hover:bg-slate-800 border border-slate-700 text-slate-100 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Google Sheets</span>
        </button>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value: string; tone?: string }> = ({
  label,
  value,
  tone = 'text-slate-100',
}) => (
  <div className="flex items-center justify-between gap-2 py-2.5">
    <span className="text-slate-300">{label}</span>
    <span className={`font-num font-bold ${tone}`}>{value}</span>
  </div>
);

import React, { useRef } from 'react';
import {
  CloudDownload,
  CloudUpload,
  Download,
  LogOut,
  Trash2,
  Upload,
} from 'lucide-react';
import { SalaryConfig } from '../types/payroll';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  username: string;
  isDemoMode: boolean;
  config: SalaryConfig;
  hourlyRate: number;
  onConfigChange: (next: SalaryConfig) => void;
  onCloudSave: () => void;
  onCloudLoad: () => void;
  onBackupExport: () => void;
  onBackupImport: (file: File) => void;
  onRequestClearMonth: () => void;
  onLogout: () => void;
  busy: boolean;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  username,
  isDemoMode,
  config,
  hourlyRate,
  onConfigChange,
  onCloudSave,
  onCloudLoad,
  onBackupExport,
  onBackupImport,
  onRequestClearMonth,
  onLogout,
  busy,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const updateField = (field: keyof SalaryConfig, raw: string) => {
    const num = Number(raw);
    onConfigChange({
      ...config,
      [field]: Number.isFinite(num) ? num : 0,
    });
  };

  return (
    <div className="space-y-4">
      {/* Salary Config */}
      <div className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4 sm:p-5">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">إعدادات الراتب</h3>
          <span className="font-en text-xs text-slate-400">Salary Config</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Base · الأساسي</label>
            <input
              type="number"
              value={config.base}
              onChange={(e) => updateField('base', e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700/80 px-3 font-num text-sm font-bold text-white focus:outline-none focus:border-teal-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Days · أيام العمل</label>
            <input
              type="number"
              value={config.days}
              onChange={(e) => updateField('days', e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700/80 px-3 font-num text-sm font-bold text-white focus:outline-none focus:border-teal-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Hours · ساعات/يوم</label>
            <input
              type="number"
              value={config.hours}
              onChange={(e) => updateField('hours', e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700/80 px-3 font-num text-sm font-bold text-white focus:outline-none focus:border-teal-400"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Bonus · المكافأة</label>
            <input
              type="number"
              value={config.bonus}
              onChange={(e) => updateField('bonus', e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700/80 px-3 font-num text-sm font-bold text-white focus:outline-none focus:border-teal-400"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-xs text-cyan-400 mb-1.5">Annual · رصيد سنوي</label>
            <input
              type="number"
              value={config.annualQuota}
              onChange={(e) => updateField('annualQuota', e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-cyan-500/35 px-3 font-num text-sm font-bold text-cyan-200 focus:outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800/90 flex items-center justify-between text-sm">
          <span className="text-slate-400">Hourly Rate · سعر الساعة</span>
          <span className="font-num font-bold text-teal-400">
            {hourlyRate.toFixed(2)} EGP
          </span>
        </div>
      </div>

      {/* Sync & Backup */}
      <div className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">المزامنة والنسخ الاحتياطي</h3>
          <span className="font-en text-xs text-slate-400">Sync & Backup</span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={busy || isDemoMode}
            onClick={onCloudSave}
            className="min-h-[46px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
          >
            <CloudUpload className="w-4 h-4 shrink-0" />
            <span>حفظ في Sheet</span>
          </button>

          <button
            type="button"
            disabled={busy || isDemoMode}
            onClick={onCloudLoad}
            className="min-h-[46px] rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/35 text-indigo-300 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
          >
            <CloudDownload className="w-4 h-4 shrink-0" />
            <span>استيراد Sheet</span>
          </button>

          <button
            type="button"
            onClick={onBackupExport}
            className="min-h-[44px] rounded-xl bg-[#0b111e] hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Backup JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] rounded-xl bg-[#0b111e] hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-slate-400 shrink-0" />
            <span>Restore JSON</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onBackupImport(file);
              e.target.value = '';
            }}
          />
        </div>

        <button
          type="button"
          onClick={onRequestClearMonth}
          className="w-full min-h-[44px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>مسح بيانات الشهر · Clear Month</span>
        </button>
      </div>

      {/* App & Account */}
      <div className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Account · الحساب</span>
          <span className="font-semibold text-slate-200">
            {username} {isDemoMode ? '· Demo' : ''}
          </span>
        </div>

        <PWAInstallButton variant="full" showFallback />

        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[44px] rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-rose-400" />
          <span>Sign Out · خروج</span>
        </button>
      </div>
    </div>
  );
};

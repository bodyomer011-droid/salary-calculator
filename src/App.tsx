import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar as CalendarIcon,
  CalendarCheck2,
  Check,
  CloudUpload,
  LogOut,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  X,
} from 'lucide-react';
import { ActionPalette } from './components/ActionPalette';
import { AdminPanel } from './components/AdminPanel';
import { AnnualLogModal } from './components/AnnualLogModal';
import { BrandLogo } from './components/BrandLogo';
import { CalendarGrid } from './components/CalendarGrid';
import { DayBottomSheet } from './components/DayBottomSheet';
import { LoginView } from './components/LoginView';
import { MonthDateNavigator } from './components/MonthDateNavigator';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsPanel } from './components/SettingsPanel';
import { SummaryPanel } from './components/SummaryPanel';
import {
  exportReportToSheets,
  fetchAdminDataAPI,
  importMonthFromCloud,
  loginUser,
  saveMonthToCloud,
} from './lib/api';
import {
  buildSheetsExportRows,
  downloadJsonBackup,
  generateSalaryPDF,
} from './lib/export';
import {
  calculateAnnualLeaveStats,
  calculateSalarySummary,
  DEFAULT_CONFIG,
  formatMoneyExact,
  generateDemoMonthData,
  getCurrentMonthKey,
  getEntryDisplayText,
  getLocalStorageKey,
  isLocalMonthDirty,
  loadLocalMonth,
  normalizeEntries,
  saveLocalMonth,
  scanPendingCompensations,
  setLocalMonthDirty,
} from './lib/payroll';
import {
  DaysData,
  PendingMonthAlert,
  SalaryConfig,
  ShiftType,
  ToastNotice,
  UserRole,
} from './types/payroll';

type MobileTab = 'calendar' | 'log' | 'summary' | 'settings' | 'admin';
type DesktopView = 'workspace' | 'settings' | 'admin';

export default function App() {
  const [user, setUser] = useState<string | null>(() => {
    if (sessionStorage.getItem('salary_app_demo') === 'true') return 'Demo User';
    return localStorage.getItem('salary_app_user');
  });
  const [userRole, setUserRole] = useState<UserRole>(() => {
    if (sessionStorage.getItem('salary_app_demo') === 'true') return 'user';
    return localStorage.getItem('salary_app_role') === 'admin' ? 'admin' : 'user';
  });
  const [adminToken, setAdminToken] = useState<string>(
    () => localStorage.getItem('salary_app_admin_token') || ''
  );
  const [pendingReqCount, setPendingReqCount] = useState(0);

  const [isDemoMode, setIsDemoMode] = useState<boolean>(
    () => sessionStorage.getItem('salary_app_demo') === 'true'
  );

  const [month, setMonth] = useState<string>(() => getCurrentMonthKey());
  const [config, setConfig] = useState<SalaryConfig>(DEFAULT_CONFIG);
  const [daysData, setDaysData] = useState<DaysData>({});
  const [pendingAlerts, setPendingAlerts] = useState<PendingMonthAlert[]>([]);

  // Night is the primary default shift; Morning & Overnight are extra shifts
  const [selectedShift, setSelectedShift] = useState<ShiftType>('night');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [activeDaySheet, setActiveDaySheet] = useState<string | null>(null);
  const [annualModalOpen, setAnnualModalOpen] = useState(false);

  const [mobileTab, setMobileTab] = useState<MobileTab>('calendar');
  const [desktopView, setDesktopView] = useState<DesktopView>('workspace');

  const [busyText, setBusyText] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'unsynced'>('idle');
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [noteModalDate, setNoteModalDate] = useState<string | null>(null);
  const [noteModalValue, setNoteModalValue] = useState('');

  const syncSeqRef = useRef(0);
  const autoSaveTimerRef = useRef<number | null>(null);
  const savedResetTimerRef = useRef<number | null>(null);
  const pendingAutoSaveRef = useRef<{
    user: string;
    month: string;
    config: SalaryConfig;
    daysData: DaysData;
  } | null>(null);

  const isAdmin = !isDemoMode && userRole === 'admin' && Boolean(adminToken);

  const notify = useCallback((kind: ToastNotice['kind'], text: string) => {
    const id = Date.now();
    setToast({ id, kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  const summary = useMemo(
    () => calculateSalarySummary(daysData, config, month),
    [daysData, config, month]
  );

  const annualStats = useMemo(
    () =>
      calculateAnnualLeaveStats(
        user,
        isDemoMode,
        month,
        daysData,
        config.annualQuota
      ),
    [user, isDemoMode, month, daysData, config.annualQuota]
  );

  const pushMonthToCloudSilent = useCallback(
    async (
      targetUser: string,
      targetMonth: string,
      targetConf: SalaryConfig,
      targetDays: DaysData
    ) => {
      setSyncState('saving');
      try {
        const res = await saveMonthToCloud(targetUser, targetMonth, targetConf, targetDays);
        if (res.status === 'success') {
          setLocalMonthDirty(targetUser, targetMonth, false);
          setSyncState('saved');
          if (savedResetTimerRef.current) window.clearTimeout(savedResetTimerRef.current);
          savedResetTimerRef.current = window.setTimeout(() => {
            setSyncState((prev) => (prev === 'saved' ? 'idle' : prev));
          }, 2500);
        } else {
          setSyncState('unsynced');
        }
      } catch {
        setSyncState('unsynced');
      }
    },
    []
  );

  const flushPendingAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const pending = pendingAutoSaveRef.current;
    if (pending) {
      pendingAutoSaveRef.current = null;
      void pushMonthToCloudSilent(
        pending.user,
        pending.month,
        pending.config,
        pending.daysData
      );
    }
  }, [pushMonthToCloudSilent]);

  // Sync month data when user / month / demo changes
  const syncFromCloud = useCallback(
    async (targetUser: string, targetMonth: string, silent = false) => {
      const reqSeq = ++syncSeqRef.current;
      if (!silent) setBusyText('جاري الاستيراد...');
      try {
        const res = await importMonthFromCloud(targetUser, targetMonth);
        // Drop stale response if user switched months or edited locally while fetching
        if (silent && reqSeq !== syncSeqRef.current) return;

        if (res.status === 'success' && res.data) {
          const savedAnnual = Number(
            localStorage.getItem(`sal_annual_quota_${targetUser}`) ||
              DEFAULT_CONFIG.annualQuota
          );
          const nextConf: SalaryConfig = {
            base: Number(res.data.baseSalary || DEFAULT_CONFIG.base),
            days: Number(res.data.config?.workDays || DEFAULT_CONFIG.days),
            hours: Number(res.data.config?.workHours || DEFAULT_CONFIG.hours),
            bonus: Number(res.data.config?.bonus ?? DEFAULT_CONFIG.bonus),
            annualQuota: Number.isFinite(savedAnnual) ? savedAnnual : DEFAULT_CONFIG.annualQuota,
          };
          const nextDays = res.data.daysData || {};
          setConfig(nextConf);
          setDaysData(nextDays);
          saveLocalMonth(targetUser, targetMonth, nextDays, nextConf);
          setLocalMonthDirty(targetUser, targetMonth, false);
          setSyncState('idle');
          if (!silent) notify('success', 'تم تحديث البيانات من Sheet');
        } else if (!silent && res.status === 'empty') {
          notify('info', 'لا توجد بيانات محفوظة لهذا الشهر');
        }
      } catch {
        if (!silent) notify('error', 'تعذر الاتصال بـ Google Sheets');
      } finally {
        if (!silent) setBusyText(null);
      }
    },
    [notify]
  );

  // Silently fetch pending access requests count for Admin badge
  useEffect(() => {
    if (!user || !isAdmin) {
      setPendingReqCount(0);
      return;
    }
    fetchAdminDataAPI(user, adminToken)
      .then((res) => {
        if (res.status === 'success' && res.requests) {
          setPendingReqCount(res.requests.filter((r) => r.status === 'Pending').length);
        }
      })
      .catch(() => {});
  }, [user, isAdmin, adminToken]);

  useEffect(() => {
    if (!user) return;
    if (isDemoMode) {
      setConfig(DEFAULT_CONFIG);
      setDaysData(generateDemoMonthData(month));
      setPendingAlerts([]);
      return;
    }

    // Flush any pending unsaved edits from the previous month before switching
    flushPendingAutoSave();

    const local = loadLocalMonth(user, month);
    const hasUnsyncedLocal = isLocalMonthDirty(user, month);

    if (local) {
      setConfig(local.conf);
      setDaysData(local.days);
    } else {
      setDaysData({});
    }
    setPendingAlerts(scanPendingCompensations(user, month));

    if (hasUnsyncedLocal && local) {
      // Never overwrite unsynced local edits with older cloud data — push them instead
      syncSeqRef.current += 1;
      void pushMonthToCloudSilent(user, month, local.conf, local.days);
    } else {
      syncFromCloud(user, month, true);
    }
  }, [user, isDemoMode, month, syncFromCloud, flushPendingAutoSave, pushMonthToCloudSilent]);

  // Flush unsynced edits automatically when back online
  useEffect(() => {
    const handleOnline = () => {
      if (!user || isDemoMode) return;
      if (pendingAutoSaveRef.current) {
        flushPendingAutoSave();
      } else if (isLocalMonthDirty(user, month)) {
        const local = loadLocalMonth(user, month);
        if (local) void pushMonthToCloudSilent(user, month, local.conf, local.days);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [user, isDemoMode, month, flushPendingAutoSave, pushMonthToCloudSilent]);

  const persistLocal = useCallback(
    (nextDays: DaysData, nextConf: SalaryConfig) => {
      if (!user || isDemoMode) return;
      syncSeqRef.current += 1;
      saveLocalMonth(user, month, nextDays, nextConf);
      setLocalMonthDirty(user, month, true);
      setPendingAlerts(scanPendingCompensations(user, month));
      setSyncState('saving');

      pendingAutoSaveRef.current = {
        user,
        month,
        config: nextConf,
        daysData: nextDays,
      };

      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = window.setTimeout(() => {
        autoSaveTimerRef.current = null;
        const pending = pendingAutoSaveRef.current;
        if (!pending) return;
        pendingAutoSaveRef.current = null;
        void pushMonthToCloudSilent(
          pending.user,
          pending.month,
          pending.config,
          pending.daysData
        );
      }, 1200);
    },
    [user, isDemoMode, month, pushMonthToCloudSilent]
  );

  const handleLogin = async (username: string, password: string) => {
    setBusyText('جاري التحقق...');
    try {
      const res = await loginUser(username, password);
      if (res.status === 'success' && res.username) {
        const role: UserRole = res.role === 'admin' ? 'admin' : 'user';
        const token = res.token || '';
        sessionStorage.removeItem('salary_app_demo');
        localStorage.setItem('salary_app_user', res.username);
        localStorage.setItem('salary_app_role', role);
        if (token) localStorage.setItem('salary_app_admin_token', token);
        else localStorage.removeItem('salary_app_admin_token');

        setIsDemoMode(false);
        setUserRole(role);
        setAdminToken(token);
        setUser(res.username);
        notify('success', `أهلاً ${res.username}${role === 'admin' ? ' · Admin' : ''}`);
      } else {
        notify('error', res.message || 'بيانات الدخول غير صحيحة');
      }
    } catch {
      notify('error', 'فشل الاتصال بالخادم');
    } finally {
      setBusyText(null);
    }
  };

  const handleStartDemo = () => {
    sessionStorage.setItem('salary_app_demo', 'true');
    setIsDemoMode(true);
    setUserRole('user');
    setAdminToken('');
    setUser('Demo User');
    notify('info', 'Demo Mode · بيانات تجريبية');
  };

  const handleLogout = () => {
    flushPendingAutoSave();
    localStorage.removeItem('salary_app_user');
    localStorage.removeItem('salary_app_role');
    localStorage.removeItem('salary_app_admin_token');
    sessionStorage.removeItem('salary_app_demo');
    setUser(null);
    setUserRole('user');
    setAdminToken('');
    setIsDemoMode(false);
    setDaysData({});
    setSelectedType(null);
    setActiveDaySheet(null);
    setDesktopView('workspace');
    setMobileTab('calendar');
  };

  const handleConfigChange = (next: SalaryConfig) => {
    setConfig(next);
    persistLocal(daysData, next);
  };

  const addEntryToDay = (dateKey: string, type: string) => {
    setDaysData((prev) => {
      const existing = normalizeEntries(prev[dateKey]);
      if (
        (type === 'annual' || type === 'dayoff') &&
        existing.some((e) => e.split('|')[0] === type)
      ) {
        return prev;
      }
      const next: DaysData = {
        ...prev,
        [dateKey]: [...existing, `${type}|${selectedShift}`],
      };
      persistLocal(next, config);
      return next;
    });
  };

  const addNoteToDay = (dateKey: string, note: string) => {
    setDaysData((prev) => {
      const existing = normalizeEntries(prev[dateKey]);
      const next: DaysData = {
        ...prev,
        [dateKey]: [...existing, `comment*${note}|${selectedShift}`],
      };
      persistLocal(next, config);
      return next;
    });
  };

  const deleteEntryFromDay = (dateKey: string, entryIndex: number) => {
    setDaysData((prev) => {
      const existing = [...normalizeEntries(prev[dateKey])];
      existing.splice(entryIndex, 1);
      const next = { ...prev };
      if (existing.length === 0) delete next[dateKey];
      else next[dateKey] = existing;
      persistLocal(next, config);
      return next;
    });
  };

  const clearSingleDay = (dateKey: string) => {
    setDaysData((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      persistLocal(next, config);
      return next;
    });
  };

  const handleDayClick = (dateKey: string) => {
    if (!selectedType) {
      setActiveDaySheet(dateKey);
      return;
    }
    if (selectedType === 'clear') {
      clearSingleDay(dateKey);
      return;
    }
    if (selectedType === 'comment') {
      setNoteModalDate(dateKey);
      setNoteModalValue('');
      return;
    }
    addEntryToDay(dateKey, selectedType);
  };

  const handleSelectTool = (type: string) => {
    setSelectedType((prev) => (prev === type ? null : type));
  };

  const handleJumpToDate = (dateKey: string) => {
    const [y, m, d] = dateKey.split('-').map(Number);
    const targetDate = d >= 26 ? new Date(y, m, 1) : new Date(y, m - 1, 1);
    const targetMonth = `${targetDate.getFullYear()}-${String(
      targetDate.getMonth() + 1
    ).padStart(2, '0')}`;
    setMonth(targetMonth);
    setDesktopView('workspace');
    setMobileTab('calendar');
  };

  const handleCloudSave = async () => {
    if (!user || isDemoMode) {
      notify('info', 'الحفظ في Sheet متاح للحسابات الفعلية فقط');
      return;
    }
    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    pendingAutoSaveRef.current = null;
    setBusyText('جاري الحفظ...');
    setSyncState('saving');
    try {
      const res = await saveMonthToCloud(user, month, config, daysData);
      if (res.status === 'success') {
        setLocalMonthDirty(user, month, false);
        setSyncState('saved');
        if (savedResetTimerRef.current) window.clearTimeout(savedResetTimerRef.current);
        savedResetTimerRef.current = window.setTimeout(() => {
          setSyncState((prev) => (prev === 'saved' ? 'idle' : prev));
        }, 2500);
        notify('success', 'تم الحفظ في Google Sheet');
      } else {
        setSyncState('unsynced');
        notify('error', res.message || 'فشل الحفظ');
      }
    } catch {
      setSyncState('unsynced');
      notify('error', 'فشل الاتصال بـ Google Sheets');
    } finally {
      setBusyText(null);
    }
  };

  const handleExportPDF = async () => {
    if (!user) return;
    setBusyText('جاري إنشاء PDF...');
    try {
      await generateSalaryPDF(user, month, config, daysData, summary);
      notify('success', 'تم تنزيل كشف PDF');
    } catch {
      notify('error', 'تعذر إنشاء ملف PDF');
    } finally {
      setBusyText(null);
    }
  };

  const handleExportSheets = async () => {
    if (!user || isDemoMode) {
      notify('info', 'التصدير متاح للحسابات المرتبطة فقط');
      return;
    }
    setBusyText('جاري التصدير...');
    try {
      const { summaryRows, dailyRows } = buildSheetsExportRows(month, daysData, summary);
      const res = await exportReportToSheets(user, month, summaryRows, dailyRows);
      if (res.status === 'success') notify('success', 'تم تصدير التقرير في Google Sheet');
      else notify('error', res.message || 'فشل التصدير');
    } catch {
      notify('error', 'تعذر الاتصال بـ Google Sheets');
    } finally {
      setBusyText(null);
    }
  };

  const handleBackupExport = () => {
    if (!user) return;
    downloadJsonBackup(user, month, isDemoMode, daysData, config);
    notify('success', 'تم تنزيل Backup JSON');
  };

  const handleBackupImport = (file: File) => {
    if (!user) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        let count = 0;
        Object.entries(parsed).forEach(([k, v]) => {
          if (k.startsWith('sal_')) {
            const m = k.replace('sal_', '');
            if (isDemoMode) {
              const payload = v as { days?: DaysData };
              setDaysData(payload.days || {});
            } else {
              localStorage.setItem(getLocalStorageKey(user, m), JSON.stringify(v));
            }
            count++;
          }
        });
        if (!isDemoMode) {
          const loaded = loadLocalMonth(user, month);
          if (loaded) {
            setConfig(loaded.conf);
            setDaysData(loaded.days);
          }
          setPendingAlerts(scanPendingCompensations(user, month));
        }
        notify('success', `تم استيراد ${count} شهر`);
      } catch {
        notify('error', 'ملف النسخة الاحتياطية غير صالح');
      }
    };
    reader.readAsText(file);
  };

  const confirmClearMonth = () => {
    setDaysData({});
    if (user && !isDemoMode) {
      persistLocal({}, config);
    }
    setConfirmClearOpen(false);
    notify('info', 'تم مسح بيانات الشهر وحفظ التعديل');
  };

  if (!user) {
    return (
      <>
        <OfflineIndicator />
        <LoginView
          onLogin={handleLogin}
          onStartDemo={handleStartDemo}
          onNotify={notify}
          loading={!!busyText}
        />
        {toast && <ToastBanner toast={toast} onClose={() => setToast(null)} />}
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-[#0b111e] text-slate-100 pb-24 lg:pb-10">
      <OfflineIndicator />

      {/* Top Bar — Clean 3-Zone Contract */}
      <header className="sticky top-0 z-30 h-14 bg-[#0b111e]/90 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandLogo size={30} />
            <span className="font-en text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
              Aln Nmer
            </span>
          </div>

          {/* Zone 2: Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-400">
            <button
              type="button"
              onClick={() => setDesktopView('workspace')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                desktopView === 'workspace' ? 'text-teal-400' : 'hover:text-slate-100'
              }`}
            >
              التقويم والملخص
            </button>
            <button
              type="button"
              onClick={() => setAnnualModalOpen(true)}
              className="py-1 transition-colors whitespace-nowrap shrink-0 hover:text-cyan-300 cursor-pointer"
            >
              سجل Annual ({annualStats.remaining}/{annualStats.quota})
            </button>
            <button
              type="button"
              onClick={() => setDesktopView('settings')}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                desktopView === 'settings' ? 'text-teal-400' : 'hover:text-slate-100'
              }`}
            >
              الإعدادات
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setDesktopView('admin')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  desktopView === 'admin' ? 'text-teal-400' : 'hover:text-slate-100'
                }`}
              >
                Admin{pendingReqCount > 0 ? ` (${pendingReqCount})` : ''}
              </button>
            )}
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            {!isDemoMode && (
              <button
                type="button"
                disabled={!!busyText}
                onClick={handleCloudSave}
                className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-lg font-bold text-xs px-3.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  syncState === 'unsynced'
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : 'bg-teal-400 hover:bg-teal-300 text-slate-950'
                }`}
              >
                {syncState === 'saved' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <CloudUpload className={`w-3.5 h-3.5 ${syncState === 'saving' ? 'animate-pulse' : ''}`} />
                )}
                <span>
                  {syncState === 'saving'
                    ? 'جاري الحفظ...'
                    : syncState === 'saved'
                    ? 'تم الحفظ'
                    : syncState === 'unsynced'
                    ? 'حفظ في Sheet'
                    : 'Sync Save'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              title={`خروج (${user})`}
              aria-label="خروج"
              className="hidden lg:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-4">
        {/* Show Month Navigator + KPI Strip except when focused on Admin view */}
        {desktopView !== 'admin' && mobileTab !== 'admin' && (
          <>
            <MonthDateNavigator
              month={month}
              onChange={setMonth}
              username={user}
              isDemoMode={isDemoMode}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-200">{user}</span>
                {isAdmin && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-en text-teal-400 font-semibold">Admin</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-en">Primary Shift: Night</span>
                {isDemoMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-400 font-semibold">Demo</span>
                  </>
                )}
              </div>
              {selectedType && (
                <div className="flex items-center gap-2 text-teal-300 font-semibold">
                  <span>الأداة النشطة: {getEntryDisplayText(selectedType)}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedType(null)}
                    className="text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              )}
            </div>

            <section
              className={`grid grid-cols-2 lg:grid-cols-4 gap-3 ${
                mobileTab === 'settings' ? 'hidden lg:grid' : 'grid'
              }`}
            >
              <KpiCard
                label="صافي المرتب"
                sub={`${summary.hourlyRate.toFixed(2)}/h`}
                value={`${formatMoneyExact(summary.grandTotal)} EGP`}
                tone="text-emerald-400"
              />

              <button
                type="button"
                onClick={() => setAnnualModalOpen(true)}
                className="rounded-xl bg-[#121a2b] hover:bg-[#162136] border border-cyan-500/35 hover:border-cyan-400/70 p-3.5 text-right transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1 text-[11px] text-cyan-300">
                  <span className="inline-flex items-center gap-1 truncate font-semibold">
                    <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
                    <span>رصيد Annual</span>
                  </span>
                  <span className="font-num opacity-80 shrink-0">{annualStats.year}</span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-1">
                  <span
                    className={`font-num text-lg sm:text-xl font-extrabold ${
                      annualStats.remaining < 0 ? 'text-rose-400' : 'text-cyan-300'
                    }`}
                  >
                    {annualStats.remaining} / {annualStats.quota}
                  </span>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">
                    مستخدم {annualStats.used}
                  </span>
                </div>
              </button>

              <KpiCard
                label="أيام إضافية"
                sub="Extra Days"
                value={summary.extraDaysLabel}
                tone="text-slate-100"
              />

              <KpiCard
                label="الخصومات"
                sub="Deductions"
                value={
                  summary.netDeductions > 0
                    ? `-${formatMoneyExact(summary.netDeductions)} EGP`
                    : '0 EGP'
                }
                tone={summary.netDeductions > 0 ? 'text-rose-400' : 'text-slate-400'}
              />
            </section>
          </>
        )}

        {/* DESKTOP ADMIN VIEW */}
        {desktopView === 'admin' && isAdmin && (
          <div className="hidden lg:block max-w-4xl">
            <AdminPanel
              adminUser={user}
              adminToken={adminToken}
              onNotify={notify}
              onPendingCountChange={setPendingReqCount}
            />
          </div>
        )}

        {/* DESKTOP SETTINGS VIEW */}
        {desktopView === 'settings' && (
          <div className="hidden lg:block max-w-3xl">
            <SettingsPanel
              username={user}
              isDemoMode={isDemoMode}
              config={config}
              hourlyRate={summary.hourlyRate}
              onConfigChange={handleConfigChange}
              onCloudSave={handleCloudSave}
              onCloudLoad={() => syncFromCloud(user, month, false)}
              onBackupExport={handleBackupExport}
              onBackupImport={handleBackupImport}
              onRequestClearMonth={() => setConfirmClearOpen(true)}
              onLogout={handleLogout}
              busy={!!busyText}
            />
          </div>
        )}

        {/* DESKTOP WORKSPACE VIEW (2-Column) */}
        {desktopView === 'workspace' && (
          <div className="hidden lg:grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-5">
              <section className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-white">إدخال سريع · Quick Log</h2>
                  <span className="text-xs text-slate-400">
                    اختر بند ثم اضغط اليوم، أو اضغط اليوم مباشرة
                  </span>
                </div>
                <ActionPalette
                  selectedShift={selectedShift}
                  onShiftChange={setSelectedShift}
                  selectedType={selectedType}
                  onSelectType={handleSelectTool}
                  hourlyRate={summary.hourlyRate}
                />
              </section>

              <section className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-white">جدول الأيام · Cycle 26–25</h2>
                  <span className="font-num text-xs text-slate-400">{month}</span>
                </div>
                <CalendarGrid
                  month={month}
                  daysData={daysData}
                  selectedType={selectedType}
                  onDayClick={handleDayClick}
                  onDeleteEntry={deleteEntryFromDay}
                />
              </section>
            </div>

            <aside className="lg:col-span-4 space-y-5 sticky top-20">
              <SummaryPanel
                summary={summary}
                annualStats={annualStats}
                pendingAlerts={pendingAlerts}
                isDemoMode={isDemoMode}
                onOpenAnnualLog={() => setAnnualModalOpen(true)}
                onExportPDF={handleExportPDF}
                onExportSheets={handleExportSheets}
                busy={!!busyText}
              />
            </aside>
          </div>
        )}

        {/* MOBILE VIEWS */}
        <div className="lg:hidden space-y-4">
          {mobileTab === 'calendar' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white">جدول الأيام · 26 – 25</h2>
                <span className="text-xs text-slate-400">اضغط على أي يوم للتعديل</span>
              </div>
              <CalendarGrid
                month={month}
                daysData={daysData}
                selectedType={selectedType}
                onDayClick={handleDayClick}
                onDeleteEntry={deleteEntryFromDay}
              />
            </section>
          )}

          {mobileTab === 'log' && (
            <section className="space-y-4">
              <div className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-white">وضع الإدخال السريع · Paint</h2>
                  {selectedType && (
                    <button
                      type="button"
                      onClick={() => setSelectedType(null)}
                      className="text-xs text-teal-400 font-semibold cursor-pointer"
                    >
                      إلغاء التحديد
                    </button>
                  )}
                </div>
                <ActionPalette
                  selectedShift={selectedShift}
                  onShiftChange={setSelectedShift}
                  selectedType={selectedType}
                  onSelectType={handleSelectTool}
                  hourlyRate={summary.hourlyRate}
                  compact
                />
              </div>

              <CalendarGrid
                month={month}
                daysData={daysData}
                selectedType={selectedType}
                onDayClick={handleDayClick}
                onDeleteEntry={deleteEntryFromDay}
              />
            </section>
          )}

          {mobileTab === 'summary' && (
            <SummaryPanel
              summary={summary}
              annualStats={annualStats}
              pendingAlerts={pendingAlerts}
              isDemoMode={isDemoMode}
              onOpenAnnualLog={() => setAnnualModalOpen(true)}
              onExportPDF={handleExportPDF}
              onExportSheets={handleExportSheets}
              busy={!!busyText}
            />
          )}

          {mobileTab === 'settings' && (
            <SettingsPanel
              username={user}
              isDemoMode={isDemoMode}
              config={config}
              hourlyRate={summary.hourlyRate}
              onConfigChange={handleConfigChange}
              onCloudSave={handleCloudSave}
              onCloudLoad={() => syncFromCloud(user, month, false)}
              onBackupExport={handleBackupExport}
              onBackupImport={handleBackupImport}
              onRequestClearMonth={() => setConfirmClearOpen(true)}
              onLogout={handleLogout}
              busy={!!busyText}
            />
          )}

          {mobileTab === 'admin' && isAdmin && (
            <AdminPanel
              adminUser={user}
              adminToken={adminToken}
              onNotify={notify}
              onPendingCountChange={setPendingReqCount}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0d1424]/95 backdrop-blur-md border-t border-slate-800 pb-safe">
        <div className={`grid ${isAdmin ? 'grid-cols-5' : 'grid-cols-4'} h-16`}>
          <MobileNavItem
            active={mobileTab === 'calendar'}
            icon={<CalendarIcon className="w-5 h-5" />}
            label="التقويم"
            onClick={() => setMobileTab('calendar')}
          />
          <MobileNavItem
            active={mobileTab === 'log'}
            icon={<Wrench className="w-5 h-5" />}
            label="الإدخال"
            onClick={() => setMobileTab('log')}
          />
          <MobileNavItem
            active={mobileTab === 'summary'}
            icon={<BarChart3 className="w-5 h-5" />}
            label="الملخص"
            onClick={() => setMobileTab('summary')}
          />
          <MobileNavItem
            active={mobileTab === 'settings'}
            icon={<SlidersHorizontal className="w-5 h-5" />}
            label="الإعدادات"
            onClick={() => setMobileTab('settings')}
          />
          {isAdmin && (
            <MobileNavItem
              active={mobileTab === 'admin'}
              icon={<ShieldCheck className="w-5 h-5" />}
              label={pendingReqCount > 0 ? `Admin (${pendingReqCount})` : 'Admin'}
              onClick={() => setMobileTab('admin')}
            />
          )}
        </div>
      </nav>

      {/* Day Entry Bottom Sheet */}
      <DayBottomSheet
        dateKey={activeDaySheet}
        entries={activeDaySheet ? normalizeEntries(daysData[activeDaySheet]) : []}
        selectedShift={selectedShift}
        hourlyRate={summary.hourlyRate}
        onShiftChange={setSelectedShift}
        onClose={() => setActiveDaySheet(null)}
        onAddEntry={addEntryToDay}
        onAddNote={addNoteToDay}
        onDeleteEntry={deleteEntryFromDay}
        onClearDay={clearSingleDay}
      />

      {/* Annual Leave Log Modal */}
      <AnnualLogModal
        open={annualModalOpen}
        stats={annualStats}
        onClose={() => setAnnualModalOpen(false)}
        onJumpToDate={handleJumpToDate}
      />

      {/* Quick Note Modal */}
      {noteModalDate && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setNoteModalDate(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#121a2b] border border-slate-700 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">Note · {noteModalDate}</h3>
              <button
                type="button"
                onClick={() => setNoteModalDate(null)}
                className="min-w-[34px] min-h-[34px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (noteModalValue.trim()) {
                  addNoteToDay(noteModalDate, noteModalValue.trim());
                }
                setNoteModalDate(null);
              }}
              className="space-y-3"
            >
              <input
                type="text"
                autoFocus
                value={noteModalValue}
                onChange={(e) => setNoteModalValue(e.target.value)}
                placeholder="اكتب الملاحظة..."
                className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white focus:outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-teal-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                حفظ الملاحظة
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Clear Month Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#121a2b] border border-slate-700 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white mb-2">مسح بيانات شهر {month}؟</h3>
            <p className="text-xs text-slate-400 mb-5">
              سيتم حذف الإدخالات المحلية لهذا الشهر فقط.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="min-h-[42px] rounded-xl bg-slate-800 text-slate-200 font-semibold text-sm cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={confirmClearMonth}
                className="min-h-[42px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm cursor-pointer"
              >
                مسح
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {busyText && (
        <div className="fixed inset-0 z-50 bg-[#0b111e]/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full border-2 border-teal-400/30 border-t-teal-400 animate-spin" />
          <p className="text-sm font-semibold text-slate-200">{busyText}</p>
        </div>
      )}

      {/* Toast Notification */}
      {toast && <ToastBanner toast={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

const KpiCard: React.FC<{ label: string; sub: string; value: string; tone: string }> = ({
  label,
  sub,
  value,
  tone,
}) => (
  <div className="rounded-xl bg-[#121a2b] border border-slate-800 p-3.5">
    <div className="flex items-center justify-between gap-1 text-[11px] text-slate-400">
      <span className="truncate">{label}</span>
      <span className="font-en opacity-70 shrink-0">{sub}</span>
    </div>
    <div className={`mt-1.5 font-num text-lg sm:text-xl font-extrabold truncate ${tone}`}>
      {value}
    </div>
  </div>
);

const MobileNavItem: React.FC<{
  active: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}> = ({ active, icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
      active ? 'text-teal-400' : 'text-slate-400 hover:text-slate-200'
    }`}
  >
    {icon}
    <span className="text-[10px] font-semibold whitespace-nowrap">{label}</span>
  </button>
);

const ToastBanner: React.FC<{ toast: ToastNotice; onClose: () => void }> = ({
  toast,
  onClose,
}) => {
  const tone =
    toast.kind === 'success'
      ? 'bg-emerald-500/95 text-slate-950'
      : toast.kind === 'error'
      ? 'bg-rose-500/95 text-white'
      : 'bg-slate-800/95 text-slate-100 border border-slate-700';

  return (
    <div
      className={`fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold shadow-xl flex items-center gap-3 ${tone}`}
    >
      <span>{toast.text}</span>
      <button
        type="button"
        onClick={onClose}
        className="opacity-75 hover:opacity-100 cursor-pointer"
        aria-label="إغلاق"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

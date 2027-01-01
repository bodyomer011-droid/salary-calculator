import {
  AnnualLeaveStats,
  DaysData,
  PendingMonthAlert,
  SalaryConfig,
  SalarySummary,
  ShiftType,
  StoredMonthData,
} from '../types/payroll';

export const DEFAULT_CONFIG: SalaryConfig = {
  base: 6484,
  days: 26,
  hours: 8,
  bonus: 300,
  annualQuota: 14,
};

export const SHIFT_OPTIONS: {
  id: ShiftType;
  label: string;
  tag: string;
  isPrimary: boolean;
}[] = [
  { id: 'night', label: 'Night', tag: 'أساسي', isPrimary: true },
  { id: 'morning', label: 'Morning', tag: 'إضافي', isPrimary: false },
  { id: 'overnight', label: 'Overnight', tag: 'إضافي', isPrimary: false },
];

export const OT_HOURS_LIST = [0.5, 1, 2, 3, 4, 5, 6, 7, 8];
export const ADJUST_HOURS_LIST = [0.5, 1, 2, 3, 4, 5];

export const AR_DAYS = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export const MONTHS_META = [
  { num: 1, ar: 'يناير', en: 'Jan' },
  { num: 2, ar: 'فبراير', en: 'Feb' },
  { num: 3, ar: 'مارس', en: 'Mar' },
  { num: 4, ar: 'أبريل', en: 'Apr' },
  { num: 5, ar: 'مايو', en: 'May' },
  { num: 6, ar: 'يونيو', en: 'Jun' },
  { num: 7, ar: 'يوليو', en: 'Jul' },
  { num: 8, ar: 'أغسطس', en: 'Aug' },
  { num: 9, ar: 'سبتمبر', en: 'Sep' },
  { num: 10, ar: 'أكتوبر', en: 'Oct' },
  { num: 11, ar: 'نوفمبر', en: 'Nov' },
  { num: 12, ar: 'ديسمبر', en: 'Dec' },
];

export function getCurrentMonthKey(): string {
  const now = new Date();
  const target =
    now.getDate() >= 26
      ? new Date(now.getFullYear(), now.getMonth() + 1, 1)
      : new Date(now.getFullYear(), now.getMonth(), 1);
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthStr: string, delta: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthTitle(monthStr: string): { ar: string; en: string; year: number } {
  const [y, m] = monthStr.split('-').map(Number);
  const meta = MONTHS_META[(m || 1) - 1] || MONTHS_META[0];
  return { ar: meta.ar, en: meta.en, year: y };
}

export function formatCycleSpan(monthStr: string): string {
  const { start, end } = getCycleDateRange(monthStr);
  const sm = MONTHS_META[start.getMonth()]?.en || '';
  const em = MONTHS_META[end.getMonth()]?.en || '';
  return `${start.getDate()} ${sm} ${start.getFullYear()} → ${end.getDate()} ${em} ${end.getFullYear()}`;
}

export function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getCycleDateRange(monthStr: string): { start: Date; end: Date } {
  const [y, m] = monthStr.split('-').map(Number);
  return {
    start: new Date(y, m - 2, 26, 0, 0, 0),
    end: new Date(y, m - 1, 25, 23, 59, 59),
  };
}

export function getCycleDays(monthStr: string): Date[] {
  const { start, end } = getCycleDateRange(monthStr);
  const result: Date[] = [];
  const loop = new Date(start);
  while (loop <= end) {
    result.push(new Date(loop));
    loop.setDate(loop.getDate() + 1);
  }
  return result;
}

export function normalizeEntries(raw: string[] | string | undefined): string[] {
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

export function parseEntry(entry: string): { type: string; shift: ShiftType } {
  const [type, rawShift] = entry.split('|');
  const shift: ShiftType =
    rawShift === 'morning' || rawShift === 'overnight' || rawShift === 'night'
      ? rawShift
      : 'night';
  return { type, shift };
}

export function getShiftLabel(shift: ShiftType): string {
  if (shift === 'morning') return 'Morning';
  if (shift === 'overnight') return 'Overnight';
  return 'Night';
}

export function getShiftShortCode(shift: ShiftType): string {
  if (shift === 'morning') return 'M';
  if (shift === 'overnight') return 'ON';
  return 'N';
}

export function parseDurationHours(raw: string): number {
  const clean = String(raw || '')
    .trim()
    .replace(/h$/i, '');
  if (!clean) return 0;
  if (clean.includes(':')) {
    const [hStr, mStr] = clean.split(':');
    const h = Math.max(0, parseInt(hStr || '0', 10) || 0);
    const m = Math.max(0, parseInt(mStr || '0', 10) || 0);
    return h + m / 60;
  }
  return Math.max(0, parseFloat(clean) || 0);
}

export function formatDurationToken(hours: number, minutes: number): string {
  const totalMins = Math.max(
    0,
    Math.round((Number(hours) || 0) * 60 + (Number(minutes) || 0))
  );
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (m === 0) return `${h}`;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function formatHoursToHM(decimalHours: number): string {
  const totalMins = Math.round(Math.abs(decimalHours) * 60);
  if (totalMins === 0) return '0h';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (m === 0) return `${h}h`;
  return `${h}:${String(m).padStart(2, '0')}h`;
}

export function formatMoneyExact(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const hasCents = Math.abs(rounded - Math.round(rounded)) > 0.004;
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
}

export function getEntryDisplayText(type: string): string {
  if (type === '0.5h*2') return '0.5h ×2';
  if (type === '0.5h*1.5') return '0.5h ×1.5';
  if (type.endsWith('h*2')) {
    const dur = type.replace('h*2', '');
    return dur.includes(':') ? `${dur} ×2` : `${dur}h ×2`;
  }
  if (type.endsWith('h*1.5')) {
    const dur = type.replace('h*1.5', '');
    return dur.includes(':') ? `${dur} ×1.5` : `${dur}h ×1.5`;
  }
  if (type === 'dayoff') return 'Day Off · راحة';
  if (type === 'annual') return 'Annual · سنوي';
  if (type === 'holiday*2') return 'Double Paid';
  if (type === 'friday*2') return 'Friday ×2';
  if (type === 'double*1') return 'Double +1d';
  if (type === 'deduct*1d') return 'خصم 1d';
  if (type === 'deduct*2d') return 'خصم 2d';
  if (type === 'deduct*3d') return 'خصم 3d';
  if (type === 'comp*1d') return 'تعويض 1d';
  if (type === 'comp*2d') return 'تعويض 2d';
  if (type === 'comp*3d') return 'تعويض 3d';
  if (type.startsWith('deduct*') && type.endsWith('h')) {
    const dur = type.split('*')[1];
    return dur.includes(':') ? `خصم ${dur.replace('h', '')}` : `خصم ${dur}`;
  }
  if (type.startsWith('comp*') && type.endsWith('h')) {
    const dur = type.split('*')[1];
    return dur.includes(':') ? `تعويض ${dur.replace('h', '')}` : `تعويض ${dur}`;
  }
  if (type.startsWith('comment*')) {
    return type.substring(8);
  }
  return type;
}

export function getEntryTone(type: string, shift: ShiftType): string {
  if (type === 'annual') return 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45';
  if (type.startsWith('deduct')) return 'bg-rose-500/20 text-rose-200 border-rose-500/35';
  if (type.startsWith('comp')) return 'bg-sky-500/20 text-sky-200 border-sky-500/35';
  if (type === 'holiday*2' || type === 'friday*2' || type === 'double*1') {
    return 'bg-emerald-500/20 text-emerald-200 border-emerald-500/35';
  }
  if (type === 'dayoff') return 'bg-amber-500/20 text-amber-200 border-amber-500/35';
  if (type.startsWith('comment*')) return 'bg-slate-700/70 text-slate-200 border-slate-500/40';
  if (shift === 'morning') return 'bg-amber-500/20 text-amber-200 border-amber-500/35';
  if (shift === 'overnight') return 'bg-blue-500/20 text-blue-200 border-blue-500/35';
  return 'bg-violet-500/20 text-violet-200 border-violet-500/35';
}

function formatDaysAndMinutes(days: number, remainingMins: number): string {
  const h = Math.floor(remainingMins / 60);
  const m = remainingMins % 60;
  const timePart =
    remainingMins <= 0 ? '' : m === 0 ? `${h}h` : `${h}:${String(m).padStart(2, '0')}h`;
  if (days > 0 && timePart) return `${days} يوم · ${timePart}`;
  if (days > 0) return `${days} يوم`;
  if (timePart) return timePart;
  return '0 يوم';
}

export function calculateSalarySummary(
  daysData: DaysData,
  config: SalaryConfig,
  monthStr: string
): SalarySummary {
  const base = Number(config.base) || 0;
  const workDays = Number(config.days) || 26;
  const workHours = Number(config.hours) || 8;
  const bonus = Number(config.bonus) || 0;
  const rate = workDays > 0 && workHours > 0 ? base / workDays / workHours : 0;

  let ot2 = 0;
  let otNight = 0;
  let ded = 0;
  let allowances = 0;
  let compValue = 0;
  let hoursX2Count = 0;
  let hoursNightCount = 0;
  let holidayDaysCount = 0;
  let fridayDaysCount = 0;
  let doubleWorkDaysCount = 0;

  const { start, end } = getCycleDateRange(monthStr);

  Object.entries(daysData || {}).forEach(([dateKey, rawVal]) => {
    const [yy, mm, dd] = dateKey.split('-').map(Number);
    const d = new Date(yy, (mm || 1) - 1, dd || 1, 12, 0, 0);
    if (d >= start && d <= end) {
      const entries = normalizeEntries(rawVal);
      entries.forEach((entry) => {
        const v = entry.split('|')[0];
        if (v === 'deduct*1d') ded += rate * workHours;
        else if (v === 'deduct*2d') ded += rate * workHours * 2;
        else if (v === 'deduct*3d') ded += rate * workHours * 3;
        else if (v.startsWith('deduct*') && v.includes('h')) {
          ded += rate * parseDurationHours(v.split('*')[1]);
        } else if (v === 'holiday*2') {
          allowances += rate * workHours * 2;
          holidayDaysCount += 2;
        } else if (v === 'friday*2') {
          allowances += rate * workHours * 2;
          fridayDaysCount += 2;
        } else if (v === 'double*1') {
          allowances += rate * workHours;
          doubleWorkDaysCount += 1;
        } else if (v === 'comp*1d') compValue += rate * workHours;
        else if (v === 'comp*2d') compValue += rate * workHours * 2;
        else if (v === 'comp*3d') compValue += rate * workHours * 3;
        else if (v.startsWith('comp*') && v.includes('h')) {
          compValue += rate * parseDurationHours(v.split('*')[1]);
        } else if (v.includes('h*2')) {
          const h = parseDurationHours(v.split('h*')[0]);
          hoursX2Count += h;
          ot2 += h * 2 * rate;
        } else if (v.includes('h*1.5')) {
          const h = parseDurationHours(v.split('h*')[0]);
          hoursNightCount += h;
          otNight += h * 1.5 * rate;
        }
      });
    }
  });

  const rawDeduct = ded;
  if (compValue > 0) {
    if (compValue <= ded) {
      ded -= compValue;
    } else {
      allowances += compValue - ded;
      ded = 0;
    }
  }

  const totX2Hours = Math.round(hoursX2Count * 2 * 100) / 100;
  const totNightHours = Math.round(hoursNightCount * 1.5 * 100) / 100;
  const rawX2Label = formatHoursToHM(hoursX2Count);
  const totX2Label = formatHoursToHM(hoursX2Count * 2);
  const rawNightLabel = formatHoursToHM(hoursNightCount);
  const totNightLabel = formatHoursToHM(hoursNightCount * 1.5);

  const dayMins = Math.max(1, Math.round(workHours * 60));
  const totalEquivalentHours = hoursX2Count * 2 + hoursNightCount * 1.5;
  const totalEqMins = Math.round(totalEquivalentHours * 60);
  const daysFromHours = Math.floor(totalEqMins / dayMins);
  const remainingMins = totalEqMins % dayMins;
  const finalTotalDays =
    daysFromHours + holidayDaysCount + fridayDaysCount + doubleWorkDaysCount;

  const extraDaysLabel = formatDaysAndMinutes(finalTotalDays, remainingMins);

  const netCompDeductHours = rate > 0 ? (compValue - rawDeduct) / rate : 0;
  const totalNetHours =
    totalEquivalentHours +
    (holidayDaysCount + fridayDaysCount + doubleWorkDaysCount) * workHours +
    netCompDeductHours;

  const totalNetMins = Math.round(totalNetHours * 60);
  const isNetNegative = totalNetMins < 0;
  const absNetMins = Math.abs(totalNetMins);
  const netDays = Math.floor(absNetMins / dayMins);
  const netRemainingMins = absNetMins % dayMins;
  const baseNetLabel = formatDaysAndMinutes(netDays, netRemainingMins);
  const netDaysLabel =
    isNetNegative && absNetMins > 0 ? `-${baseNetLabel}` : baseNetLabel;

  const grandTotal = base + ot2 + otNight + allowances + bonus - ded;

  return {
    hourlyRate: rate,
    base,
    bonus,
    ot2Value: ot2,
    otNightValue: otNight,
    allowances,
    netDeductions: ded,
    rawDeductions: rawDeduct,
    compValue,
    grandTotal,
    totX2Hours,
    totNightHours,
    rawX2Label,
    totX2Label,
    rawNightLabel,
    totNightLabel,
    holidayDaysCount,
    fridayDaysCount,
    doubleWorkDaysCount,
    extraDaysLabel,
    netDaysLabel,
    isNetNegative: isNetNegative && absNetMins > 0,
  };
}

/**
 * Counts unique Annual Leave dates across Jan 1 – Dec 31 of the selected year
 * from all saved months in localStorage + the currently loaded month in memory.
 */
export function calculateAnnualLeaveStats(
  username: string | null,
  isDemoMode: boolean,
  selectedMonth: string,
  currentDaysData: DaysData,
  quota: number = DEFAULT_CONFIG.annualQuota
): AnnualLeaveStats {
  const year = Number(selectedMonth.split('-')[0]) || new Date().getFullYear();
  const yearPrefix = `${year}-`;
  const annualDates = new Set<string>();

  const collectFromDays = (daysMap: DaysData | undefined) => {
    if (!daysMap) return;
    Object.entries(daysMap).forEach(([dateKey, rawVal]) => {
      if (!dateKey.startsWith(yearPrefix)) return;
      const entries = normalizeEntries(rawVal as string[] | string);
      if (entries.some((e) => e.split('|')[0] === 'annual')) {
        annualDates.add(dateKey);
      }
    });
  };

  if (username && !isDemoMode) {
    const prefix = `sal_${username}_`;
    const currentKey = getLocalStorageKey(username, selectedMonth);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(prefix) || key === currentKey) continue;
      try {
        const stored = JSON.parse(localStorage.getItem(key) || 'null');
        if (stored?.days) collectFromDays(stored.days);
      } catch {
        // Ignore malformed cache
      }
    }
  }

  collectFromDays(currentDaysData);

  const sortedDates = Array.from(annualDates).sort();
  const safeQuota = Math.max(0, Number(quota) || 14);
  const used = sortedDates.length;
  const remaining = safeQuota - used;

  return {
    year,
    quota: safeQuota,
    used,
    remaining,
    dates: sortedDates,
  };
}

export function getSavedMonthsForYear(
  username: string | null,
  isDemoMode: boolean,
  year: number
): Set<number> {
  const set = new Set<number>();
  if (!username || isDemoMode) return set;
  const prefix = `sal_${username}_${year}-`;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(prefix)) continue;
    const m = Number(key.replace(prefix, ''));
    if (m >= 1 && m <= 12) {
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || 'null');
        if (parsed?.days && Object.keys(parsed.days).length > 0) {
          set.add(m);
        }
      } catch {
        // Ignore
      }
    }
  }
  return set;
}

export function generateDemoMonthData(monthStr: string): DaysData {
  const days = getCycleDays(monthStr);
  const sample: DaysData = {};

  days.forEach((loop, idx) => {
    const key = formatDateKey(loop);
    const dow = loop.getDay();

    if (dow === 5 && idx === 4) {
      sample[key] = ['friday*2|night', '2h*2|morning'];
    } else if (dow === 5) {
      sample[key] = ['dayoff|night'];
    } else if (idx === 2) {
      sample[key] = ['2h*2|morning', 'comment*Morning cover|morning'];
    } else if (idx === 6) {
      sample[key] = ['3h*1.5|night'];
    } else if (idx === 9) {
      sample[key] = ['annual|night'];
    } else if (idx === 10) {
      sample[key] = ['annual|night'];
    } else if (idx === 12) {
      sample[key] = ['comp*1d|night', '1h*2|morning'];
    } else if (idx === 17) {
      sample[key] = ['holiday*2|overnight'];
    } else if (idx === 21) {
      sample[key] = ['4h*1.5|overnight'];
    } else if (idx === 25) {
      sample[key] = ['double*1|night'];
    }
  });

  return sample;
}

export function getLocalStorageKey(username: string, month: string): string {
  return `sal_${username}_${month}`;
}

export function loadLocalMonth(username: string, month: string): { days: DaysData; conf: SalaryConfig } | null {
  try {
    const raw = localStorage.getItem(getLocalStorageKey(username, month));
    if (!raw) return null;
    const parsed: StoredMonthData = JSON.parse(raw);
    const normalizedDays: DaysData = {};
    Object.entries(parsed.days || {}).forEach(([k, v]) => {
      normalizedDays[k] = normalizeEntries(v as string[] | string);
    });
    const savedAnnualQuota = Number(
      localStorage.getItem(`sal_annual_quota_${username}`) ||
        parsed.conf?.annualQuota ||
        DEFAULT_CONFIG.annualQuota
    );
    return {
      days: normalizedDays,
      conf: {
        base: Number(parsed.conf?.base ?? DEFAULT_CONFIG.base),
        days: Number(parsed.conf?.days ?? DEFAULT_CONFIG.days),
        hours: Number(parsed.conf?.hours ?? DEFAULT_CONFIG.hours),
        bonus: Number(parsed.conf?.bonus ?? DEFAULT_CONFIG.bonus),
        annualQuota: Number.isFinite(savedAnnualQuota) ? savedAnnualQuota : DEFAULT_CONFIG.annualQuota,
      },
    };
  } catch {
    return null;
  }
}

export function saveLocalMonth(
  username: string,
  month: string,
  days: DaysData,
  conf: SalaryConfig
): void {
  localStorage.setItem(
    getLocalStorageKey(username, month),
    JSON.stringify({ days, conf })
  );
  localStorage.setItem(`sal_annual_quota_${username}`, String(conf.annualQuota || 14));
}

export function isLocalMonthDirty(username: string, month: string): boolean {
  return localStorage.getItem(`sal_dirty_${username}_${month}`) === '1';
}

export function setLocalMonthDirty(username: string, month: string, dirty: boolean): void {
  const key = `sal_dirty_${username}_${month}`;
  if (dirty) localStorage.setItem(key, '1');
  else localStorage.removeItem(key);
}

export function scanPendingCompensations(
  username: string,
  currentMonth: string
): PendingMonthAlert[] {
  const flagged: PendingMonthAlert[] = [];
  const prefix = `sal_${username}_`;

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(prefix)) continue;
    const month = key.replace(prefix, '');
    if (month === currentMonth) continue;

    try {
      const stored = JSON.parse(localStorage.getItem(key) || 'null');
      if (!stored) continue;
      const summary = calculateSalarySummary(
        stored.days || {},
        {
          base: Number(stored.conf?.base || 0),
          days: Number(stored.conf?.days || 26),
          hours: Number(stored.conf?.hours || 8),
          bonus: Number(stored.conf?.bonus || 0),
          annualQuota: Number(stored.conf?.annualQuota || 14),
        },
        month
      );
      if (!summary.hourlyRate) continue;
      const surplus = summary.compValue - summary.rawDeductions;
      const dayValue = summary.hourlyRate * (Number(stored.conf?.hours || 8) || 8);
      const surplusDays = dayValue > 0 ? surplus / dayValue : 0;
      if (surplusDays >= 1) {
        flagged.push({ month, surplusDays, surplusValue: surplus });
      }
    } catch {
      // Ignore malformed entry
    }
  }

  return flagged.sort((a, b) => a.month.localeCompare(b.month));
}

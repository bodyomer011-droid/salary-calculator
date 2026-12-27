import { DaysData, PendingMonthAlert, SalaryConfig, SalarySummary, ShiftType, StoredMonthData } from '../types/payroll';

export const DEFAULT_CONFIG: SalaryConfig = {
  base: 6484,
  days: 26,
  hours: 8,
  bonus: 300,
};

export const SHIFT_OPTIONS: { id: ShiftType; ar: string; en: string }[] = [
  { id: 'morning', ar: 'صباحي', en: 'AM' },
  { id: 'night', ar: 'مسائي', en: 'PM' },
  { id: 'overnight', ar: 'سهر', en: 'Night' },
];

export const OT_HOURS_LIST = [0.5, 1, 2, 3, 4, 5, 6, 7, 8];
export const ADJUST_HOURS_LIST = [0.5, 1, 2, 3, 4, 5];

export const AR_DAYS = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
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
    rawShift === 'night' || rawShift === 'overnight' ? rawShift : 'morning';
  return { type, shift };
}

export function getShiftLabel(shift: ShiftType): string {
  if (shift === 'night') return 'مسائي';
  if (shift === 'overnight') return 'سهر';
  return 'صباحي';
}

export function getShiftShortCode(shift: ShiftType): string {
  if (shift === 'night') return 'PM';
  if (shift === 'overnight') return 'N';
  return 'AM';
}

export function getEntryDisplayText(type: string): string {
  if (type === '0.5h*2') return '0.5h ×2';
  if (type === '0.5h*1.5') return '0.5h ×1.5';
  if (type.endsWith('h*2')) return `${type.replace('h*2', '')}h ×2`;
  if (type.endsWith('h*1.5')) return `${type.replace('h*1.5', '')}h ×1.5`;
  if (type === 'dayoff') return 'Day Off · راحة';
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
    return `خصم ${type.split('*')[1]}`;
  }
  if (type.startsWith('comp*') && type.endsWith('h')) {
    return `تعويض ${type.split('*')[1]}`;
  }
  if (type.startsWith('comment*')) {
    return type.substring(8);
  }
  return type;
}

export function getEntryTone(type: string, shift: ShiftType): string {
  if (type.startsWith('deduct')) return 'bg-rose-500/20 text-rose-200 border-rose-500/35';
  if (type.startsWith('comp')) return 'bg-sky-500/20 text-sky-200 border-sky-500/35';
  if (type === 'holiday*2' || type === 'friday*2' || type === 'double*1') {
    return 'bg-emerald-500/20 text-emerald-200 border-emerald-500/35';
  }
  if (type === 'dayoff') return 'bg-amber-500/20 text-amber-200 border-amber-500/35';
  if (type.startsWith('comment*')) return 'bg-slate-700/70 text-slate-200 border-slate-500/40';
  if (shift === 'night') return 'bg-violet-500/20 text-violet-200 border-violet-500/35';
  if (shift === 'overnight') return 'bg-blue-500/20 text-blue-200 border-blue-500/35';
  return 'bg-teal-500/20 text-teal-200 border-teal-500/35';
}

function formatDaysAndHours(days: number, hours: number): string {
  if (days > 0 && hours > 0) return `${days} يوم · ${hours}h`;
  if (days > 0) return `${days} يوم`;
  if (hours > 0) return `${hours}h`;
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
          ded += rate * (parseFloat(v.split('*')[1].replace('h', '')) || 0);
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
          compValue += rate * (parseFloat(v.split('*')[1].replace('h', '')) || 0);
        } else if (v.includes('h*2')) {
          const h = parseFloat(v.split('h*')[0]) || 0;
          hoursX2Count += h;
          ot2 += h * 2 * rate;
        } else if (v.includes('h*1.5')) {
          const h = parseFloat(v.split('h*')[0]) || 0;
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

  const totalEquivalentHours = hoursX2Count * 2 + hoursNightCount * 1.5;
  const daysFromHours = Math.floor(totalEquivalentHours / 8);
  const remainingHours = Math.round((totalEquivalentHours % 8) * 100) / 100;
  const finalTotalDays =
    daysFromHours + holidayDaysCount + fridayDaysCount + doubleWorkDaysCount;

  const extraDaysLabel = formatDaysAndHours(finalTotalDays, remainingHours);

  const netCompDeductHours = rate > 0 ? (compValue - rawDeduct) / rate : 0;
  const totalNetHours =
    totalEquivalentHours +
    (holidayDaysCount + fridayDaysCount + doubleWorkDaysCount) * workHours +
    netCompDeductHours;

  const isNetNegative = totalNetHours < -0.001;
  const absHours = Math.abs(totalNetHours);
  const netDays = Math.floor(absHours / workHours);
  const netRemainingHours = Math.round((absHours % workHours) * 100) / 100;
  const baseNetLabel = formatDaysAndHours(netDays, netRemainingHours);
  const netDaysLabel =
    isNetNegative && (netDays > 0 || netRemainingHours > 0)
      ? `-${baseNetLabel}`
      : baseNetLabel;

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
    holidayDaysCount,
    fridayDaysCount,
    doubleWorkDaysCount,
    extraDaysLabel,
    netDaysLabel,
    isNetNegative: isNetNegative && (netDays > 0 || netRemainingHours > 0),
  };
}

export function generateDemoMonthData(monthStr: string): DaysData {
  const days = getCycleDays(monthStr);
  const sample: DaysData = {};

  days.forEach((loop, idx) => {
    const key = formatDateKey(loop);
    const dow = loop.getDay();

    if (dow === 5 && idx === 4) {
      sample[key] = ['friday*2|morning', '2h*2|morning'];
    } else if (dow === 5) {
      sample[key] = ['dayoff|morning'];
    } else if (idx === 2) {
      sample[key] = ['2h*2|morning', 'comment*Shift cover|morning'];
    } else if (idx === 6) {
      sample[key] = ['3h*1.5|night'];
    } else if (idx === 10) {
      sample[key] = ['deduct*1d|morning', 'comment*إجازة عارضة|morning'];
    } else if (idx === 12) {
      sample[key] = ['comp*1d|morning', '1h*2|morning'];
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

export function loadLocalMonth(username: string, month: string): StoredMonthData | null {
  try {
    const raw = localStorage.getItem(getLocalStorageKey(username, month));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const normalizedDays: DaysData = {};
    Object.entries(parsed.days || {}).forEach(([k, v]) => {
      normalizedDays[k] = normalizeEntries(v as string[] | string);
    });
    return {
      days: normalizedDays,
      conf: {
        base: Number(parsed.conf?.base ?? DEFAULT_CONFIG.base),
        days: Number(parsed.conf?.days ?? DEFAULT_CONFIG.days),
        hours: Number(parsed.conf?.hours ?? DEFAULT_CONFIG.hours),
        bonus: Number(parsed.conf?.bonus ?? DEFAULT_CONFIG.bonus),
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

export type ShiftType = 'night' | 'morning' | 'overnight';
export type UserRole = 'admin' | 'user';

export interface AccessRequestRecord {
  id: string;
  date: string;
  fullName: string;
  username: string;
  phone: string;
  note: string;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
}

export interface ManagedUserRecord {
  username: string;
  role: UserRole;
}

export interface SalaryConfig {
  base: number;
  days: number;
  hours: number;
  bonus: number;
  annualQuota: number;
}

export type DaysData = Record<string, string[]>;

export interface StoredMonthData {
  days: DaysData;
  conf: Partial<SalaryConfig>;
}

export interface SalarySummary {
  hourlyRate: number;
  base: number;
  bonus: number;
  ot2Value: number;
  otNightValue: number;
  allowances: number;
  netDeductions: number;
  rawDeductions: number;
  compValue: number;
  grandTotal: number;
  totX2Hours: number;
  totNightHours: number;
  rawX2Label: string;
  totX2Label: string;
  rawNightLabel: string;
  totNightLabel: string;
  holidayDaysCount: number;
  fridayDaysCount: number;
  doubleWorkDaysCount: number;
  extraDaysLabel: string;
  netDaysLabel: string;
  isNetNegative: boolean;
}

export interface AnnualLeaveStats {
  year: number;
  quota: number;
  used: number;
  remaining: number;
  dates: string[];
}

export interface PendingMonthAlert {
  month: string;
  surplusDays: number;
  surplusValue: number;
}

export interface ToastNotice {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

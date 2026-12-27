import { DaysData, SalaryConfig } from '../types/payroll';
import { normalizeEntries } from './payroll';

export const GOOGLE_SCRIPT_URL =
  import.meta.env.VITE_GOOGLE_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzXm33Ig4lIq6fLZl5Mny4izYal6sSQvKaJ6npzqhJ3ek3Gq_SYs63MmvW2xAOtKuw-5A/exec';

export interface LoginResponse {
  status: 'success' | 'error';
  username?: string;
  message?: string;
}

export interface ImportResponse {
  status: 'success' | 'empty' | 'error';
  message?: string;
  data?: {
    baseSalary: number;
    config?: {
      workDays: number;
      workHours: number;
      bonus: number;
    };
    daysData: DaysData;
  };
}

export interface BasicResponse {
  status: 'success' | 'error';
  message?: string;
}

export async function loginUser(username: string, password: string): Promise<LoginResponse> {
  const url = `${GOOGLE_SCRIPT_URL}?action=login&username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`;
  const res = await fetch(url);
  return (await res.json()) as LoginResponse;
}

export async function importMonthFromCloud(
  username: string,
  month: string
): Promise<ImportResponse> {
  const url = `${GOOGLE_SCRIPT_URL}?action=import&username=${encodeURIComponent(username)}&month=${encodeURIComponent(month)}`;
  const res = await fetch(url);
  const json = (await res.json()) as ImportResponse;

  if (json.status === 'success' && json.data?.daysData) {
    const normalized: DaysData = {};
    Object.entries(json.data.daysData).forEach(([k, v]) => {
      normalized[k] = normalizeEntries(v as string[] | string);
    });
    json.data.daysData = normalized;
  }
  return json;
}

export async function saveMonthToCloud(
  username: string,
  month: string,
  config: SalaryConfig,
  daysData: DaysData
): Promise<BasicResponse> {
  const payload = {
    username,
    month,
    baseSalary: config.base,
    daysData,
    config: {
      workDays: config.days,
      workHours: config.hours,
      bonus: config.bonus,
    },
  };

  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return (await res.json()) as BasicResponse;
}

export async function exportReportToSheets(
  username: string,
  month: string,
  summaryRows: string[][],
  dailyRows: string[][]
): Promise<BasicResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'exportExcel',
      username,
      month,
      summaryRows,
      dailyRows,
    }),
  });
  return (await res.json()) as BasicResponse;
}

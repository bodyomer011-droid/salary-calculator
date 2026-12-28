import {
  AccessRequestRecord,
  DaysData,
  ManagedUserRecord,
  SalaryConfig,
  UserRole,
} from '../types/payroll';
import { normalizeEntries } from './payroll';

export const GOOGLE_SCRIPT_URL =
  import.meta.env.VITE_GOOGLE_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzXm33Ig4lIq6fLZl5Mny4izYal6sSQvKaJ6npzqhJ3ek3Gq_SYs63MmvW2xAOtKuw-5A/exec';

export interface LoginResponse {
  status: 'success' | 'error';
  username?: string;
  role?: UserRole;
  token?: string;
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
  id?: string;
  message?: string;
}

export interface AdminDataResponse {
  status: 'success' | 'error';
  message?: string;
  requests?: AccessRequestRecord[];
  users?: ManagedUserRecord[];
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

export async function submitAccessRequestAPI(payload: {
  fullName: string;
  username: string;
  phone: string;
  note?: string;
}): Promise<BasicResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'requestAccess',
      ...payload,
    }),
  });
  return (await res.json()) as BasicResponse;
}

export async function fetchAdminDataAPI(
  adminUser: string,
  token: string
): Promise<AdminDataResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'adminGetData',
      adminUser,
      token,
    }),
  });
  return (await res.json()) as AdminDataResponse;
}

export async function approveAccessRequestAPI(
  adminUser: string,
  token: string,
  payload: { requestId: string; username: string; password: string; role: UserRole }
): Promise<BasicResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'adminApproveRequest',
      adminUser,
      token,
      ...payload,
    }),
  });
  return (await res.json()) as BasicResponse;
}

export async function rejectAccessRequestAPI(
  adminUser: string,
  token: string,
  requestId: string
): Promise<BasicResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'adminRejectRequest',
      adminUser,
      token,
      requestId,
    }),
  });
  return (await res.json()) as BasicResponse;
}

export async function addUserAPI(
  adminUser: string,
  token: string,
  payload: { username: string; password: string; role: UserRole }
): Promise<BasicResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'adminAddUser',
      adminUser,
      token,
      ...payload,
    }),
  });
  return (await res.json()) as BasicResponse;
}

export async function deleteUserAPI(
  adminUser: string,
  token: string,
  username: string
): Promise<BasicResponse> {
  const res = await fetch(GOOGLE_SCRIPT_URL, {
    method: 'POST',
    body: JSON.stringify({
      action: 'adminDeleteUser',
      adminUser,
      token,
      username,
    }),
  });
  return (await res.json()) as BasicResponse;
}

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  addUserAPI,
  approveAccessRequestAPI,
  deleteUserAPI,
  fetchAdminDataAPI,
  rejectAccessRequestAPI,
} from '../lib/api';
import { AccessRequestRecord, ManagedUserRecord, UserRole } from '../types/payroll';

interface AdminPanelProps {
  adminUser: string;
  adminToken: string;
  onNotify: (kind: 'success' | 'error' | 'info', text: string) => void;
  onPendingCountChange?: (count: number) => void;
}

function generateTempPassword(): string {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `AN${digits}`;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  adminUser,
  adminToken,
  onNotify,
  onPendingCountChange,
}) => {
  const [requests, setRequests] = useState<AccessRequestRecord[]>([]);
  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [loading, setLoading] = useState(false);

  // Approve modal state
  const [approvingReq, setApprovingReq] = useState<AccessRequestRecord | null>(null);
  const [approveUser, setApproveUser] = useState('');
  const [approvePass, setApprovePass] = useState('');
  const [approveRole, setApproveRole] = useState<UserRole>('user');
  const [lastApprovedInfo, setLastApprovedInfo] = useState<{
    fullName: string;
    username: string;
    password: string;
    phone: string;
  } | null>(null);

  // Add user inline form
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [deletingUser, setDeletingUser] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminDataAPI(adminUser, adminToken);
      if (res.status === 'success') {
        const reqs = res.requests || [];
        setRequests(reqs);
        setUsers(res.users || []);
        onPendingCountChange?.(reqs.filter((r) => r.status === 'Pending').length);
      } else {
        onNotify('error', res.message || 'تأكد من تحديث كود Code.gs في Apps Script');
      }
    } catch {
      onNotify('error', 'فشل تحميل بيانات الإدارة');
    } finally {
      setLoading(false);
    }
  }, [adminUser, adminToken, onNotify, onPendingCountChange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openApprove = (req: AccessRequestRecord) => {
    setApprovingReq(req);
    setApproveUser(req.username);
    setApprovePass(generateTempPassword());
    setApproveRole('user');
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingReq || !approveUser.trim() || !approvePass.trim()) return;

    setLoading(true);
    try {
      const res = await approveAccessRequestAPI(adminUser, adminToken, {
        requestId: approvingReq.id,
        username: approveUser.trim(),
        password: approvePass.trim(),
        role: approveRole,
      });
      if (res.status === 'success') {
        setLastApprovedInfo({
          fullName: approvingReq.fullName,
          username: approveUser.trim(),
          password: approvePass.trim(),
          phone: approvingReq.phone,
        });
        setApprovingReq(null);
        onNotify('success', `تم تفعيل حساب ${approveUser.trim()}`);
        await loadData();
      } else {
        onNotify('error', res.message || 'تعذر تفعيل الحساب');
      }
    } catch {
      onNotify('error', 'فشل الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (req: AccessRequestRecord) => {
    setLoading(true);
    try {
      const res = await rejectAccessRequestAPI(adminUser, adminToken, req.id);
      if (res.status === 'success') {
        onNotify('info', `تم رفض طلب ${req.fullName}`);
        await loadData();
      } else {
        onNotify('error', res.message || 'تعذر رفض الطلب');
      }
    } catch {
      onNotify('error', 'فشل الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword.trim()) {
      onNotify('error', 'أدخل Username و Password');
      return;
    }
    setLoading(true);
    try {
      const res = await addUserAPI(adminUser, adminToken, {
        username: newUsername.trim(),
        password: newPassword.trim(),
        role: newRole,
      });
      if (res.status === 'success') {
        onNotify('success', `تم إضافة ${newUsername.trim()}`);
        setNewUsername('');
        setNewPassword('');
        setNewRole('user');
        await loadData();
      } else {
        onNotify('error', res.message || 'فشل إضافة المستخدم');
      }
    } catch {
      onNotify('error', 'فشل الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (username: string) => {
    setLoading(true);
    try {
      const res = await deleteUserAPI(adminUser, adminToken, username);
      if (res.status === 'success') {
        onNotify('info', `تم حذف ${username}`);
        setDeletingUser(null);
        await loadData();
      } else {
        onNotify('error', res.message || 'تعذر الحذف');
      }
    } catch {
      onNotify('error', 'فشل الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  const copyCredentials = async (info: { username: string; password: string }) => {
    const text = `تم تفعيل حسابك على Aln Nmer Payroll:\nالرابط: ${window.location.origin}${window.location.pathname}\nUsername: ${info.username}\nPassword: ${info.password}`;
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'تم نسخ بيانات الدخول');
    } catch {
      onNotify('error', 'تعذر النسخ');
    }
  };

  const buildWhatsAppLink = (info: { phone: string; username: string; password: string }) => {
    const cleanPhone = info.phone.replace(/[^\d]/g, '');
    const intlPhone = cleanPhone.startsWith('01') ? `2${cleanPhone}` : cleanPhone;
    const msg = encodeURIComponent(
      `تم تفعيل حسابك على Aln Nmer Payroll ✅\nالرابط: ${window.location.origin}${window.location.pathname}\nUsername: ${info.username}\nPassword: ${info.password}`
    );
    return `https://wa.me/${intlPhone}?text=${msg}`;
  };

  const pendingRequests = requests.filter((r) => r.status === 'Pending');
  const archivedRequests = requests.filter((r) => r.status !== 'Pending');

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-teal-400" />
          <div>
            <h2 className="text-base font-extrabold text-white">Admin Dashboard · لوحة الإدارة</h2>
            <p className="text-xs text-slate-400">
              الطلبات المعلقة: {pendingRequests.length} · إجمالي المستخدمين: {users.length}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={loadData}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#121a2b] hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Just-Approved Quick Share Banner */}
      {lastApprovedInfo && (
        <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/40 p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-sm font-bold text-emerald-300">
                تم تفعيل حساب {lastApprovedInfo.fullName}
              </div>
              <div className="font-num text-xs text-slate-200 mt-1">
                Username: <strong>{lastApprovedInfo.username}</strong> · Password:{' '}
                <strong>{lastApprovedInfo.password}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastApprovedInfo(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copyCredentials(lastApprovedInfo)}
              className="min-h-[40px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ البيانات</span>
            </button>
            <a
              href={buildWhatsAppLink(lastApprovedInfo)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>إرسال عبر WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      {/* Pending Access Requests */}
      <section className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white">طلبات الحسابات الجديدة</h3>
          <span className="font-en text-xs text-slate-400">
            Requests ({pendingRequests.length})
          </span>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="rounded-xl bg-[#0b111e] border border-slate-800 p-5 text-center text-xs text-slate-400">
            لا توجد طلبات معلّقة حالياً.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl bg-[#0b111e] border border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                    <span>{req.fullName}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-en text-teal-400">{req.username}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-num">
                    <span>{req.phone}</span>
                    <span>·</span>
                    <span>{req.date}</span>
                    <span>·</span>
                    <span>{req.id}</span>
                  </div>
                  {req.note && (
                    <div className="text-xs text-slate-300 pt-0.5">ملاحظة: {req.note}</div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => openApprove(req)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>موافقة</span>
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleReject(req)}
                    className="min-h-[40px] px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>رفض</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Recent Processed Requests */}
        {archivedRequests.length > 0 && (
          <div className="pt-2">
            <div className="text-xs font-semibold text-slate-400 mb-2">
              السجل السابق ({archivedRequests.length})
            </div>
            <div className="divide-y divide-slate-800/80 text-xs">
              {archivedRequests.slice(0, 8).map((req) => (
                <div
                  key={req.id}
                  className="py-2 flex items-center justify-between gap-2 text-slate-300"
                >
                  <div className="truncate">
                    <span className="font-semibold">{req.fullName}</span>
                    <span className="text-slate-500 mx-1.5">·</span>
                    <span className="font-en text-slate-400">{req.username}</span>
                  </div>
                  <span
                    className={`font-en font-bold shrink-0 ${
                      req.status === 'Approved' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Users Management */}
      <section className="rounded-2xl bg-[#121a2b] border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-400" />
            <h3 className="text-sm font-bold text-white">إدارة المستخدمين</h3>
          </div>
          <span className="font-en text-xs text-slate-400">Users ({users.length})</span>
        </div>

        {/* Add User Form */}
        <form onSubmit={handleAddUser} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            type="text"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            placeholder="Username"
            className="min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
          <input
            type="text"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Password"
            className="min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value as UserRole)}
            className="min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-xs text-white focus:outline-none focus:border-teal-400"
          >
            <option value="user">User · موظف</option>
            <option value="admin">Admin · مدير</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="min-h-[42px] rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>إضافة موظف</span>
          </button>
        </form>

        {/* Users List */}
        <div className="divide-y divide-slate-800/80">
          {users.map((u) => {
            const isSelf = u.username.toLowerCase() === adminUser.toLowerCase();
            return (
              <div
                key={u.username}
                className="py-2.5 flex items-center justify-between gap-2 text-sm"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-slate-100 truncate">{u.username}</span>
                  <span className="text-slate-600">·</span>
                  <span
                    className={`font-en text-xs font-bold ${
                      u.role === 'admin' ? 'text-teal-400' : 'text-slate-400'
                    }`}
                  >
                    {u.role === 'admin' ? 'Admin' : 'User'}
                  </span>
                </div>
                {!isSelf && (
                  <button
                    type="button"
                    onClick={() => setDeletingUser(u.username)}
                    className="min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                    aria-label={`حذف ${u.username}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Approve Request Modal */}
      {approvingReq && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
          onClick={() => setApprovingReq(null)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#121a2b] border-t sm:border border-slate-700 p-5 pb-safe shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-4 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white">تفعيل حساب {approvingReq.fullName}</h3>
              <button
                type="button"
                onClick={() => setApprovingReq(null)}
                className="min-w-[34px] min-h-[34px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmApprove} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Username</label>
                <input
                  type="text"
                  value={approveUser}
                  onChange={(e) => setApproveUser(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-slate-400">Password</label>
                  <button
                    type="button"
                    onClick={() => setApprovePass(generateTempPassword())}
                    className="text-[11px] text-teal-400 hover:text-teal-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" />
                    <span>توليد كلمة مرور</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={approvePass}
                  onChange={(e) => setApprovePass(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 font-num text-sm text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Role · الصلاحية</label>
                <select
                  value={approveRole}
                  onChange={(e) => setApproveRole(e.target.value as UserRole)}
                  className="w-full min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white focus:outline-none focus:border-teal-400"
                >
                  <option value="user">User · موظف</option>
                  <option value="admin">Admin · مدير</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer disabled:opacity-50"
              >
                تأكيد وتفعيل الحساب
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Confirm Modal */}
      {deletingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setDeletingUser(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#121a2b] border border-slate-700 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-white mb-2">حذف المستخدم {deletingUser}؟</h3>
            <p className="text-xs text-slate-400 mb-5">
              سيتم حذفه من صفحة Users فقط (بيانات شهوره تظل محفوظة في التاب الخاص به).
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingUser(null)}
                className="min-h-[42px] rounded-xl bg-slate-800 text-slate-200 font-semibold text-sm cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDeleteUser(deletingUser)}
                className="min-h-[42px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm cursor-pointer"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

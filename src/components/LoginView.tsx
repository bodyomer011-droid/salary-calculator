import React, { useState } from 'react';
import { Eye, EyeOff, LogIn, Play, Send, UserPlus, X } from 'lucide-react';
import { submitAccessRequestAPI } from '../lib/api';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  onLogin: (username: string, password: string) => Promise<void>;
  onStartDemo: () => void;
  onNotify: (kind: 'success' | 'error' | 'info', text: string) => void;
  loading: boolean;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onStartDemo,
  onNotify,
  loading,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [reqName, setReqName] = useState('');
  const [reqUser, setReqUser] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      onNotify('error', 'أدخل Username و Password');
      return;
    }
    await onLogin(username.trim(), password.trim());
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqName.trim() || !reqUser.trim() || !reqPhone.trim()) {
      onNotify('error', 'املأ الاسم واسم المستخدم ورقم الهاتف');
      return;
    }

    setSubmittingReq(true);
    try {
      const res = await submitAccessRequestAPI({
        fullName: reqName.trim(),
        username: reqUser.trim(),
        phone: reqPhone.trim(),
        note: reqNote.trim(),
      });
      if (res.status === 'success') {
        onNotify('success', `تم إرسال الطلب بنجاح (${res.id || reqUser.trim()}) — سيتم التفعيل قريباً`);
        setRequestOpen(false);
        setReqName('');
        setReqUser('');
        setReqPhone('');
        setReqNote('');
      } else {
        onNotify('error', res.message || 'تعذر إرسال الطلب');
      }
    } catch {
      onNotify('error', 'فشل الاتصال بالخادم — حاول مرة أخرى');
    } finally {
      setSubmittingReq(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#0b111e] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl bg-[#121a2b] border border-slate-800 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-7">
          <BrandLogo size={68} className="mb-3" />
          <h1 className="font-en text-xl font-extrabold tracking-wide text-white">
            Aln Nmer Payroll
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            حاسبة المرتب والورديات · Cycle 26–25
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Username · اسم المستخدم
            </label>
            <input
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="اسم المستخدم"
              className="w-full min-h-[46px] rounded-xl bg-[#0b111e] border border-slate-700/80 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Password · كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[46px] rounded-xl bg-[#0b111e] border border-slate-700/80 px-3.5 pl-11 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="إظهار كلمة المرور"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-teal-400 hover:bg-teal-300 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'جاري الدخول...' : 'Sign In · دخول'}</span>
          </button>
        </form>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={onStartDemo}
            className="w-full min-h-[46px] rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 text-teal-400" />
            <span>Demo · تجربة سريعة</span>
          </button>

          <PWAInstallButton variant="full" showFallback />
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800/90 flex items-center justify-between text-xs text-slate-400">
          <span>ليس لديك حساب؟</span>
          <button
            type="button"
            onClick={() => setRequestOpen(true)}
            className="text-teal-400 hover:text-teal-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Request Access · طلب حساب</span>
          </button>
        </div>
      </div>

      {requestOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
          onClick={() => !submittingReq && setRequestOpen(false)}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#121a2b] border-t sm:border border-slate-700 p-5 pb-safe shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-white">Request Access · طلب حساب</h2>
              <button
                type="button"
                onClick={() => setRequestOpen(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRequestSubmit} className="space-y-3">
              <input
                type="text"
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="الاسم بالكامل"
                className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
              <input
                type="text"
                value={reqUser}
                onChange={(e) => setReqUser(e.target.value)}
                placeholder="Username المطلوب"
                className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
              <input
                type="tel"
                value={reqPhone}
                onChange={(e) => setReqPhone(e.target.value)}
                placeholder="رقم الهاتف / WhatsApp"
                className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
              <input
                type="text"
                value={reqNote}
                onChange={(e) => setReqNote(e.target.value)}
                placeholder="ملاحظة (اختياري)"
                className="w-full min-h-[44px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                disabled={submittingReq}
                className="w-full min-h-[46px] rounded-xl bg-teal-400 hover:bg-teal-300 disabled:opacity-60 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submittingReq ? 'جاري الإرسال...' : 'إرسال الطلب'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

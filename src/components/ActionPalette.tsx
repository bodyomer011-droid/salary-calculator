import React, { useState } from 'react';
import {
  CalendarCheck2,
  Clock,
  MessageSquare,
  Moon,
  Plus,
  Sun,
  Sunset,
  Trash2,
} from 'lucide-react';
import {
  ADJUST_HOURS_LIST,
  formatDurationToken,
  formatHoursToHM,
  formatMoneyExact,
  getEntryDisplayText,
  OT_HOURS_LIST,
  SHIFT_OPTIONS,
} from '../lib/payroll';
import { ShiftType } from '../types/payroll';

interface ActionPaletteProps {
  selectedShift: ShiftType;
  onShiftChange: (shift: ShiftType) => void;
  selectedType: string | null;
  onSelectType: (type: string) => void;
  hourlyRate?: number;
  mode?: 'select' | 'immediate';
  compact?: boolean;
}

type CategoryTab = 'ot2' | 'night' | 'adjust' | 'custom';
type CustomKind = 'ot2' | 'night' | 'comp' | 'deduct';

export const ActionPalette: React.FC<ActionPaletteProps> = ({
  selectedShift,
  onShiftChange,
  selectedType,
  onSelectType,
  hourlyRate = 0,
  mode = 'select',
  compact = false,
}) => {
  const [activeTab, setActiveTab] = useState<CategoryTab>('ot2');
  const [customHours, setCustomHours] = useState<string>('');
  const [customMinutes, setCustomMinutes] = useState<string>('');
  const [customKind, setCustomKind] = useState<CustomKind>('ot2');

  const isSelected = (type: string) => mode === 'select' && selectedType === type;

  const shiftIcon = (id: ShiftType) => {
    if (id === 'morning') return <Sun className="w-3.5 h-3.5 shrink-0" />;
    if (id === 'overnight') return <Moon className="w-3.5 h-3.5 shrink-0" />;
    return <Sunset className="w-3.5 h-3.5 shrink-0" />;
  };

  // Parse custom HH:MM values safely
  const parsedH = Math.min(24, Math.max(0, parseInt(customHours || '0', 10) || 0));
  const parsedM = Math.min(59, Math.max(0, parseInt(customMinutes || '0', 10) || 0));
  const totalCustomMins = parsedH * 60 + parsedM;
  const decimalCustomHours = totalCustomMins / 60;
  const durationToken = totalCustomMins > 0 ? formatDurationToken(parsedH, parsedM) : '';

  const customEntryType = (() => {
    if (!durationToken) return '';
    if (customKind === 'ot2') return `${durationToken}h*2`;
    if (customKind === 'night') return `${durationToken}h*1.5`;
    if (customKind === 'comp') return `comp*${durationToken}h`;
    return `deduct*${durationToken}h`;
  })();

  const customMultiplier =
    customKind === 'ot2' ? 2 : customKind === 'night' ? 1.5 : 1;
  const customWeightedHours = decimalCustomHours * customMultiplier;
  const customMoneyPreview = hourlyRate > 0 ? customWeightedHours * hourlyRate : 0;

  const handleHoursInput = (raw: string) => {
    // Allow direct typing or pasting like "7:51" or "6.20"
    if (raw.includes(':') || raw.includes('.')) {
      const sep = raw.includes(':') ? ':' : '.';
      const [hPart, mPart] = raw.split(sep);
      const cleanH = hPart.replace(/\D/g, '').slice(0, 2);
      const cleanM = (mPart || '').replace(/\D/g, '').slice(0, 2);
      setCustomHours(cleanH);
      if (cleanM !== '') {
        const clampedM = Math.min(59, parseInt(cleanM, 10) || 0);
        setCustomMinutes(String(clampedM));
      }
      return;
    }
    const clean = raw.replace(/\D/g, '').slice(0, 2);
    if (clean === '') {
      setCustomHours('');
      return;
    }
    const n = Math.min(24, parseInt(clean, 10) || 0);
    setCustomHours(String(n));
  };

  const handleMinutesInput = (raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(0, 2);
    if (clean === '') {
      setCustomMinutes('');
      return;
    }
    const n = Math.min(59, parseInt(clean, 10) || 0);
    setCustomMinutes(String(n));
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customEntryType) return;
    onSelectType(customEntryType);
    if (mode === 'immediate') {
      setCustomHours('');
      setCustomMinutes('');
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Shift Selector: Night (Primary) + Morning & Overnight (Extra) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-400">Shift · الشيفت</span>
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#0b111e] border border-slate-800">
          {SHIFT_OPTIONS.map((s) => {
            const active = selectedShift === s.id;
            const activeClass =
              s.id === 'night'
                ? 'bg-violet-500 text-white'
                : s.id === 'morning'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-blue-500 text-white';
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onShiftChange(s.id)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? activeClass : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {shiftIcon(s.id)}
                <span className="font-en">{s.label}</span>
                <span className="text-[10px] opacity-80">({s.tag})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Category Switcher (4 Tabs including Exact Manual HH:MM) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-[#0b111e] border border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('ot2')}
          className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'ot2'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          OT ×2 · ضعف
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('night')}
          className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'night'
              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          OT ×1.5 · إضافي
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('adjust')}
          className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'adjust'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          خصم / تعويض
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('custom')}
          className={`min-h-[38px] rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'custom'
              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>يدوي · HH:MM</span>
        </button>
      </div>

      {/* Preset OT x2 */}
      {activeTab === 'ot2' && (
        <div className={`grid ${compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-5'} gap-2`}>
          {OT_HOURS_LIST.map((h) => {
            const type = `${h}h*2`;
            const active = isSelected(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => onSelectType(type)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold font-num transition-colors cursor-pointer flex items-center justify-center ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-[#0b111e] text-slate-100 border-slate-800 hover:border-emerald-500/60 hover:bg-emerald-500/10'
                }`}
              >
                {h}h ×2
              </button>
            );
          })}
        </div>
      )}

      {/* Preset Night x1.5 */}
      {activeTab === 'night' && (
        <div className={`grid ${compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-5'} gap-2`}>
          {OT_HOURS_LIST.map((h) => {
            const type = `${h}h*1.5`;
            const active = isSelected(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => onSelectType(type)}
                className={`min-h-[44px] rounded-xl border text-xs font-bold font-num transition-colors cursor-pointer flex items-center justify-center ${
                  active
                    ? 'bg-violet-500 text-white border-violet-400'
                    : 'bg-[#0b111e] text-slate-100 border-slate-800 hover:border-violet-500/60 hover:bg-violet-500/10'
                }`}
              >
                {h}h ×1.5
              </button>
            );
          })}
        </div>
      )}

      {/* Adjust: Special Days + Comp + Deduct */}
      {activeTab === 'adjust' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[
              { type: 'holiday*2', label: 'Double Paid', sub: 'عيد ×2' },
              { type: 'friday*2', label: 'Friday ×2', sub: 'جمعة' },
              { type: 'double*1', label: 'Double', sub: '+1 يوم' },
            ].map((item) => (
              <button
                key={item.type}
                type="button"
                onClick={() => onSelectType(item.type)}
                className={`min-h-[46px] rounded-xl border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                  isSelected(item.type)
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-[#0b111e] text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/10'
                }`}
              >
                <div className="text-xs font-bold font-en leading-tight">{item.label}</div>
                <div className="text-[11px] opacity-80">{item.sub}</div>
              </button>
            ))}
          </div>

          <div>
            <div className="text-[11px] font-semibold text-sky-400 mb-1.5">Comp · تعويض</div>
            <div className="grid grid-cols-3 gap-1.5 mb-1.5">
              {[
                { type: 'comp*1d', label: '+1 يوم' },
                { type: 'comp*2d', label: '+2 يوم' },
                { type: 'comp*3d', label: '+3 أيام' },
              ].map((c) => (
                <button
                  key={c.type}
                  type="button"
                  onClick={() => onSelectType(c.type)}
                  className={`min-h-[40px] rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    isSelected(c.type)
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-[#0b111e] text-sky-300 border-sky-500/30 hover:bg-sky-500/10'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {ADJUST_HOURS_LIST.map((h) => {
                const type = `comp*${h}h`;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onSelectType(type)}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold font-num transition-colors cursor-pointer ${
                      isSelected(type)
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-[#0b111e] text-sky-300 border-slate-800 hover:border-sky-500/50'
                    }`}
                  >
                    +{h}h
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-rose-400 mb-1.5">Deduct · خصم</div>
            <div className="grid grid-cols-3 gap-1.5 mb-1.5">
              {[
                { type: 'deduct*1d', label: 'غياب 1d' },
                { type: 'deduct*2d', label: 'غياب 2d' },
                { type: 'deduct*3d', label: 'غياب 3d' },
              ].map((d) => (
                <button
                  key={d.type}
                  type="button"
                  onClick={() => onSelectType(d.type)}
                  className={`min-h-[40px] rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                    isSelected(d.type)
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-[#0b111e] text-rose-300 border-rose-500/30 hover:bg-rose-500/10'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {ADJUST_HOURS_LIST.map((h) => {
                const type = `deduct*${h}h`;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onSelectType(type)}
                    className={`min-h-[38px] rounded-lg border text-xs font-bold font-num transition-colors cursor-pointer ${
                      isSelected(type)
                        ? 'bg-rose-500 text-white border-rose-400'
                        : 'bg-[#0b111e] text-rose-300 border-slate-800 hover:border-rose-500/50'
                    }`}
                  >
                    -{h}h
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Custom Exact Hours & Minutes Input */}
      {activeTab === 'custom' && (
        <form
          onSubmit={handleCustomSubmit}
          className="rounded-xl bg-[#0b111e] border border-slate-800 p-3.5 space-y-3"
        >
          {/* Rate / Kind Selector */}
          <div>
            <div className="text-[11px] font-semibold text-slate-400 mb-1.5">
              نوع الاحتساب · Calculation Type
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  {
                    id: 'ot2',
                    label: 'OT ×2',
                    sub: 'إضافي ضعف',
                    activeCls: 'bg-emerald-500 text-slate-950 border-emerald-400',
                    idleCls: 'text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/10',
                  },
                  {
                    id: 'night',
                    label: 'OT ×1.5',
                    sub: 'إضافي ×1.5',
                    activeCls: 'bg-violet-500 text-white border-violet-400',
                    idleCls: 'text-violet-300 border-violet-500/30 hover:bg-violet-500/10',
                  },
                  {
                    id: 'comp',
                    label: 'Comp',
                    sub: 'تعويض ساعات',
                    activeCls: 'bg-sky-500 text-slate-950 border-sky-400',
                    idleCls: 'text-sky-300 border-sky-500/30 hover:bg-sky-500/10',
                  },
                  {
                    id: 'deduct',
                    label: 'Deduct',
                    sub: 'خصم ساعات',
                    activeCls: 'bg-rose-500 text-white border-rose-400',
                    idleCls: 'text-rose-300 border-rose-500/30 hover:bg-rose-500/10',
                  },
                ] as const
              ).map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setCustomKind(k.id)}
                  className={`min-h-[44px] rounded-xl border px-2 py-1.5 text-center transition-colors cursor-pointer ${
                    customKind === k.id ? k.activeCls : `bg-[#121a2b] ${k.idleCls}`
                  }`}
                >
                  <div className="font-en text-xs font-extrabold leading-tight">{k.label}</div>
                  <div className="text-[10px] opacity-85">{k.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Exact Hours & Minutes Inputs */}
          <div>
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5">
              <span className="font-semibold">المدة الفعلية (ساعات : دقائق)</span>
              <span className="font-num opacity-75">مثال: 7 ساعات و 51 دقيقة</span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2" dir="ltr">
              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={customHours}
                  onChange={(e) => handleHoursInput(e.target.value)}
                  placeholder="0"
                  aria-label="ساعات"
                  className="w-full min-h-[48px] rounded-xl bg-[#121a2b] border border-slate-700 focus:border-teal-400 focus:outline-none text-center font-num text-xl font-extrabold text-white placeholder:text-slate-600 pr-10 pl-3"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                  ساعة
                </span>
              </div>

              <span className="font-num text-2xl font-extrabold text-slate-500 select-none">
                :
              </span>

              <div className="relative">
                <input
                  type="text"
                  inputMode="numeric"
                  value={customMinutes}
                  onChange={(e) => handleMinutesInput(e.target.value)}
                  placeholder="00"
                  aria-label="دقائق"
                  className="w-full min-h-[48px] rounded-xl bg-[#121a2b] border border-slate-700 focus:border-teal-400 focus:outline-none text-center font-num text-xl font-extrabold text-white placeholder:text-slate-600 pr-10 pl-3"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                  دقيقة
                </span>
              </div>
            </div>

            {/* Quick Minute Shortcuts */}
            <div className="grid grid-cols-5 gap-1.5 mt-2" dir="ltr">
              {[0, 15, 20, 30, 45].map((mVal) => {
                const isMinActive =
                  customMinutes !== '' && parsedM === mVal;
                return (
                  <button
                    key={mVal}
                    type="button"
                    onClick={() => setCustomMinutes(String(mVal))}
                    className={`min-h-[32px] rounded-lg border text-[11px] font-num font-bold transition-colors cursor-pointer ${
                      isMinActive
                        ? 'bg-teal-500/20 text-teal-300 border-teal-400/60'
                        : 'bg-[#121a2b] text-slate-400 border-slate-800 hover:text-white hover:border-slate-600'
                    }`}
                  >
                    :{String(mVal).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Exact Preview */}
          {totalCustomMins > 0 && (
            <div className="rounded-lg bg-[#121a2b] border border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-num font-semibold text-slate-300" dir="ltr">
                {formatHoursToHM(decimalCustomHours)}
                {customKind === 'ot2' && ` × 2 = ${formatHoursToHM(customWeightedHours)}`}
                {customKind === 'night' && ` × 1.5 = ${formatHoursToHM(customWeightedHours)}`}
                {customKind === 'comp' && ' · تعويض'}
                {customKind === 'deduct' && ' · خصم'}
              </span>
              {hourlyRate > 0 && (
                <span
                  className={`font-num font-extrabold ${
                    customKind === 'deduct' ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {customKind === 'deduct' ? '-' : '+'}
                  {formatMoneyExact(customMoneyPreview)} EGP
                </span>
              )}
            </div>
          )}

          {/* Confirm Button */}
          <button
            type="submit"
            disabled={totalCustomMins === 0}
            className={`w-full min-h-[44px] rounded-xl font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              customEntryType && isSelected(customEntryType)
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-teal-400 hover:bg-teal-300 text-slate-950'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>
              {totalCustomMins === 0
                ? 'أدخل الساعات أو الدقائق أولاً'
                : mode === 'immediate'
                ? `إضافة لليوم (${getEntryDisplayText(customEntryType)})`
                : isSelected(customEntryType)
                ? `نشط الآن: ${getEntryDisplayText(customEntryType)} · اضغط أي يوم`
                : `تحديد للتطبيق على الأيام (${getEntryDisplayText(customEntryType)})`}
            </span>
          </button>
        </form>
      )}

      {/* Always-accessible Day Off, Annual, Note, Clear Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800/80">
        <button
          type="button"
          onClick={() => onSelectType('dayoff')}
          className={`min-h-[42px] rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            isSelected('dayoff')
              ? 'bg-amber-400 text-slate-950 border-amber-300'
              : 'bg-[#0b111e] text-amber-300 border-amber-500/35 hover:bg-amber-500/10'
          }`}
        >
          Day Off · راحة
        </button>
        <button
          type="button"
          onClick={() => onSelectType('annual')}
          className={`min-h-[42px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isSelected('annual')
              ? 'bg-cyan-400 text-slate-950 border-cyan-300'
              : 'bg-[#0b111e] text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/10'
          }`}
        >
          <CalendarCheck2 className="w-3.5 h-3.5 shrink-0" />
          <span>Annual · سنوي</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectType('comment')}
          className={`min-h-[42px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isSelected('comment')
              ? 'bg-slate-200 text-slate-950 border-white'
              : 'bg-[#0b111e] text-slate-300 border-slate-700 hover:bg-slate-800'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Note</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectType('clear')}
          className={`min-h-[42px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isSelected('clear')
              ? 'bg-rose-600 text-white border-rose-500'
              : 'bg-[#0b111e] text-rose-400 border-rose-500/35 hover:bg-rose-500/10'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" />
          <span>مسح يوم</span>
        </button>
      </div>
    </div>
  );
};

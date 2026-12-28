import React, { useState } from 'react';
import { CalendarCheck2, MessageSquare, Moon, Sun, Sunset, Trash2 } from 'lucide-react';
import { ADJUST_HOURS_LIST, OT_HOURS_LIST, SHIFT_OPTIONS } from '../lib/payroll';
import { ShiftType } from '../types/payroll';

interface ActionPaletteProps {
  selectedShift: ShiftType;
  onShiftChange: (shift: ShiftType) => void;
  selectedType: string | null;
  onSelectType: (type: string) => void;
  mode?: 'select' | 'immediate';
  compact?: boolean;
}

type CategoryTab = 'ot2' | 'night' | 'adjust';

export const ActionPalette: React.FC<ActionPaletteProps> = ({
  selectedShift,
  onShiftChange,
  selectedType,
  onSelectType,
  mode = 'select',
  compact = false,
}) => {
  const [activeTab, setActiveTab] = useState<CategoryTab>('ot2');

  const isSelected = (type: string) => mode === 'select' && selectedType === type;

  const shiftIcon = (id: ShiftType) => {
    if (id === 'morning') return <Sun className="w-3.5 h-3.5 shrink-0" />;
    if (id === 'overnight') return <Moon className="w-3.5 h-3.5 shrink-0" />;
    return <Sunset className="w-3.5 h-3.5 shrink-0" />;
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

      {/* Category Switcher */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0b111e] border border-slate-800">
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
          Night ×1.5 · ليلي
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('adjust')}
          className={`min-h-[38px] rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
            activeTab === 'adjust'
              ? 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
              : 'text-slate-400 hover:text-slate-200 border border-transparent'
          }`}
        >
          خصم / تعويض
        </button>
      </div>

      {/* Buttons Grid */}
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

      {activeTab === 'adjust' && (
        <div className="space-y-3">
          {/* Special Days */}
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

          {/* Comp */}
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

          {/* Deduct */}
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

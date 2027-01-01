import React, { useState } from 'react';
import { MessageSquarePlus, Trash2, X } from 'lucide-react';
import {
  AR_DAYS,
  getEntryDisplayText,
  getEntryTone,
  getShiftLabel,
  parseEntry,
} from '../lib/payroll';
import { ShiftType } from '../types/payroll';
import { ActionPalette } from './ActionPalette';

interface DayBottomSheetProps {
  dateKey: string | null;
  entries: string[];
  selectedShift: ShiftType;
  hourlyRate?: number;
  onShiftChange: (shift: ShiftType) => void;
  onClose: () => void;
  onAddEntry: (dateKey: string, type: string) => void;
  onAddNote: (dateKey: string, note: string) => void;
  onDeleteEntry: (dateKey: string, index: number) => void;
  onClearDay: (dateKey: string) => void;
}

export const DayBottomSheet: React.FC<DayBottomSheetProps> = ({
  dateKey,
  entries,
  selectedShift,
  hourlyRate = 0,
  onShiftChange,
  onClose,
  onAddEntry,
  onAddNote,
  onDeleteEntry,
  onClearDay,
}) => {
  const [noteText, setNoteText] = useState('');
  const [showNoteInput, setShowNoteInput] = useState(false);

  if (!dateKey) return null;

  const [y, m, d] = dateKey.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const dayName = AR_DAYS[dateObj.getDay()];

  const handleAction = (type: string) => {
    if (type === 'clear') {
      onClearDay(dateKey);
      return;
    }
    if (type === 'comment') {
      setShowNoteInput(true);
      return;
    }
    onAddEntry(dateKey, type);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    onAddNote(dateKey, noteText.trim());
    setNoteText('');
    setShowNoteInput(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#121a2b] border-t sm:border border-slate-700/90 p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">{dayName}</h3>
              <span className="font-num text-sm text-teal-400 font-semibold">{dateKey}</span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {entries.length > 0 ? `${entries.length} بنود مسجلة` : 'لا توجد بنود بعد'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => onClearDay(dateKey)}
                className="min-h-[38px] px-2.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>مسح</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Current Entries */}
        {entries.length > 0 && (
          <div className="mb-4 space-y-1.5">
            {entries.map((entryString, idx) => {
              const { type, shift } = parseEntry(entryString);
              return (
                <div
                  key={`${dateKey}-sheet-${idx}`}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 ${getEntryTone(
                    type,
                    shift
                  )}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate">{getEntryDisplayText(type)}</span>
                    <span className="text-[11px] opacity-70 shrink-0">· {getShiftLabel(shift)}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(dateKey, idx)}
                    className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center hover:bg-black/30 cursor-pointer shrink-0"
                    aria-label="حذف"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Inline Note Input */}
        {showNoteInput && (
          <form onSubmit={handleSaveNote} className="mb-4 flex gap-2">
            <input
              type="text"
              autoFocus
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="اكتب ملاحظة لليوم..."
              className="flex-1 min-h-[42px] rounded-xl bg-[#0b111e] border border-slate-700 px-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-teal-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>حفظ</span>
            </button>
          </form>
        )}

        {/* Quick Add Palette */}
        <ActionPalette
          selectedShift={selectedShift}
          onShiftChange={onShiftChange}
          selectedType={null}
          onSelectType={handleAction}
          hourlyRate={hourlyRate}
          mode="immediate"
          compact
        />
      </div>
    </div>
  );
};

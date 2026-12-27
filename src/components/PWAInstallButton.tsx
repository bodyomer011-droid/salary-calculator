import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  showFallback?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  showFallback = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const canShow = isInstallable || isIOS || showFallback;
  if (!canShow) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'full'
            ? `w-full min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-teal-300 font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`
            : `min-h-[40px] flex items-center gap-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 border border-teal-400/35 text-teal-300 font-semibold text-xs px-3 py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`
        }
      >
        {isIOS ? <Smartphone className="w-4 h-4 shrink-0" /> : <Download className="w-4 h-4 shrink-0" />}
        <span>{variant === 'full' ? 'تثبيت التطبيق · Install App' : 'تثبيت App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-[#121a2b] border border-slate-700/80 p-5 text-right shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-slate-100">
                {isIOS ? 'تثبيت على iPhone' : 'Install App · تثبيت التطبيق'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-num text-teal-400 font-bold">1.</span>
                  <span>
                    اضغط على <strong className="text-white inline-flex items-center gap-1">Share <Share className="w-3.5 h-3.5 inline" /></strong> في شريط Safari بالأسفل.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-num text-teal-400 font-bold">2.</span>
                  <span>
                    اختر <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-num text-teal-400 font-bold">3.</span>
                  <span>
                    اضغط <strong className="text-white">Add</strong> ليظهر كأيقونة تطبيق.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-num text-teal-400 font-bold">1.</span>
                  <span>افتح الرابط مباشرة في متصفح Chrome أو Edge على الهاتف.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-num text-teal-400 font-bold">2.</span>
                  <span>
                    من قائمة المتصفح <strong className="text-white">(⋮)</strong> اختر <strong className="text-white">Install App</strong> أو <strong className="text-white">Add to Home screen</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-teal-500 text-slate-950 font-bold text-sm hover:bg-teal-400 transition-colors cursor-pointer"
            >
              تم
            </button>
          </div>
        </div>
      )}
    </>
  );
};

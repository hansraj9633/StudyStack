import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-600/30 dark:border-[#50E79A]/30 bg-emerald-50 dark:bg-[#172231] text-emerald-700 dark:text-[#50E79A] hover:bg-emerald-100 dark:hover:bg-[#1f2e42] transition-colors whitespace-nowrap shrink-0 ${
          variant === 'compact' ? 'px-3 py-1.5 text-xs font-medium' : 'w-full px-4 py-2.5 text-sm font-medium'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-[#253241] bg-slate-100 dark:bg-[#172231] text-slate-700 dark:text-[#F0F5F7] hover:bg-slate-200 dark:hover:bg-[#1f2e42] transition-colors whitespace-nowrap shrink-0 ${
            variant === 'compact' ? 'px-3 py-1.5 text-xs font-medium' : 'w-full px-4 py-2.5 text-sm font-medium'
          }`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111B28] border border-slate-200 dark:border-[#253241] p-6 space-y-4">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-[#F0F5F7]">
                Install StudyStack
              </h3>
              <p className="text-sm text-slate-600 dark:text-[#91A0B2] leading-relaxed">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#50E79A] py-2.5 text-sm font-semibold text-[#070D15] hover:bg-[#35D9B9] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

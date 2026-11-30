import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, LogOut } from 'lucide-react';

export default function SignOutModal({ open, onCancel, onConfirm }) {
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!open) {
      setSigningOut(false);
      return undefined;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !signingOut) {
        onCancel();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, signingOut, onCancel]);

  if (!open) return null;

  const handleConfirm = async () => {
    setSigningOut(true);
    try {
      await onConfirm();
    } finally {
      setSigningOut(false);
    }
  };

  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!signingOut) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signout-modal-heading"
        className="animate-modal-pop w-full max-w-md rounded-2xl border-2 border-[#111111] bg-white p-6 shadow-2xl transition-colors duration-300 sm:p-7 dark:border-slate-700 dark:bg-[#14171D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111] dark:border-[#E63214]/30 dark:bg-[#E63214]/15 dark:text-slate-100">
          <span className="h-2 w-2 rounded-full bg-[#E63214]" />
          SESSION CONTROL
        </div>

        <h2
          id="signout-modal-heading"
          className="mt-3 font-display text-3xl text-[#111111] dark:text-white"
        >
          SIGN OUT OF PORTAL?
        </h2>

        <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">
          You will need to sign back in with your{' '}
          <code className="rounded border border-slate-200 bg-[#FAFAFA] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#111111] dark:border-slate-700 dark:bg-[#0F1217] dark:text-slate-100">
            gr.skcet.&lt;name&gt;@gmail.com
          </code>{' '}
          account to access team onboarding, dues, or admin tools.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={signingOut}
            onClick={onCancel}
            className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-all duration-300 ease-out hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 rounded-full bg-[#E63214] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-300 ease-out hover:bg-[#c9280e] active:scale-95 disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Yes, Sign Out
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

import React, { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

const LOGO_CANDIDATES = ['/gepard-logo.jpg', '/gepard-logo.png'];

function GoogleMark() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const { authError, signInWithGoogle } = useAuth();
  const [logoIndex, setLogoIndex] = useState(0);
  const [redirecting, setRedirecting] = useState(false);

  const showImageLogo = logoIndex < LOGO_CANDIDATES.length;

  const handleGoogleSignIn = async () => {
    setRedirecting(true);
    await signInWithGoogle();
    setRedirecting(false);
  };

  return (
    <div className="flex h-dvh flex-col justify-between overflow-hidden bg-white text-[#111111] transition-colors duration-300 dark:bg-[#0B0D10] dark:text-slate-100">
      {/* Top Bar */}
      <header className="shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-300 dark:border-slate-800 dark:bg-[#0B0D10]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6">
          <div className="flex items-center gap-2.5">
            {showImageLogo ? (
              <div className="transition-all duration-300 dark:rounded-xl dark:bg-white dark:px-2.5 dark:py-1 dark:shadow-xs">
                <img
                  src={LOGO_CANDIDATES[logoIndex]}
                  alt="Gepard Racing"
                  onError={() => setLogoIndex((idx) => idx + 1)}
                  className="h-11 w-auto object-contain mix-blend-multiply sm:h-12 dark:h-9 dark:sm:h-10"
                />
              </div>
            ) : (
              <span className="flex items-baseline gap-1 font-display text-2xl uppercase tracking-normal sm:text-3xl">
                <span>
                  <span className="text-[#111111] dark:text-white">G</span>
                  <span className="text-[#E63214]">EPARD</span>{' '}
                  <span className="text-[#111111] dark:text-white">R</span>
                  <span className="text-[#E63214]">ACING</span>
                </span>
                <span
                  className="inline-block h-2 w-2 rounded-full bg-[#E63214]"
                  aria-hidden="true"
                />
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <span className="hidden rounded-full border border-slate-200 bg-[#FAFAFA] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-slate-600 sm:inline-flex dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-300">
              Authorized Crew Only
            </span>
          </div>
        </div>
      </header>

      {/* Centered Login Hero */}
      <main className="bg-grid-light relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 sm:px-6">
        <div className="animate-fade-up mx-auto w-full max-w-2xl text-center">
          <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-[#111111] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-slate-100">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E63214]" />
            Season 2026 Team Portal
          </div>

          <h1 className="font-display text-6xl leading-[0.95]! text-[#111111] sm:text-7xl md:text-8xl dark:text-white">
            TEAM{' '}
            <span className="relative inline-block px-3 py-0.5">
              <span
                className="absolute inset-0 -z-0 rotate-[2deg] rounded-sm bg-[#E63214]"
                aria-hidden="true"
              />
              <span className="relative z-10 text-white">ACCESS.</span>
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-lg text-sm font-medium text-slate-600 sm:text-base dark:text-slate-400">
            Sign in with your official{' '}
            <code className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-xs font-bold text-[#111111] sm:text-sm dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-100">
              gr.skcet.&lt;name&gt;@gmail.com
            </code>{' '}
            account to continue.
          </p>

          {authError && (
            <div
              role="alert"
              className="animate-fade-up mx-auto mt-6 flex max-w-lg items-start gap-3 rounded-xl border-2 border-rose-600 bg-rose-50 px-4 py-3.5 text-left text-xs font-bold text-rose-900 shadow-sm sm:text-sm dark:border-rose-500/70 dark:bg-rose-950/60 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{authError}</span>
            </div>
          )}

          <div className="mt-8 flex justify-center sm:mt-10">
            <button
              type="button"
              disabled={redirecting}
              onClick={handleGoogleSignIn}
              className="card-editorial inline-flex items-center justify-center gap-3.5 rounded-xl border-2 border-[#111111] bg-[#111111] px-8 py-4 text-base font-bold text-white shadow-lg transition-all duration-300 ease-out hover:-translate-y-0.5 hover:bg-[#1F1F1F] hover:shadow-xl active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-200 dark:bg-white dark:text-[#111111] dark:hover:bg-slate-100"
            >
              {redirecting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-[#E63214]" />
                  <span>Redirecting to Google...</span>
                </>
              ) : (
                <>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
                    <GoogleMark />
                  </span>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </div>
        </div>
      </main>

      {/* Compact Black Footer */}
      <footer className="shrink-0 border-t border-slate-800 bg-[#111111] px-4 py-3 text-xs text-slate-300 sm:h-14 sm:px-6 sm:py-0 dark:border-slate-800/90 dark:bg-[#090B0E]">
        <div className="mx-auto flex h-full max-w-7xl flex-col items-center justify-between gap-1.5 sm:flex-row sm:gap-4">
          <div className="flex items-center gap-1 leading-none">
            <span className="font-display text-xl leading-none! sm:text-2xl">
              <span className="text-white">G</span>
              <span className="text-[#E63214]">EPARD</span>{' '}
              <span className="text-white">R</span>
              <span className="text-[#E63214]">ACING</span>
            </span>
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#E63214]" />
          </div>
          <p className="text-center font-medium leading-none text-slate-400 sm:text-right">
            Collegiate Go-Kart Team · Roster &amp; Paddock Safety Portal
          </p>
        </div>
      </footer>
    </div>
  );
}

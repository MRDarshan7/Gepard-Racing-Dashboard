import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export default function Navbar({ rightSlot = null }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Left: Anton Logo with yellow period + optional ADMIN pill */}
        <div className="flex items-center gap-3">
          <Link to="/" className="group flex items-baseline gap-1">
            <span className="font-display text-2xl uppercase tracking-normal text-[#171e19] transition-transform duration-300 group-hover:translate-x-0.5 sm:text-3xl">
              GEPARD RACING
            </span>
            <span
              className="inline-block h-2.5 w-2.5 rounded-full bg-[#ffe17c] ring-2 ring-[#171e19]"
              aria-hidden="true"
            />
          </Link>

          {isAdmin && (
            <span className="rounded-full border border-[#171e19]/15 bg-[#ffe17c] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#171e19]">
              ADMIN
            </span>
          )}
        </div>

        {/* Right Side: Clean Single-Row Actions */}
        <div className="flex items-center gap-2 sm:gap-4">
          {!isAdmin ? (
            <>
              <Link
                to="/dues"
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition duration-300 sm:px-5 sm:text-sm ${
                  location.pathname === '/dues'
                    ? 'bg-[#171e19] text-[#ffe17c]'
                    : 'border border-[#171e19]/25 bg-white text-[#171e19] hover:border-[#171e19]'
                }`}
              >
                Pay Dues
              </Link>
              <Link
                to="/?onboard=true"
                className="rounded-full bg-[#ffe17c] px-4 py-1.5 text-xs font-bold text-[#171e19] ring-1 ring-[#171e19] transition duration-300 hover:bg-[#ffd64f] sm:px-5 sm:text-sm"
              >
                Onboard
              </Link>
              <Link
                to="/admin"
                className="rounded-full bg-[#171e19] px-4 py-1.5 text-xs font-bold text-white transition duration-300 hover:bg-[#272727] sm:px-5 sm:text-sm"
              >
                Admin Login
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/"
                className="hidden text-xs font-semibold text-slate-600 transition hover:text-[#171e19] sm:inline-block sm:text-sm"
              >
                Student Onboarding
              </Link>
              <Link
                to="/dues"
                className="hidden text-xs font-semibold text-slate-600 transition hover:text-[#171e19] sm:inline-block sm:text-sm"
              >
                Pay Dues
              </Link>
              {rightSlot}
            </>
          )}
        </div>
      </div>

      {!isSupabaseConfigured && (
        <div className="border-t border-[#171e19]/15 bg-[#ffe17c] px-4 py-2 text-xs font-medium text-[#171e19]">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Supabase environment variables are missing. Add{' '}
              <code className="rounded bg-[#171e19] px-1.5 py-0.5 font-mono text-[11px] text-[#ffe17c]">
                VITE_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="rounded bg-[#171e19] px-1.5 py-0.5 font-mono text-[11px] text-[#ffe17c]">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              to your <code className="font-mono font-bold">.env</code> file.
            </span>
          </div>
        </div>
      )}
    </header>
  );
}

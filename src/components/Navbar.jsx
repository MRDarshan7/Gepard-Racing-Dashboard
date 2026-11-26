import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';

export default function Navbar({ rightSlot = null }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[#171e19]/10 bg-white/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6">
        {/* Left: Anton Logo with yellow period */}
        <Link to="/" className="group flex items-baseline gap-1">
          <span className="font-display text-3xl uppercase tracking-normal text-[#171e19] transition-transform duration-300 group-hover:translate-x-0.5">
            GEPARD RACING
          </span>
          <span
            className="inline-block h-2.5 w-2.5 rounded-full bg-[#ffe17c] ring-2 ring-[#171e19]"
            aria-hidden="true"
          />
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden items-center gap-8 md:flex">
          {!isAdmin ? (
            <>
              <a
                href="#hero"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Overview
              </a>
              <a
                href="#features"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Features
              </a>
              <a
                href="#process"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Process
              </a>
              <a
                href="#register"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Onboarding Form
              </a>
            </>
          ) : (
            <>
              <Link
                to="/admin"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Roster Dashboard
              </Link>
              <Link
                to="/admin/emergency-print"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Emergency Sheet
              </Link>
              <Link
                to="/"
                className="text-sm font-medium text-[#171e19]/75 transition hover:text-[#171e19]"
              >
                Public Onboarding
              </Link>
            </>
          )}
        </nav>

        {/* Right Side: Text Link + Pill CTA */}
        <div className="flex items-center gap-4 sm:gap-5">
          {!isAdmin ? (
            <>
              <Link
                to="/admin"
                className="text-sm font-medium text-[#171e19]/80 transition hover:text-[#171e19]"
              >
                Login
              </Link>
              <a
                href="#register"
                className="rounded-full bg-[#171e19] px-5 py-2.5 text-sm font-bold text-white transition duration-300 hover:bg-[#272727] hover:shadow-lg sm:px-6"
              >
                Join Roster
              </a>
            </>
          ) : (
            <>
              <Link
                to="/"
                className="hidden text-sm font-medium text-[#171e19]/80 transition hover:text-[#171e19] sm:inline-block"
              >
                Student Form
              </Link>
              {rightSlot || (
                <Link
                  to="/admin"
                  className="rounded-full bg-[#171e19] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#272727] sm:px-6"
                >
                  Admin Portal
                </Link>
              )}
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

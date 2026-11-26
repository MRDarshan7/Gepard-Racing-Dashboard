import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';

const LOGO_CANDIDATES = ['/gepard-logo.jpg', '/gepard-logo.png'];

export default function Navbar({ rightSlot = null }) {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');
  const [logoIndex, setLogoIndex] = useState(0);

  const showImageLogo = logoIndex < LOGO_CANDIDATES.length;

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6">
        {/* Left: Cropped Logo (with fallback dual-tone wordmark) + ADMIN pill */}
        <div className="flex items-center gap-3">
          <Link to="/" className="group flex items-center gap-2.5">
            {showImageLogo ? (
              <img
                src={LOGO_CANDIDATES[logoIndex]}
                alt="Gepard Racing"
                onError={() => setLogoIndex((idx) => idx + 1)}
                className="h-12 w-auto object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.02] sm:h-14"
              />
            ) : (
              <span className="flex items-baseline gap-1 font-display text-2xl uppercase tracking-normal transition-transform duration-300 group-hover:translate-x-0.5 sm:text-3xl">
                <span>
                  <span className="text-[#111111]">G</span>
                  <span className="text-[#E63214]">EPARD</span>{' '}
                  <span className="text-[#111111]">R</span>
                  <span className="text-[#E63214]">ACING</span>
                </span>
                <span
                  className="inline-block h-2 w-2 rounded-full bg-[#E63214]"
                  aria-hidden="true"
                />
              </span>
            )}
          </Link>

          {isAdmin && (
            <span className="rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#E63214]">
              ADMIN
            </span>
          )}
        </div>

        {/* Right Side: Clean Single-Row Actions */}
        <div className="flex items-center gap-2 sm:gap-3.5">
          {!isAdmin ? (
            <>
              <Link
                to="/dues"
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition duration-300 sm:px-5 sm:text-sm ${
                  location.pathname === '/dues'
                    ? 'bg-[#111111] text-white'
                    : 'border border-slate-300 bg-white text-[#111111] hover:border-[#111111]'
                }`}
              >
                Pay Dues
              </Link>
              <Link
                to="/?onboard=true"
                className="rounded-full bg-[#E63214] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition duration-300 hover:bg-[#C8270D] active:bg-[#A81F09] sm:px-5 sm:text-sm"
              >
                Onboard
              </Link>
              <Link
                to="/admin"
                className="rounded-full bg-[#111111] px-4 py-1.5 text-xs font-bold text-white transition duration-300 hover:bg-[#262626] sm:px-5 sm:text-sm"
              >
                Admin Login
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/"
                className="hidden text-xs font-semibold text-slate-600 transition hover:text-[#111111] sm:inline-block sm:text-sm"
              >
                Student Onboarding
              </Link>
              <Link
                to="/dues"
                className="hidden text-xs font-semibold text-slate-600 transition hover:text-[#111111] sm:inline-block sm:text-sm"
              >
                Pay Dues
              </Link>
              {rightSlot}
            </>
          )}
        </div>
      </div>

      {!isSupabaseConfigured && (
        <div className="border-t border-[#FBD5CE] bg-[#FEF3F1] px-4 py-2 text-xs font-medium text-[#111111]">
          <div className="mx-auto flex max-w-7xl items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#E63214]" />
            <span>
              Supabase environment variables are missing. Add{' '}
              <code className="rounded bg-[#111111] px-1.5 py-0.5 font-mono text-[11px] text-white">
                VITE_SUPABASE_URL
              </code>{' '}
              and{' '}
              <code className="rounded bg-[#111111] px-1.5 py-0.5 font-mono text-[11px] text-white">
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

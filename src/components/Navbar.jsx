import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

const LOGO_CANDIDATES = ['/gepard-logo.jpg', '/gepard-logo.png'];

export default function Navbar() {
  const location = useLocation();
  const { isAdmin, signOut } = useAuth();
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isDues = location.pathname === '/dues';
  const [logoIndex, setLogoIndex] = useState(0);

  const showImageLogo = logoIndex < LOGO_CANDIDATES.length;
  const pillBase =
    'inline-flex items-center justify-center whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all duration-300 ease-out active:scale-95 sm:px-5 sm:py-2 sm:text-sm';

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6">
        {/* Left: Cropped Logo (with fallback dual-tone wordmark) + ADMIN pill */}
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="group flex items-center gap-2.5 transition-transform duration-300 ease-out hover:scale-[1.02]"
          >
            {showImageLogo ? (
              <img
                src={LOGO_CANDIDATES[logoIndex]}
                alt="Gepard Racing"
                onError={() => setLogoIndex((idx) => idx + 1)}
                className="h-12 w-auto object-contain mix-blend-multiply sm:h-14"
              />
            ) : (
              <span className="flex items-baseline gap-1 font-display text-2xl uppercase tracking-normal sm:text-3xl">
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

          {isAdminRoute && (
            <span className="rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#E63214]">
              ADMIN
            </span>
          )}
        </div>

        {/* Right Side: Consistent Navigation Pills Across All Routes */}
        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            to="/dues"
            className={`${pillBase} ${
              isDues
                ? 'border-[#E63214] bg-[#FEF3F1] text-[#E63214]'
                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            Pay Dues
          </Link>

          <Link
            to="/?onboard=true"
            className={`${pillBase} border-transparent bg-[#E63214] text-white hover:bg-[#C8270D]`}
          >
            Onboard
          </Link>

          {isAdmin && (
            <Link
              to="/admin"
              className={`${pillBase} border-transparent bg-[#111111] text-white hover:bg-neutral-800`}
            >
              Admin
            </Link>
          )}

          <button
            type="button"
            onClick={signOut}
            className={`${pillBase} border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50`}
          >
            Sign Out
          </button>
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

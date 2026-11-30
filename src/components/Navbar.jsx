import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronDown,
  ClipboardList,
  Home,
  IndianRupee,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import SignOutModal from './SignOutModal';
import ThemeToggle from './ThemeToggle';

const LOGO_CANDIDATES = ['/gepard-logo.jpg', '/gepard-logo.png'];

function getUserHandle(email = '') {
  const local = (email.split('@')[0] || '').trim();
  if (!local) return 'Menu';
  const stripped = local.replace(/^gr\.skcet\./i, '');
  return stripped || local;
}

export default function Navbar() {
  const location = useLocation();
  const { user, isAdmin, signOut } = useAuth();
  const [logoIndex, setLogoIndex] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSignOutModal, setShowSignOutModal] = useState(false);
  const dropdownRef = useRef(null);

  const showImageLogo = logoIndex < LOGO_CANDIDATES.length;
  const userHandle = getUserHandle(user?.email);

  const params = new URLSearchParams(location.search);
  const isOnboardActive =
    location.pathname === '/' &&
    (params.get('onboard') === 'true' || location.hash === '#onboard');
  const isHomeActive = location.pathname === '/' && !isOnboardActive;
  const isDuesActive = location.pathname === '/dues';
  const isAdminActive = location.pathname.startsWith('/admin');

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search, location.hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const navItems = [
    {
      label: 'Team Portal / Home',
      to: '/',
      active: isHomeActive,
      Icon: Home,
    },
    {
      label: 'Member Onboarding',
      to: '/?onboard=true',
      active: isOnboardActive,
      Icon: ClipboardList,
    },
    {
      label: 'Pay Dues',
      to: '/dues',
      active: isDuesActive,
      Icon: IndianRupee,
    },
  ];

  if (isAdmin) {
    navItems.push({
      label: 'Admin Dashboard',
      to: '/admin',
      active: isAdminActive,
      Icon: ShieldCheck,
    });
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md transition-colors duration-300 dark:border-slate-800 dark:bg-[#0B0D10]/90 print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-20 sm:px-6">
          {/* Left: Gepard Racing Logo + Admin Pill */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="group flex items-center gap-2.5 transition-transform duration-300 ease-out hover:scale-[1.02]"
            >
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
            </Link>

            {isAdmin && (
              <span className="rounded-full border border-[#FBD5CE] bg-[#FEF3F1] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#E63214] dark:border-[#E63214]/40 dark:bg-[#E63214]/15 dark:text-[#FF6B52]">
                ADMIN
              </span>
            )}
          </div>

          {/* Right Side: Theme Toggle + Consolidated Account Dropdown */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeToggle />

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-xs transition-all duration-300 ease-out active:scale-95 sm:px-4 sm:text-sm ${
                  menuOpen
                    ? 'border-[#111111] bg-[#111111] text-white dark:border-[#E63214] dark:bg-[#1B1F27]'
                    : 'border-slate-200 bg-white text-[#111111] hover:border-[#111111] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-100 dark:hover:border-slate-500 dark:hover:bg-[#1B1F27]'
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-300 ease-out ${
                    menuOpen
                      ? 'bg-[#E63214] text-white'
                      : 'bg-[#FEF3F1] text-[#E63214] dark:bg-[#E63214]/15 dark:text-[#FF6B52]'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                </span>
                <span className="max-w-[110px] truncate sm:max-w-[180px]">
                  {userHandle}
                </span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-300 ease-out ${
                    menuOpen
                      ? 'rotate-180 text-white'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Portal navigation"
                  className="animate-fade-in absolute right-0 z-50 mt-2.5 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-[#14171D]"
                >
                  {/* Account Header */}
                  <div className="border-b border-slate-100 bg-[#FAFAFA] px-4 py-3.5 dark:border-slate-800 dark:bg-[#1B1F27]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                        Signed In
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                          isAdmin
                            ? 'bg-[#111111] text-white dark:bg-[#E63214]'
                            : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-[#14171D] dark:text-slate-300'
                        }`}
                      >
                        {isAdmin ? 'Admin' : 'Team Member'}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono text-xs font-medium text-slate-600 dark:text-slate-300">
                      {user?.email || 'Gepard Member'}
                    </p>
                  </div>

                  {/* Navigation Links */}
                  <div className="space-y-0.5 p-1.5">
                    {navItems.map(({ label, to, active, Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-300 ease-out ${
                          active
                            ? 'bg-[#FEF3F1] text-[#E63214] dark:bg-[#E63214]/15 dark:text-[#FF6B52]'
                            : 'text-slate-700 hover:bg-slate-50 hover:text-[#111111] dark:text-slate-300 dark:hover:bg-[#1B1F27] dark:hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 ${
                              active
                                ? 'text-[#E63214] dark:text-[#FF6B52]'
                                : 'text-slate-400'
                            }`}
                          />
                          {label}
                        </span>
                        {active && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#E63214]" />
                        )}
                      </Link>
                    ))}
                  </div>

                  {/* Divider & Sign Out Action */}
                  <div className="border-t border-slate-100 p-1.5 dark:border-slate-800">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowSignOutModal(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#E63214] transition-all duration-300 ease-out hover:bg-red-50 dark:text-[#FF6B52] dark:hover:bg-rose-950/50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="border-t border-[#FBD5CE] bg-[#FEF3F1] px-4 py-2 text-xs font-medium text-[#111111] dark:border-[#E63214]/30 dark:bg-[#E63214]/15 dark:text-slate-100">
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

      <SignOutModal
        open={showSignOutModal}
        onCancel={() => setShowSignOutModal(false)}
        onConfirm={async () => {
          await signOut();
          setShowSignOutModal(false);
        }}
      />
    </>
  );
}

import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import Navbar from './Navbar';

export default function AdminLogin({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isSupabaseConfigured) {
      setError(
        'Supabase environment variables are missing. Configure .env first.'
      );
      return;
    }

    if (!email.trim() || !password) {
      setError('Please enter both your admin email and password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError) {
        setError(authError.message || 'Invalid login credentials.');
        return;
      }

      if (data?.session && onLoginSuccess) {
        onLoginSuccess(data.session);
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-grid-light text-[#111111]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 pb-16 pt-32 sm:px-6 sm:pt-36">
        <div className="rounded-2xl border-2 border-[#111111] bg-white p-7 shadow-2xl sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#111111] text-white">
              <ShieldCheck className="h-6 w-6 text-[#E63214]" />
            </div>
            <h1 className="mt-3 mb-3 font-display text-4xl text-[#111111]">
              ADMIN COMMAND{' '}
              <span className="relative inline-block px-3 py-0.5">
                <span
                  className="absolute inset-0 -z-0 -rotate-1 -skew-x-6 rounded-sm bg-[#E63214]"
                  aria-hidden="true"
                />
                <span className="relative z-10 text-white">LOGIN.</span>
              </span>
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Authorized Gepard Racing Leads &amp; Faculty Coordinators only.
            </p>
          </div>

          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#111111]"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="captain@gepardracing.edu"
                  autoComplete="email"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] py-2.5 pl-10 pr-3.5 text-sm font-medium text-[#111111] placeholder-slate-400 outline-none transition focus:border-[#E63214] focus:bg-white focus:ring-2 focus:ring-[#FBD5CE]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#111111]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full rounded-lg border border-slate-300 bg-[#FAFAFA] py-2.5 pl-10 pr-10 text-sm font-medium text-[#111111] placeholder-slate-400 outline-none transition focus:border-[#E63214] focus:bg-white focus:ring-2 focus:ring-[#FBD5CE]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#111111]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#E63214] px-4 py-3 font-display text-xl text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#C8270D] hover:shadow-lg active:bg-[#A81F09] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  SIGNING IN...
                </>
              ) : (
                'SIGN IN TO DASHBOARD'
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

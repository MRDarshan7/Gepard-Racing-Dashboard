import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Printer,
  ArrowLeft,
  Loader2,
  AlertCircle,
  HeartPulse,
  PhoneCall,
} from 'lucide-react';
import { supabase, TEAM_MEMBERS_TABLE } from '../lib/supabaseClient';
import { DRIVER_ROLES } from '../constants/teamOptions';
import AdminLogin from '../components/AdminLogin';

export default function EmergencyPrintPage() {
  const [session, setSession] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [scope, setScope] = useState('verified');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data?.session || null);
        setAuthChecking(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession);
        setAuthChecking(false);
      }
    );
    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    setLoading(true);
    setError('');

    supabase
      .from(TEAM_MEMBERS_TABLE)
      .select(
        'id, full_name, roll_number, blood_group, medical_notes, emergency_contact, phone_number, subsystem, team_role, verification_status'
      )
      .order('full_name', { ascending: true })
      .then(({ data, error: fetchErr }) => {
        if (!active) return;
        if (fetchErr) {
          setError(fetchErr.message || 'Failed to load emergency records.');
        } else {
          setMembers(data || []);
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session]);

  const rows = useMemo(() => {
    if (scope === 'verified') {
      return members.filter((m) => m.verification_status === 'verified');
    }
    if (scope === 'drivers') {
      return members.filter((m) => DRIVER_ROLES.includes(m.team_role));
    }
    return members;
  }, [members, scope]);

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-grid-light text-[#171e19]">
        <Loader2 className="h-8 w-8 animate-spin text-[#171e19]" />
      </div>
    );
  }

  if (!session) {
    return <AdminLogin onLoginSuccess={(s) => setSession(s)} />;
  }

  return (
    <div className="min-h-screen bg-grid-light text-[#171e19] print:min-h-0 print:bg-white print:text-black">
      {/* Screen-only toolbar */}
      <div className="border-b border-[#b7c6c2]/15 bg-[#171e19] px-4 py-3.5 text-white print:hidden sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#b7c6c2]/25 bg-[#272727] px-3.5 py-1.5 text-xs font-bold text-white transition hover:border-[#ffe17c]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
            <span className="font-display text-2xl text-white">
              TRACKSIDE EMERGENCY SHEET
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center rounded-lg border border-[#b7c6c2]/20 bg-[#272727] p-1 text-xs">
              <button
                type="button"
                onClick={() => setScope('verified')}
                className={`rounded-md px-2.5 py-1 font-bold transition ${
                  scope === 'verified'
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : 'text-[#b7c6c2] hover:text-white'
                }`}
              >
                Verified Only
              </button>
              <button
                type="button"
                onClick={() => setScope('drivers')}
                className={`rounded-md px-2.5 py-1 font-bold transition ${
                  scope === 'drivers'
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : 'text-[#b7c6c2] hover:text-white'
                }`}
              >
                Drivers Only
              </button>
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-md px-2.5 py-1 font-bold transition ${
                  scope === 'all'
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : 'text-[#b7c6c2] hover:text-white'
                }`}
              >
                All Registered
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ffe17c] px-4 py-2 font-display text-lg text-[#171e19] shadow-md transition hover:bg-[#ffd64f]"
            >
              <Printer className="h-4 w-4" />
              PRINT / SAVE PDF
            </button>
          </div>
        </div>
      </div>

      {/* Printable Pit-Box Sheet */}
      <div className="mx-auto max-w-6xl p-4 sm:p-8 print:max-w-none print:p-0">
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border-2 border-rose-600 bg-rose-50 p-4 text-sm font-bold text-rose-900 print:hidden">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border-2 border-[#171e19] bg-white text-[#171e19] shadow-2xl print:rounded-none print:border print:shadow-none">
          {/* Sheet Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#171e19] bg-[#f8f9fa] px-6 py-4 print:bg-white">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#171e19] text-[#ffe17c] print:border print:border-black">
                <HeartPulse className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display text-2xl text-[#171e19]">
                  GEPARD RACING — TRACKSIDE EMERGENCY ROSTER
                </h1>
                <p className="text-xs font-medium text-[#171e19]/70">
                  Pit-Box Medical &amp; Guardian Contact Sheet · Scope:{' '}
                  <span className="font-bold uppercase text-[#171e19]">
                    {scope === 'verified'
                      ? 'Verified Crew'
                      : scope === 'drivers'
                        ? 'Drivers & Co-Drivers'
                        : 'All Registered'}
                  </span>
                </p>
              </div>
            </div>

            <div className="text-right text-xs text-[#171e19]/70">
              <p className="font-bold text-[#171e19]">
                Total Listed: {rows.length}
              </p>
              <p>Generated: {new Date().toLocaleDateString('en-IN')}</p>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm font-medium text-[#171e19]/70">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading emergency records...
            </div>
          ) : rows.length === 0 ? (
            <div className="py-16 text-center text-sm font-medium text-[#171e19]/60">
              No members match the selected filter ({scope}).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b-2 border-[#171e19] bg-[#171e19] text-[11px] font-bold uppercase tracking-wider text-white print:bg-slate-200 print:text-black">
                    <th className="w-10 border-r border-[#171e19]/20 px-3 py-2.5">
                      #
                    </th>
                    <th className="border-r border-[#171e19]/20 px-3 py-2.5">
                      Name
                    </th>
                    <th className="border-r border-[#171e19]/20 px-3 py-2.5">
                      Roll No
                    </th>
                    <th className="border-r border-[#171e19]/20 px-3 py-2.5 text-center">
                      Blood Group
                    </th>
                    <th className="border-r border-[#171e19]/20 px-3 py-2.5">
                      Medical Notes / Allergies
                    </th>
                    <th className="px-3 py-2.5">Emergency Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171e19]/15">
                  {rows.map((m, idx) => (
                    <tr
                      key={m.id}
                      className="break-inside-avoid even:bg-[#f8f9fa]"
                    >
                      <td className="border-r border-[#171e19]/15 px-3 py-2.5 font-mono text-xs text-[#171e19]/60">
                        {idx + 1}
                      </td>
                      <td className="border-r border-[#171e19]/15 px-3 py-2.5">
                        <div className="font-bold text-[#171e19]">
                          {m.full_name}
                        </div>
                        <div className="text-[11px] font-medium text-[#171e19]/60">
                          {m.subsystem} · {m.team_role}
                        </div>
                      </td>
                      <td className="border-r border-[#171e19]/15 px-3 py-2.5 font-mono font-bold text-[#171e19]">
                        {m.roll_number}
                      </td>
                      <td className="border-r border-[#171e19]/15 px-3 py-2.5 text-center">
                        <span className="inline-block rounded border border-[#171e19] bg-[#ffe17c] px-2 py-0.5 font-mono text-xs font-extrabold text-[#171e19] print:bg-white">
                          {m.blood_group}
                        </span>
                      </td>
                      <td className="border-r border-[#171e19]/15 px-3 py-2.5 text-[#171e19]">
                        {m.medical_notes ? (
                          <span className="font-bold text-[#171e19]">
                            {m.medical_notes}
                          </span>
                        ) : (
                          <span className="text-[#171e19]/45">
                            None reported
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#171e19]">
                          <PhoneCall className="h-3.5 w-3.5 text-[#171e19] print:hidden" />
                          {m.emergency_contact}
                        </div>
                        <div className="font-mono text-[11px] text-[#171e19]/60">
                          Self: {m.phone_number}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex justify-between border-t border-[#171e19]/15 bg-[#f8f9fa] px-6 py-3 text-[11px] font-medium text-[#171e19]/60 print:bg-white">
            <span>
              Confidential — For Trackside Medical &amp; Team Captain Use Only
            </span>
            <span>Gepard Racing Collegiate Karting Team</span>
          </div>
        </div>
      </div>
    </div>
  );
}

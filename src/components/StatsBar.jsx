import React from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  IndianRupee,
} from 'lucide-react';
import {
  DRIVER_ROLES,
  TOTAL_TEAM_FEE,
  formatINR,
} from '../constants/teamOptions';

export default function StatsBar({ members }) {
  const total = members.length;
  const verified = members.filter(
    (m) => m.verification_status === 'verified'
  ).length;
  const pending = members.filter(
    (m) => m.verification_status === 'pending'
  ).length;
  const rejected = members.filter(
    (m) => m.verification_status === 'rejected'
  ).length;
  const drivers = members.filter((m) =>
    DRIVER_ROLES.includes(m.team_role)
  ).length;

  const totalCollected = members.reduce(
    (sum, m) => sum + (m.duesSummary?.verifiedTotal || 0),
    0
  );
  const expectedTotal = total * TOTAL_TEAM_FEE;
  const pendingProofs = members.reduce(
    (sum, m) => sum + (m.duesSummary?.pendingCount || 0),
    0
  );
  const feePct =
    expectedTotal > 0
      ? Math.min(100, Math.round((totalCollected / expectedTotal) * 100))
      : 0;

  const statCards = [
    {
      label: 'Total Roster',
      value: total,
      subtext: `${total} member${total === 1 ? '' : 's'} · ${drivers} driver${drivers === 1 ? '' : 's'}`,
      topBar: 'bg-[#111111] dark:bg-slate-400',
      iconWrap: 'bg-slate-100 text-[#111111] dark:bg-[#1B1F27] dark:text-slate-100',
      Icon: Users,
    },
    {
      label: 'Verified',
      value: verified,
      subtext:
        total > 0
          ? `${Math.round((verified / total) * 100)}% cleared`
          : 'No entries yet',
      topBar: 'bg-emerald-500',
      iconWrap: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
      Icon: CheckCircle2,
    },
    {
      label: 'Pending Review',
      value: pending,
      subtext: pending > 0 ? 'Awaiting lead check' : 'Queue clear',
      topBar: 'bg-amber-400',
      iconWrap: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      Icon: Clock,
    },
    {
      label: 'Flagged',
      value: rejected,
      subtext: rejected > 0 ? 'Needs re-submission' : 'No flagged profiles',
      topBar: 'bg-rose-500',
      iconWrap: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      Icon: XCircle,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {statCards.map((card, idx) => {
        const Icon = card.Icon;
        return (
          <div
            key={card.label}
            style={{ animationDelay: `${idx * 50}ms` }}
            className="animate-fade-up card-editorial relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
          >
            <div className={`absolute inset-x-0 top-0 h-1 ${card.topBar}`} />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {card.label}
              </span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${card.iconWrap}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 font-display text-4xl text-[#111111] dark:text-white">
              {card.value}
            </p>
            <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {card.subtext}
            </p>
          </div>
        );
      })}

      {/* 5th Card: Fees Collected */}
      <div
        style={{ animationDelay: '200ms' }}
        className="animate-fade-up card-editorial relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-[#14171D] dark:hover:border-slate-700"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500" />
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Fees Collected
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
            <IndianRupee className="h-4 w-4" />
          </div>
        </div>
        <p className="mt-3 font-display text-4xl text-[#111111] dark:text-white">
          {formatINR(totalCollected)}
        </p>

        {/* Slim Green Progress Bar */}
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B1F27]">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${feePct}%` }}
          />
        </div>
        <p className="mt-1.5 font-mono text-[11px] font-medium text-slate-500 dark:text-slate-400">
          of {formatINR(expectedTotal)} · {pendingProofs} pending proof
          {pendingProofs === 1 ? '' : 's'}
        </p>
      </div>
    </div>
  );
}

import React from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Gauge,
  IndianRupee,
} from 'lucide-react';
import {
  DRIVER_ROLES,
  TOTAL_TEAM_FEE,
  formatINR,
} from '../constants/teamOptions';

export default function StatsBar({ members }) {
  const total = members.length;
  const verified = members.filter((m) => m.verification_status === 'verified').length;
  const pending = members.filter((m) => m.verification_status === 'pending').length;
  const rejected = members.filter((m) => m.verification_status === 'rejected').length;
  const drivers = members.filter((m) => DRIVER_ROLES.includes(m.team_role)).length;

  const totalCollected = members.reduce(
    (sum, m) => sum + (m.duesSummary?.verifiedTotal || 0),
    0
  );
  const expectedTotal = total * TOTAL_TEAM_FEE;
  const pendingProofs = members.reduce(
    (sum, m) => sum + (m.duesSummary?.pendingCount || 0),
    0
  );

  const cards = [
    {
      label: 'Total Members',
      value: total,
      icon: Users,
      dark: false,
    },
    {
      label: 'Verified',
      value: verified,
      icon: CheckCircle2,
      dark: true,
    },
    {
      label: 'Pending Review',
      value: pending,
      icon: Clock,
      dark: false,
    },
    {
      label: 'Flagged / Rejected',
      value: rejected,
      icon: XCircle,
      dark: false,
    },
    {
      label: 'Drivers',
      value: drivers,
      icon: Gauge,
      dark: true,
    },
    {
      label: 'Total Fee Collected',
      value: formatINR(totalCollected),
      subtext: `of ${formatINR(expectedTotal)} · ${pendingProofs} pending`,
      icon: IndianRupee,
      dark: false,
      highlight: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`card-editorial flex flex-col justify-between rounded-2xl border p-4 sm:p-5 hover:-translate-y-0.5 hover:shadow-lg ${
              card.dark
                ? 'border-[#171e19] bg-[#171e19] text-white'
                : card.highlight
                  ? 'border-2 border-[#171e19] bg-[#ffe17c] text-[#171e19]'
                  : 'border-[#171e19]/15 bg-white text-[#171e19]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-[11px] font-bold uppercase tracking-wide ${
                  card.dark
                    ? 'text-[#b7c6c2]'
                    : card.highlight
                      ? 'text-[#171e19]/80'
                      : 'text-[#171e19]/60'
                }`}
              >
                {card.label}
              </span>
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  card.dark
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : card.highlight
                      ? 'bg-[#171e19] text-[#ffe17c]'
                      : 'bg-[#f8f9fa] text-[#171e19] ring-1 ring-[#171e19]/15'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <p
                className={`font-display text-3xl sm:text-4xl ${
                  card.dark ? 'text-[#ffe17c]' : 'text-[#171e19]'
                }`}
              >
                {card.value}
              </p>
              {card.subtext && (
                <p className="mt-1 font-mono text-[10px] font-bold text-[#171e19]/75">
                  {card.subtext}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

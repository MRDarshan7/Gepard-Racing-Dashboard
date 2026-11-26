import React from 'react';
import { Users, CheckCircle2, Clock, XCircle, Gauge } from 'lucide-react';
import { DRIVER_ROLES } from '../constants/teamOptions';

export default function StatsBar({ members }) {
  const total = members.length;
  const verified = members.filter((m) => m.verification_status === 'verified').length;
  const pending = members.filter((m) => m.verification_status === 'pending').length;
  const rejected = members.filter((m) => m.verification_status === 'rejected').length;
  const drivers = members.filter((m) => DRIVER_ROLES.includes(m.team_role)).length;

  const cards = [
    {
      label: 'Total Registered',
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
      label: 'Rejected',
      value: rejected,
      icon: XCircle,
      dark: false,
    },
    {
      label: 'Drivers & Co-Drivers',
      value: drivers,
      icon: Gauge,
      dark: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`card-editorial rounded-2xl border p-5 hover:-translate-y-0.5 hover:shadow-lg ${
              card.dark
                ? 'border-[#171e19] bg-[#171e19] text-white'
                : 'border-[#171e19]/15 bg-white text-[#171e19]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`text-xs font-bold uppercase tracking-wide ${
                  card.dark ? 'text-[#b7c6c2]' : 'text-[#171e19]/60'
                }`}
              >
                {card.label}
              </span>
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  card.dark
                    ? 'bg-[#ffe17c] text-[#171e19]'
                    : 'bg-[#f8f9fa] text-[#171e19] ring-1 ring-[#171e19]/15'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <p
              className={`mt-3 font-display text-4xl ${
                card.dark ? 'text-[#ffe17c]' : 'text-[#171e19]'
              }`}
            >
              {card.value}
            </p>
          </div>
        );
      })}
    </div>
  );
}

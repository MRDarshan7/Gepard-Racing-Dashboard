import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

const STATUS_STYLES = {
  verified: {
    label: 'Verified',
    classes:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  pending: {
    label: 'Pending Review',
    classes:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    iconClass: 'text-amber-600 dark:text-amber-400',
    Icon: Clock,
  },
  rejected: {
    label: 'Rejected',
    classes:
      'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
    iconClass: 'text-rose-600 dark:text-rose-400',
    Icon: XCircle,
  },
};

export function VerificationBadge({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.pending;
  const { Icon, label, classes, iconClass } = cfg;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClass}`} />
      {label}
    </span>
  );
}

export function BloodGroupBadge({ bloodGroup }) {
  return (
    <span className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-[#1B1F27] dark:text-slate-100">
      {bloodGroup}
    </span>
  );
}

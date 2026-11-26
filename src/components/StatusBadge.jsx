import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

const STATUS_STYLES = {
  verified: {
    label: 'Verified',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconClass: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  pending: {
    label: 'Pending Review',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    iconClass: 'text-amber-600',
    Icon: Clock,
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    iconClass: 'text-rose-600',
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
    <span className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
      {bloodGroup}
    </span>
  );
}

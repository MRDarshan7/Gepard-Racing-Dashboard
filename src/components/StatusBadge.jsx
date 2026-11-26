import React from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';

const STATUS_STYLES = {
  verified: {
    label: 'Verified',
    classes: 'bg-[#ffe17c] text-[#171e19] border-[#171e19]',
    Icon: CheckCircle2,
  },
  pending: {
    label: 'Pending Review',
    classes: 'bg-[#f8f9fa] text-[#171e19] border-[#171e19]/25',
    Icon: Clock,
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-rose-600 text-white border-rose-700',
    Icon: XCircle,
  },
};

export function VerificationBadge({ status }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.pending;
  const { Icon, label, classes } = cfg;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function BloodGroupBadge({ bloodGroup }) {
  return (
    <span className="inline-flex items-center justify-center rounded-md border border-[#171e19]/15 bg-[#171e19] px-2 py-0.5 font-mono text-xs font-bold text-[#ffe17c]">
      {bloodGroup}
    </span>
  );
}

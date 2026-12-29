import {
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  Radio,
} from 'lucide-react';

export type BadgeVariant =
  | 'Active'
  | 'Scheduled'
  | 'Completed'
  | 'Draft'
  | 'Passed'
  | 'Failed'
  | 'Inactive';

interface StatusBadgeProps {
  status: BadgeVariant;
}

const config: Record<
  BadgeVariant,
  { className: string; icon: typeof CheckCircle2 }
> = {
  Active: {
    className: 'bg-[#E8F1FC] text-[#1D4ED8]',
    icon: Radio,
  },
  Scheduled: {
    className: 'bg-amber-50 text-amber-800',
    icon: Clock,
  },
  Completed: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  Draft: {
    className: 'bg-slate-100 text-slate-600',
    icon: FileEdit,
  },
  Passed: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  Failed: {
    className: 'bg-red-50 text-red-700',
    icon: XCircle,
  },
  Inactive: {
    className: 'bg-slate-100 text-slate-600',
    icon: XCircle,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { className, icon: Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

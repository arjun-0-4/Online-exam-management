import {
  CheckCircle2,
  Clock,
  FileEdit,
  XCircle,
  Radio,
  Archive,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export type BadgeVariant =
  | 'Active'
  | 'Ongoing'
  | 'Scheduled'
  | 'Published'
  | 'Completed'
  | 'Draft'
  | 'Archived'
  | 'Passed'
  | 'Failed'
  | 'Inactive'
  | 'Open'
  | 'In Progress'
  | 'Resolved'
  | 'Pending Review'
  | 'Pending Evaluation'
  | 'Approved';

interface StatusBadgeProps {
  status: BadgeVariant;
  label?: string;
}

const config: Record<
  BadgeVariant,
  { className: string; icon: typeof CheckCircle2 }
> = {
  Active: {
    className: 'bg-[#E8F1FC] text-[#1D4ED8]',
    icon: Radio,
  },
  Ongoing: {
    className: 'bg-[#E8F1FC] text-[#1D4ED8]',
    icon: Radio,
  },
  Scheduled: {
    className: 'bg-sky-50 text-sky-700',
    icon: Clock,
  },
  Published: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  Completed: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  Draft: {
    className: 'bg-slate-100 text-slate-600',
    icon: FileEdit,
  },
  Archived: {
    className: 'bg-slate-100 text-slate-600',
    icon: Archive,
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
  Open: {
    className: 'bg-amber-50 text-amber-800',
    icon: AlertCircle,
  },
  'In Progress': {
    className: 'bg-[#E8F1FC] text-[#1D4ED8]',
    icon: Loader2,
  },
  Resolved: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  'Pending Review': {
    className: 'bg-amber-50 text-amber-800',
    icon: Clock,
  },
  'Pending Evaluation': {
    className: 'bg-amber-50 text-amber-800',
    icon: Clock,
  },
  Approved: {
    className: 'bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
};

export function StatusBadge({ status, label }: StatusBadgeProps) {
  const { className, icon: Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label ?? status}</span>
    </span>
  );
}

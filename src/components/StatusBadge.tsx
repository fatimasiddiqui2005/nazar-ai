import { CheckCircle2, Clock, Wrench } from "lucide-react";
import type { ComplaintStatus } from "@/types/complaint";

interface StatusBadgeProps {
  status: ComplaintStatus;
}

const STATUS_STYLES: Record<
  ComplaintStatus,
  { classes: string; Icon: typeof Clock }
> = {
  Pending: {
    classes: "bg-slate-100 text-slate-700 border-slate-200",
    Icon: Clock,
  },
  "In Progress": {
    classes: "bg-indigo-50 text-indigo-700 border-indigo-200",
    Icon: Wrench,
  },
  Resolved: {
    classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.Pending;
  const { Icon } = style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{status}</span>
    </span>
  );
}

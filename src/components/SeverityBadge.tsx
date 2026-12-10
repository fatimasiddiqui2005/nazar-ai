import { AlertOctagon, AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { ComplaintSeverity } from "@/types/complaint";

interface SeverityBadgeProps {
  severity: ComplaintSeverity;
  score?: number;
}

const SEVERITY_STYLES: Record<
  ComplaintSeverity,
  { classes: string; dot: string; Icon: typeof ShieldAlert }
> = {
  Critical: {
    classes: "bg-rose-50 text-rose-700 border-rose-200",
    dot: "bg-rose-600",
    Icon: AlertOctagon,
  },
  High: {
    classes: "bg-orange-50 text-orange-700 border-orange-200",
    dot: "bg-orange-500",
    Icon: ShieldAlert,
  },
  Medium: {
    classes: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    Icon: AlertTriangle,
  },
  Low: {
    classes: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-500",
    Icon: Info,
  },
};

export function SeverityBadge({ severity, score }: SeverityBadgeProps) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.Medium;
  const { Icon } = style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${style.classes}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{severity}</span>
      {typeof score === "number" && (
        <span className="opacity-80 font-semibold">&bull; {score}/100</span>
      )}
    </span>
  );
}

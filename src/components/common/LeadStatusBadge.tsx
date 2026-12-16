import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { LEAD_STATUS_META } from "@/services/leadService";
import type { LeadStatus } from "@/types";

interface LeadStatusBadgeProps {
  status: LeadStatus;
  className?: string;
}

const TONE_CLASSES: Record<
  "blue" | "slate" | "amber" | "emerald" | "rose",
  string
> = {
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  slate: "border-slate-200 bg-slate-100 text-slate-700",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
};

export function LeadStatusBadge({ status, className }: LeadStatusBadgeProps) {
  const meta = LEAD_STATUS_META[status];

  return (
    <Badge
      variant="outline"
      className={cn("font-medium", TONE_CLASSES[meta.tone], className)}
    >
      {meta.label}
    </Badge>
  );
}

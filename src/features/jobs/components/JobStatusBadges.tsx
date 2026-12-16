import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { JOB_PRIORITY_META, JOB_STATUS_META } from "@/services/jobService";
import type { JobPriority, JobStatus } from "@/types";

export function JobStatusBadge({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  const meta = JOB_STATUS_META[status];
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", meta.badgeClass, className)}
    >
      {meta.label}
    </Badge>
  );
}

export function JobPriorityBadge({
  priority,
  className,
}: {
  priority: JobPriority;
  className?: string;
}) {
  const meta = JOB_PRIORITY_META[priority];
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", meta.badgeClass, className)}
    >
      {meta.label}
    </Badge>
  );
}

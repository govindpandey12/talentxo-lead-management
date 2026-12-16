import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { APPLICATION_STAGE_META } from "@/services/applicationService";
import type { ApplicationStage } from "@/types";

interface ApplicationStageBadgeProps {
  stage: ApplicationStage;
  className?: string;
}

export function ApplicationStageBadge({
  stage,
  className,
}: ApplicationStageBadgeProps) {
  const meta = APPLICATION_STAGE_META[stage];
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", meta.badgeClass, className)}
    >
      {meta.label}
    </Badge>
  );
}

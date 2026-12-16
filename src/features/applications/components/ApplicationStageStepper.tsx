import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  APPLICATION_STAGE_META,
  PROGRESSION_STAGE_ORDER,
} from "@/services/applicationService";
import type { ApplicationStage } from "@/types";

interface ApplicationStageStepperProps {
  currentStage: ApplicationStage;
}

export function ApplicationStageStepper({
  currentStage,
}: ApplicationStageStepperProps) {
  const isNegativeTerminal =
    currentStage === "REJECTED" || currentStage === "WITHDRAWN";

  const currentIdx = PROGRESSION_STAGE_ORDER.indexOf(currentStage);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
        {PROGRESSION_STAGE_ORDER.map((stage, idx) => {
          const meta = APPLICATION_STAGE_META[stage];
          const isReached = !isNegativeTerminal && currentIdx >= idx;
          const isCurrent = !isNegativeTerminal && currentStage === stage;

          return (
            <div
              key={stage}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs",
                isCurrent
                  ? "border-primary bg-blue-50/70 text-foreground"
                  : isReached
                    ? "border-emerald-200 bg-emerald-50/50 text-foreground"
                    : "border-border bg-muted/20 text-muted-foreground",
              )}
            >
              {isReached ? (
                <CheckCircle2
                  className={cn(
                    "size-4 shrink-0",
                    isCurrent ? "text-primary" : "text-emerald-600",
                  )}
                />
              ) : (
                <Circle className="size-4 shrink-0 text-muted-foreground/50" />
              )}
              <span className="font-medium">{meta.label}</span>
            </div>
          );
        })}
      </div>

      {isNegativeTerminal && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <XCircle className="size-4 shrink-0" />
          <span>
            Outcome:{" "}
            <strong className="font-semibold">
              {APPLICATION_STAGE_META[currentStage].label}
            </strong>{" "}
            — {APPLICATION_STAGE_META[currentStage].description}
          </span>
        </div>
      )}
    </div>
  );
}

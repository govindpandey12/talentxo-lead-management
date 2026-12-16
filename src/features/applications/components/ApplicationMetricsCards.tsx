import {
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ApplicationMetrics } from "@/services/applicationService";

interface ApplicationMetricsCardsProps {
  metrics: ApplicationMetrics;
}

export function ApplicationMetricsCards({
  metrics,
}: ApplicationMetricsCardsProps) {
  const items = [
    {
      label: "Total Applications",
      value: metrics.totalCount,
      icon: ClipboardList,
      accent: "bg-slate-100 text-slate-700 border-slate-200",
    },
    {
      label: "Active Applications",
      value: metrics.activeCount,
      icon: Clock,
      accent: "bg-blue-50 text-primary border-blue-100",
    },
    {
      label: "Interviews",
      value: metrics.interviewsCount,
      icon: Users,
      accent: "bg-amber-50 text-amber-800 border-amber-100",
    },
    {
      label: "Offers",
      value: metrics.offersCount,
      icon: Award,
      accent: "bg-emerald-50 text-emerald-700 border-emerald-100",
    },
    {
      label: "Hired Candidates",
      value: metrics.hiredCount,
      icon: CheckCircle2,
      accent: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
  ];

  return (
    <section aria-label="Application summary metrics">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="border-border bg-white py-3.5">
              <CardContent className="flex items-center justify-between gap-2 px-4">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-xl font-semibold tracking-tight text-foreground">
                    {item.value}
                  </p>
                </div>
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                    item.accent,
                  )}
                >
                  <Icon className="size-4" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

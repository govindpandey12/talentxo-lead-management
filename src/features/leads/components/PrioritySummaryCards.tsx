import {
  ArrowUpRight,
  CalendarClock,
  ClipboardCheck,
  MailWarning,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LeadSummaryMetrics } from "@/types";

interface PrioritySummaryCardsProps {
  metrics: LeadSummaryMetrics;
}

export function PrioritySummaryCards({ metrics }: PrioritySummaryCardsProps) {
  const outreachSubtext =
    metrics.firstOutreachDueCount === 0
      ? "All assigned leads contacted"
      : `${metrics.firstOutreachOverdueCount} overdue · ${metrics.firstOutreachApproachingCount} due soon`;

  const followUpSubtext =
    metrics.followUpsTodayCount === 0
      ? "No follow-ups scheduled today"
      : `${metrics.followUpsTodayCount} scheduled on today's calendar`;

  const cards = [
    {
      id: "active-leads",
      title: "Active Leads",
      count: metrics.activeLeadsCount,
      context: `Across ${metrics.activeJobsCount} open roles · ${metrics.expiringAssignmentsCount} expiring soon`,
      to: "/partner/leads?filter=active",
      icon: Users,
      accent: "text-primary bg-blue-50 border-blue-100",
    },
    {
      id: "first-outreach-due",
      title: "First Outreach Due",
      count: metrics.firstOutreachDueCount,
      context: outreachSubtext,
      to: "/partner/leads?filter=outreach_due",
      icon: MailWarning,
      accent:
        metrics.firstOutreachOverdueCount > 0
          ? "text-rose-700 bg-rose-50 border-rose-100"
          : "text-amber-700 bg-amber-50 border-amber-100",
    },
    {
      id: "follow-ups-today",
      title: "Follow-ups Due Today",
      count: metrics.followUpsTodayCount,
      context: followUpSubtext,
      to: "/partner/leads?filter=followups_today",
      icon: CalendarClock,
      accent: "text-primary bg-blue-50 border-blue-100",
    },
    {
      id: "applications-in-progress",
      title: "Applications in Progress",
      count: metrics.applicationsInProgressCount,
      context: `${metrics.applicationsInterviewingCount} in interview or offer stage`,
      to: "/partner/applications?filter=in_progress",
      icon: ClipboardCheck,
      accent: "text-emerald-700 bg-emerald-50 border-emerald-100",
    },
  ];

  return (
    <section aria-label="Priority summary">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.id}
              to={card.to}
              className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              <Card className="h-full border-border bg-white py-4 transition-colors group-hover:border-primary/40">
                <CardContent className="flex flex-col justify-between gap-3 px-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        {card.title}
                      </p>
                      <p className="text-2xl font-semibold tracking-tight text-foreground">
                        {card.count}
                      </p>
                    </div>
                    <div
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                        card.accent,
                      )}
                    >
                      <Icon className="size-4" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
                    <span className="truncate">{card.context}</span>
                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

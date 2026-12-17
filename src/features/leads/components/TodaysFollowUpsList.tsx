import { ArrowRight, CalendarClock } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import { formatClockTime } from "@/services/leadService";
import type { Lead } from "@/types";

interface TodaysFollowUpsListProps {
  followUps: Lead[];
}

export function TodaysFollowUpsList({ followUps }: TodaysFollowUpsListProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  return (
    <Card className="border-border bg-white py-5">
      <CardHeader className="px-5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base font-semibold text-foreground">
            Today's Follow-ups
          </CardTitle>
          <Badge variant="outline" className="text-xs font-medium">
            {followUps.length} scheduled
          </Badge>
        </div>
        <CardDescription className="text-xs">
          Planned candidate touchpoints for today.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5">
        {followUps.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center">
            <p className="text-sm font-medium text-foreground">
              No follow-ups scheduled today
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Scheduled follow-ups matching your search will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-lg border border-border">
            {followUps.map((lead) => {
              const leadLink = buildContextualLink({
                destination: `/partner/leads/${lead.id}`,
                returnTo,
                returnLabel: "Back to My Day",
                allowedRole: "partner",
                backKind: "list",
              });
              return (
              <div
                key={lead.id}
                className="flex flex-col gap-2.5 p-3.5 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-primary">
                      <CalendarClock className="size-3" />
                      Today,{" "}
                      {lead.nextFollowUpAt
                        ? formatClockTime(lead.nextFollowUpAt)
                        : "Scheduled"}
                    </span>
                    <Link
                      to={leadLink.to}
                      state={leadLink.state}
                      className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {lead.candidateName}
                    </Link>
                  </div>
                  <p className="text-xs font-medium text-muted-foreground">
                    {lead.jobTitle} · {lead.clientName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">
                      Last interaction:
                    </span>{" "}
                    {lead.lastActivitySummary}
                  </p>
                </div>

                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="shrink-0 self-start sm:self-center"
                >
                  <Link to={leadLink.to} state={leadLink.state}>
                    <span>Open Lead</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

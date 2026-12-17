import { ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ActiveLeadsFilter } from "@/hooks/usePartnerDashboard";
import { buildContextualLink } from "@/lib/routeContext";
import { cn } from "@/lib/utils";
import {
  formatRelativeTime,
  formatTimeRemaining,
  isAssignmentExpiringSoon,
  isFirstOutreachOverdue,
} from "@/services/leadService";
import type { Lead } from "@/types";

interface ActiveLeadsTableProps {
  leads: Lead[];
  now: Date;
  filter: ActiveLeadsFilter;
  onFilterChange: (filter: ActiveLeadsFilter) => void;
}

const LEAD_FILTER_OPTIONS: { value: ActiveLeadsFilter; label: string }[] = [
  { value: "all", label: "All Active" },
  { value: "outreach_due", label: "Outreach Due" },
  { value: "followups_today", label: "Follow-ups Today" },
  { value: "expiring", label: "Expiring Soon" },
  { value: "SUBMITTED", label: "Submitted" },
];

export function ActiveLeadsTable({
  leads,
  now,
  filter,
  onFilterChange,
}: ActiveLeadsTableProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  return (
    <Card className="border-border bg-white py-5">
      <CardHeader className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold text-foreground">
            My Active Leads
          </CardTitle>
          <CardDescription className="text-xs">
            Assigned candidate opportunities currently under your ownership.
          </CardDescription>
        </div>

        <Button asChild variant="outline" size="sm" className="self-start sm:self-auto">
          <Link to="/partner/leads">
            <span>View All</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent className="space-y-4 px-5">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter active leads"
        >
          {LEAD_FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onFilterChange(option.value)}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                filter === option.value
                  ? "border-primary bg-accent text-accent-foreground"
                  : "border-border bg-white text-muted-foreground hover:bg-muted/50 hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        {leads.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No active leads match this filter
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Clear the search query or switch lead filters to inspect your
              pipeline.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                  <th className="px-3.5 py-2.5">Candidate</th>
                  <th className="px-3.5 py-2.5">Job</th>
                  <th className="px-3.5 py-2.5">Lead Status</th>
                  <th className="px-3.5 py-2.5">Last Activity</th>
                  <th className="px-3.5 py-2.5">Assignment Expiry</th>
                  <th className="px-3.5 py-2.5 text-right">Next Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leads.map((lead) => {
                  const outreachOverdue = isFirstOutreachOverdue(lead, now);
                  const expiringSoon = isAssignmentExpiringSoon(lead, now);
                  const leadLink = buildContextualLink({
                    destination: `/partner/leads/${lead.id}`,
                    returnTo,
                    returnLabel: "Back to My Day",
                    allowedRole: "partner",
                    backKind: "list",
                  });

                  return (
                    <tr
                      key={lead.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-3.5 py-3 align-top">
                        <Link
                          to={leadLink.to}
                          state={leadLink.state}
                          className="font-medium text-foreground hover:text-primary hover:underline"
                        >
                          {lead.candidateName}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {lead.candidateLocation}
                        </p>
                      </td>

                      <td className="px-3.5 py-3 align-top">
                        <p className="font-medium text-foreground">
                          {lead.jobTitle}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {lead.clientName}
                        </p>
                      </td>

                      <td className="px-3.5 py-3 align-top">
                        <div className="flex flex-col items-start gap-1">
                          <LeadStatusBadge status={lead.status} />
                          {outreachOverdue && (
                            <span className="text-[11px] font-medium text-rose-700">
                              24h outreach overdue
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="max-w-[220px] px-3.5 py-3 align-top">
                        <p className="text-xs font-medium text-foreground">
                          {formatRelativeTime(lead.lastActivityAt, now)}
                        </p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">
                          {lead.lastActivitySummary}
                        </p>
                      </td>

                      <td className="px-3.5 py-3 align-top">
                        <span
                          className={cn(
                            "text-xs font-medium",
                            expiringSoon
                              ? "text-amber-700"
                              : "text-muted-foreground",
                          )}
                        >
                          {formatTimeRemaining(lead.assignmentExpiresAt, now)}
                        </span>
                      </td>

                      <td className="px-3.5 py-3 text-right align-top">
                        <Button asChild variant="ghost" size="sm" className="h-7 px-2.5 text-xs text-primary hover:bg-accent hover:text-primary">
                          <Link to={leadLink.to} state={leadLink.state}>
                            <span>{lead.nextActionLabel}</span>
                            <ArrowRight className="size-3" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

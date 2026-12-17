import { AlertTriangle, ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import { cn } from "@/lib/utils";
import {
  formatDateTimeLabel,
  formatRelativeTime,
  formatTimeRemaining,
  getFirstOutreachDeadline,
  isAssignmentExpiringSoon,
  isFirstOutreachOverdue,
} from "@/services/leadService";
import type { CandidateProfile, Lead } from "@/types";

interface MyActiveLeadsTableProps {
  leads: Lead[];
  candidatesById: Record<string, CandidateProfile>;
  now: Date;
}

export function MyActiveLeadsTable({
  leads,
  candidatesById,
  now,
}: MyActiveLeadsTableProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  const returnLabel =
    location.pathname === "/partner/day"
      ? "Back to My Day"
      : "Back to My Active Leads";
  return (
    <Card className="overflow-hidden border-border bg-white py-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
              <th className="px-4 py-3">Candidate</th>
              <th className="px-4 py-3">Job</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Assigned</th>
              <th className="px-4 py-3">First Activity Deadline</th>
              <th className="px-4 py-3">Assignment Expiry</th>
              <th className="px-4 py-3">Last Meaningful Activity</th>
              <th className="px-4 py-3 text-right">Next Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {leads.map((lead) => {
              const candidate = candidatesById[lead.candidateId];
              const outreachOverdue = isFirstOutreachOverdue(lead, now);
              const expiringSoon = isAssignmentExpiringSoon(lead, now);
              const deadline = getFirstOutreachDeadline(lead);
              const leadLink = buildContextualLink({
                destination: `/partner/leads/${lead.id}`,
                returnTo,
                returnLabel,
                allowedRole: "partner",
                backKind: "list",
              });

              return (
                <tr key={lead.id} className="transition-colors hover:bg-muted/25">
                  <td className="px-4 py-3.5 align-top">
                    <Link
                      to={leadLink.to}
                      state={leadLink.state}
                      className="font-semibold text-foreground hover:text-primary hover:underline"
                    >
                      {lead.candidateName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {candidate?.currentDesignation ?? lead.candidateTitle} ·{" "}
                      {lead.candidateLocation}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <p className="font-medium text-foreground">{lead.jobTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      {lead.clientName}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-col items-start gap-1">
                      <LeadStatusBadge status={lead.status} />
                      {outreachOverdue && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-700">
                          <AlertTriangle className="size-3" />
                          24h SLA overdue · Retained
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-muted-foreground">
                    {formatDateTimeLabel(lead.assignedAt)}
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    {lead.firstMeaningfulActivityAt ? (
                      <span className="font-medium text-emerald-700">
                        Completed ({formatRelativeTime(lead.firstMeaningfulActivityAt, now)})
                      </span>
                    ) : deadline ? (
                      <span
                        className={cn(
                          "font-medium",
                          outreachOverdue ? "text-rose-700" : "text-amber-700",
                        )}
                      >
                        {formatTimeRemaining(deadline.toISOString(), now)}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    <span
                      className={cn(
                        "font-medium",
                        expiringSoon ? "text-amber-700" : "text-muted-foreground",
                      )}
                    >
                      {formatTimeRemaining(lead.assignmentExpiresAt, now)}
                    </span>
                  </td>

                  <td className="max-w-[220px] px-4 py-3.5 align-top text-xs">
                    {lead.firstMeaningfulActivityAt ? (
                      <>
                        <p className="font-medium text-foreground">
                          {formatRelativeTime(lead.firstMeaningfulActivityAt, now)}
                        </p>
                        <p className="line-clamp-1 text-muted-foreground">
                          {lead.lastActivitySummary}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted-foreground">
                        Awaiting first outreach
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 text-right align-top">
                    <Button asChild size="sm" variant="outline">
                      <Link to={leadLink.to} state={leadLink.state}>
                        <span>{lead.nextActionLabel}</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

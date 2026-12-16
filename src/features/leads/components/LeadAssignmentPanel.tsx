import {
  AlertTriangle,
  Calendar,
  Clock,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PARTNER_DIRECTORY } from "@/data/mockWorkspace";
import { cn } from "@/lib/utils";
import {
  formatDateTimeLabel,
  formatTimeRemaining,
  getFirstOutreachDeadline,
  isAssignmentExpiringSoon,
  isFirstOutreachOverdue,
} from "@/services/leadService";
import {
  ASSIGNMENT_STATUS_META,
  CLOSED_REASON_META,
} from "@/services/leadWorkflowService";
import type { Lead, LeadAssignment } from "@/types";

interface LeadAssignmentPanelProps {
  lead: Lead;
  assignment: LeadAssignment | undefined;
  now: Date;
}

export function LeadAssignmentPanel({
  lead,
  assignment,
  now,
}: LeadAssignmentPanelProps) {
  const outreachOverdue = isFirstOutreachOverdue(lead, now);
  const expiringSoon = isAssignmentExpiringSoon(lead, now);
  const slaDeadline = getFirstOutreachDeadline(lead);
  const ownerName = lead.partnerId
    ? PARTNER_DIRECTORY[lead.partnerId] ?? "Assigned Partner"
    : assignment?.partnerId
      ? PARTNER_DIRECTORY[assignment.partnerId] ?? "Previous Partner"
      : "Unassigned";

  const assignmentMeta = assignment
    ? ASSIGNMENT_STATUS_META[assignment.status]
    : null;

  return (
    <Card className="border-border bg-white py-5">
      <CardHeader className="px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-primary" />
            <span>Assignment & SLA</span>
          </CardTitle>
          {assignmentMeta ? (
            <Badge
              variant="outline"
              className={cn("text-xs", assignmentMeta.badgeClass)}
            >
              {assignmentMeta.label}
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs">
              Unclaimed
            </Badge>
          )}
        </div>
        <CardDescription className="text-xs">
          7-calendar-day ownership lifecycle and 24-hour first meaningful activity
          tracking.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 px-5 text-xs">
        {outreachOverdue && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-rose-900">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-rose-700" />
            <div>
              <p className="font-semibold">
                24-Hour First Activity Overdue
              </p>
              <p className="mt-0.5">
                Overdue flag is active, but ownership is retained (not
                automatically revoked). Log outreach or a candidate response to
                clear this SLA alert.
              </p>
            </div>
          </div>
        )}

        {expiringSoon && lead.assignmentExpiresAt && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-900">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">Assignment Expiring Soon</p>
              <p className="mt-0.5">
                {formatTimeRemaining(lead.assignmentExpiresAt, now)} in current
                7-day ownership window.
              </p>
            </div>
          </div>
        )}

        {lead.status === "CLOSED" && lead.closedReason && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-800">
            <p className="font-semibold">
              Closed: {CLOSED_REASON_META[lead.closedReason].label}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {CLOSED_REASON_META[lead.closedReason].description}
            </p>
          </div>
        )}

        <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <UserCheck className="size-3.5" />
              <span>Assigned Partner</span>
            </span>
            <span className="font-semibold text-foreground">{ownerName}</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="size-3.5" />
              <span>Assignment Date</span>
            </span>
            <span className="font-medium text-foreground">
              {formatDateTimeLabel(lead.assignedAt ?? assignment?.assignedAt ?? null)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5" />
              <span>24h First Activity SLA</span>
            </span>
            {lead.firstMeaningfulActivityAt ? (
              <span className="font-semibold text-emerald-700">
                Met ({formatDateTimeLabel(lead.firstMeaningfulActivityAt)})
              </span>
            ) : slaDeadline ? (
              <span
                className={cn(
                  "font-semibold",
                  outreachOverdue ? "text-rose-700" : "text-amber-700",
                )}
              >
                {formatDateTimeLabel(slaDeadline.toISOString())} (
                {formatTimeRemaining(slaDeadline.toISOString(), now)})
              </span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Clock className="size-3.5" />
              <span>7-Day Expiry</span>
            </span>
            <span className="font-medium text-foreground">
              {lead.assignmentExpiresAt
                ? `${formatDateTimeLabel(lead.assignmentExpiresAt)} (${formatTimeRemaining(lead.assignmentExpiresAt, now)})`
                : assignment?.expiresAt
                  ? formatDateTimeLabel(assignment.expiresAt)
                  : "—"}
            </span>
          </div>
        </div>

        {lead.nextFollowUpAt && (
          <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
            <p className="font-semibold text-foreground">
              Scheduled Follow-up: {formatDateTimeLabel(lead.nextFollowUpAt)}
            </p>
            {lead.nextFollowUpNote && (
              <p className="mt-1 text-muted-foreground">{lead.nextFollowUpNote}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

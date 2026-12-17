import {
  ArrowRightLeft,
  CalendarPlus,
  CheckCircle2,
  FileCheck2,
  MessageSquareReply,
  RotateCcw,
  Send,
  UserPlus,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/services/leadService";
import type { PartnerActivity, PartnerActivityType } from "@/types";

interface RecentActivityFeedProps {
  activities: PartnerActivity[];
  now: Date;
}

const ACTIVITY_META: Record<
  PartnerActivityType,
  { label: string; icon: LucideIcon; badgeClass: string }
> = {
  outreach: {
    label: "Outreach",
    icon: Send,
    badgeClass: "bg-blue-50 text-primary border-blue-100",
  },
  candidate_response: {
    label: "Response",
    icon: MessageSquareReply,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  status_change: {
    label: "Status Change",
    icon: ArrowRightLeft,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  application_submitted: {
    label: "Application",
    icon: FileCheck2,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  application_stage_updated: {
    label: "App Stage",
    icon: ArrowRightLeft,
    badgeClass: "bg-blue-50 text-primary border-blue-100",
  },
  partner_note_added: {
    label: "Partner Note",
    icon: MessageSquareReply,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  follow_up_scheduled: {
    label: "Follow-up",
    icon: CalendarPlus,
    badgeClass: "bg-amber-50 text-amber-700 border-amber-100",
  },
  lead_claimed: {
    label: "Claimed",
    icon: UserPlus,
    badgeClass: "bg-blue-50 text-primary border-blue-100",
  },
  lead_assigned: {
    label: "Ops Assigned",
    icon: UserPlus,
    badgeClass: "bg-blue-50 text-primary border-blue-100",
  },
  lead_reassigned: {
    label: "Reassigned",
    icon: ArrowRightLeft,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  ops_note_added: {
    label: "Ops Note",
    icon: MessageSquareReply,
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-100",
  },
  qualification: {
    label: "Qualified",
    icon: CheckCircle2,
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  lead_released: {
    label: "Released",
    icon: RotateCcw,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  assignment_released: {
    label: "Released",
    icon: RotateCcw,
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  assignment_expired: {
    label: "Expired",
    icon: XCircle,
    badgeClass: "bg-amber-50 text-amber-800 border-amber-100",
  },
  lead_closed: {
    label: "Closed",
    icon: XCircle,
    badgeClass: "bg-rose-50 text-rose-700 border-rose-100",
  },
  job_status_changed: {
    label: "Job Update",
    icon: ArrowRightLeft,
    badgeClass: "bg-amber-50 text-amber-800 border-amber-100",
  },
};

export function RecentActivityFeed({
  activities,
  now,
}: RecentActivityFeedProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  const visibleActivities = activities.slice(0, 10);

  return (
    <Card className="border-border bg-white py-5">
      <CardHeader className="px-5">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base font-semibold text-foreground">
            Recent Activity
          </CardTitle>
          {activities.length > 10 && (
            <span className="text-[11px] text-muted-foreground">
              Latest 10 of {activities.length}
            </span>
          )}
        </div>
        <CardDescription className="text-xs">
          Latest outreach, candidate responses, status updates, and submissions.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5">
        {visibleActivities.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center">
            <p className="text-sm font-medium text-foreground">
              No matching activity found
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Activity logs matching your search will appear here.
            </p>
          </div>
        ) : (
          <ol className="space-y-3.5">
            {visibleActivities.map((activity) => {
              const meta = ACTIVITY_META[activity.type];
              const Icon = meta.icon;
              const leadLink = buildContextualLink({
                destination: `/partner/leads/${activity.leadId}`,
                returnTo,
                returnLabel: "Back to My Day",
                allowedRole: "partner",
                backKind: "list",
              });

              return (
                <li
                  key={activity.id}
                  className="flex items-start gap-3 border-b border-border/60 pb-3.5 last:border-b-0 last:pb-0"
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                      meta.badgeClass,
                    )}
                  >
                    <Icon className="size-3.5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-foreground">
                          {meta.label}
                        </span>
                        <span className="text-muted-foreground">·</span>
                        <Link
                          to={leadLink.to}
                          state={leadLink.state}
                          className="font-medium text-primary hover:underline"
                        >
                          {activity.candidateName}
                        </Link>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeTime(activity.timestamp, now)}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-foreground">
                      {activity.summary}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.jobTitle} · {activity.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

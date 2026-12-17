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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatDateTimeLabel, formatRelativeTime } from "@/services/leadService";
import type { PartnerActivity, PartnerActivityType } from "@/types";

interface LeadActivityTimelineProps {
  activities: PartnerActivity[];
  now: Date;
}

const TIMELINE_META: Record<
  PartnerActivityType,
  { label: string; icon: LucideIcon; tone: string }
> = {
  lead_claimed: {
    label: "Lead Claimed",
    icon: UserPlus,
    tone: "bg-blue-50 text-primary border-blue-200",
  },
  lead_assigned: {
    label: "Assigned by Ops",
    icon: UserPlus,
    tone: "bg-blue-50 text-primary border-blue-200",
  },
  lead_reassigned: {
    label: "Reassigned by Ops",
    icon: ArrowRightLeft,
    tone: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  outreach: {
    label: "Outreach",
    icon: Send,
    tone: "bg-blue-50 text-primary border-blue-200",
  },
  candidate_response: {
    label: "Candidate Response",
    icon: MessageSquareReply,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  follow_up_scheduled: {
    label: "Follow-up Scheduled",
    icon: CalendarPlus,
    tone: "bg-amber-50 text-amber-800 border-amber-200",
  },
  qualification: {
    label: "Qualification",
    icon: CheckCircle2,
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  status_change: {
    label: "Status Change",
    icon: ArrowRightLeft,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  },
  application_submitted: {
    label: "Application Submitted",
    icon: FileCheck2,
    tone: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  application_stage_updated: {
    label: "Application Stage Updated",
    icon: ArrowRightLeft,
    tone: "bg-blue-50 text-primary border-blue-200",
  },
  partner_note_added: {
    label: "Partner Note",
    icon: MessageSquareReply,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  },
  ops_note_added: {
    label: "Operations Note",
    icon: MessageSquareReply,
    tone: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  lead_released: {
    label: "Lead Released",
    icon: RotateCcw,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  },
  assignment_released: {
    label: "Assignment Released",
    icon: RotateCcw,
    tone: "bg-slate-100 text-slate-700 border-slate-200",
  },
  assignment_expired: {
    label: "Assignment Expired",
    icon: XCircle,
    tone: "bg-amber-50 text-amber-800 border-amber-200",
  },
  lead_closed: {
    label: "Lead Closed",
    icon: XCircle,
    tone: "bg-rose-50 text-rose-700 border-rose-200",
  },
  job_status_changed: {
    label: "Job Status Updated",
    icon: ArrowRightLeft,
    tone: "bg-amber-50 text-amber-800 border-amber-200",
  },
};

export function LeadActivityTimeline({
  activities,
  now,
}: LeadActivityTimelineProps) {
  return (
    <Card className="border-border bg-white py-5">
      <CardHeader className="px-5">
        <CardTitle className="text-base font-semibold text-foreground">
          Lead Activity Timeline
        </CardTitle>
        <CardDescription className="text-xs">
          Chronological record of claims, meaningful outreach, responses,
          follow-ups, and status updates.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-5">
        {activities.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground">
            No activity recorded yet for this lead.
          </div>
        ) : (
          <ol className="space-y-4">
            {activities.map((activity) => {
              const meta = TIMELINE_META[activity.type];
              const Icon = meta.icon;

              return (
                <li
                  key={activity.id}
                  className="flex items-start gap-3 border-b border-border/60 pb-3.5 last:border-b-0 last:pb-0"
                >
                  <div
                    className={cn(
                      "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                      meta.tone,
                    )}
                  >
                    <Icon className="size-3.5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        {meta.label}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatDateTimeLabel(activity.timestamp)} ·{" "}
                        {formatRelativeTime(activity.timestamp, now)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-foreground">
                      {activity.summary}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.detail}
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

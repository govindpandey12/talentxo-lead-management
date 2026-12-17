import {
  AlertTriangle,
  Ban,
  Briefcase,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
  MapPin,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { buildContextualLink } from "@/lib/routeContext";
import { cn } from "@/lib/utils";
import type { ClaimEligibilityResult } from "@/services/leadWorkflowService";
import type { CandidateProfile, Job, Lead } from "@/types";

interface CandidatePreviewDialogProps {
  open: boolean;
  lead: Lead | null;
  candidate: CandidateProfile | undefined;
  job: Job | undefined;
  eligibility: ClaimEligibilityResult | null;
  onClose: () => void;
  onRequestClaim: (lead: Lead) => void;
}

export function CandidatePreviewDialog({
  open,
  lead,
  candidate,
  job,
  eligibility,
  onClose,
  onRequestClaim,
}: CandidatePreviewDialogProps) {
  const location = useLocation();
  if (!lead || !eligibility) return null;

  const returnTo = `${location.pathname}${location.search}`;
  const jobLink = buildContextualLink({
    destination: `/partner/jobs/${lead.jobId}`,
    returnTo,
    returnLabel: "Back to Leads Marketplace",
    allowedRole: "partner",
    backKind: "list",
  });
  const workspaceLink = buildContextualLink({
    destination: `/partner/leads/${lead.id}`,
    returnTo,
    returnLabel: "Back to Leads Marketplace",
    allowedRole: "partner",
    backKind: "list",
  });

  const bannerTone =
    eligibility.category === "available"
      ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
      : eligibility.category === "assigned_self"
        ? "border-blue-200 bg-blue-50/70 text-blue-900"
        : eligibility.category === "do_not_contact" ||
            eligibility.category === "closed"
          ? "border-rose-200 bg-rose-50/70 text-rose-900"
          : "border-amber-200 bg-amber-50/70 text-amber-900";

  const StatusIcon =
    eligibility.category === "available"
      ? CheckCircle2
      : eligibility.category === "assigned_self"
        ? UserCheck
        : eligibility.category === "do_not_contact"
          ? Ban
          : ShieldAlert;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()} maxWidthClass="max-w-2xl">
      <DialogHeader
        title={`${lead.candidateName} — Candidate Preview`}
        description={`${candidate?.currentDesignation ?? lead.candidateTitle} at ${candidate?.currentCompany ?? "Current company"} · Target: ${lead.jobTitle} (${lead.clientName})`}
        onClose={onClose}
      />

      <DialogBody className="space-y-5">
        {/* Availability Banner */}
        <div
          className={cn(
            "flex items-start gap-3 rounded-lg border px-3.5 py-3 text-xs",
            bannerTone,
          )}
        >
          <StatusIcon className="mt-0.5 size-4 shrink-0" />
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{eligibility.statusTitle}</span>
              <LeadStatusBadge status={lead.status} />
            </div>
            <p>{eligibility.statusDetail}</p>
          </div>
        </div>

        {/* Reconfirmation / Incomplete warning if applicable */}
        {(eligibility.requiresReconfirmationWarning ||
          candidate?.isProfileIncomplete) && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                {candidate?.isProfileIncomplete
                  ? "Incomplete candidate profile — verification needed"
                  : "Profile information requires reconfirmation"}
              </p>
              <p className="mt-0.5">
                {candidate?.completenessNotes ??
                  lead.availabilityWarning ??
                  "Verify current designation, notice period, and interest during first outreach."}
              </p>
            </div>
          </div>
        )}

        {/* Privacy Notice: Contact details locked before claim */}
        {eligibility.category !== "assigned_self" && (
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700">
            <Lock className="size-4 shrink-0 text-slate-500" />
            <span>
              Direct contact details (email, phone number, and LinkedIn URL) are
              hidden until you claim this lead.
            </span>
          </div>
        )}

        {/* Meta grid */}
        <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/20 p-3.5 text-xs sm:grid-cols-3">
          <div className="space-y-0.5">
            <span className="text-muted-foreground">Location</span>
            <p className="flex items-center gap-1 font-medium text-foreground">
              <MapPin className="size-3.5 text-primary" />
              {candidate?.location ?? lead.candidateLocation}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-muted-foreground">Total Experience</span>
            <p className="flex items-center gap-1 font-medium text-foreground">
              <Briefcase className="size-3.5 text-primary" />
              {candidate?.experienceLabel ?? "Verified"}
            </p>
          </div>
          <div className="space-y-0.5">
            <span className="text-muted-foreground">Profile Freshness</span>
            <p className="flex items-center gap-1 font-medium text-foreground">
              <Clock className="size-3.5 text-primary" />
              {candidate?.freshnessLabel ?? "Recently updated"}
            </p>
          </div>
        </div>

        {/* Summary */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Professional Summary
          </h3>
          <p className="text-sm leading-relaxed text-foreground">
            {candidate?.summary ?? lead.lastActivitySummary}
          </p>
        </div>

        {/* Job-specific Match Reasons */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Why Relevant for {lead.jobTitle} ({lead.clientName})
          </h3>
          <ul className="space-y-1.5">
            {lead.matchReasons.map((reason) => (
              <li
                key={reason}
                className="flex items-start gap-2 text-xs text-foreground"
              >
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        <Separator />

        {/* Skills */}
        {candidate && (
          <div className="space-y-2">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {candidate.skills.map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Experience History */}
        {candidate && candidate.employmentHistory.length > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Experience
            </h3>
            <div className="space-y-2.5">
              {candidate.employmentHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border/80 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">
                      {item.role} · {item.company}
                    </p>
                    <span className="text-muted-foreground">
                      {item.duration}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{item.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Education */}
        {candidate?.education && (
          <div className="flex items-center gap-2 text-xs text-foreground">
            <GraduationCap className="size-4 shrink-0 text-primary" />
            <span>
              <strong className="font-semibold">Education:</strong>{" "}
              {candidate.education}
            </span>
          </div>
        )}
      </DialogBody>

      <DialogFooter className="justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link to={jobLink.to} state={jobLink.state}>
            View {job?.companyName ?? lead.clientName} Job
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {eligibility.category === "assigned_self" ? (
            <Button asChild size="sm">
              <Link to={workspaceLink.to} state={workspaceLink.state}>
                Open Lead Workspace
              </Link>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={!eligibility.canClaim}
              onClick={() => onRequestClaim(lead)}
            >
              {eligibility.canClaim ? "Claim Lead" : "Claim Unavailable"}
            </Button>
          )}
        </div>
      </DialogFooter>
    </Dialog>
  );
}

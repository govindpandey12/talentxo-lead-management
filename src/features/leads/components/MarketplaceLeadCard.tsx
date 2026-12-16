import {
  AlertTriangle,
  Briefcase,
  Eye,
  GraduationCap,
  Lock,
  MapPin,
  Sparkles,
} from "lucide-react";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatRelativeTime } from "@/services/leadService";
import type { ClaimEligibilityResult } from "@/services/leadWorkflowService";
import type { CandidateProfile, Lead } from "@/types";

interface MarketplaceLeadCardProps {
  lead: Lead;
  candidate: CandidateProfile | undefined;
  eligibility: ClaimEligibilityResult;
  now: Date;
  onViewProfile: (lead: Lead) => void;
}

export function MarketplaceLeadCard({
  lead,
  candidate,
  eligibility,
  now,
  onViewProfile,
}: MarketplaceLeadCardProps) {
  const skills = candidate?.skills ?? [];

  const availabilityBadgeClass =
    eligibility.category === "available"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : eligibility.category === "assigned_self"
        ? "border-blue-200 bg-blue-50 text-blue-700"
        : eligibility.category === "do_not_contact" ||
            eligibility.category === "closed"
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : "border-amber-200 bg-amber-50 text-amber-800";

  return (
    <Card className="flex h-full flex-col border-border bg-white py-5 transition-colors hover:border-primary/40">
      <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight text-foreground">
                  {lead.candidateName}
                </h3>
                <Badge variant="outline" className="text-[11px]">
                  {lead.matchRelevance} Match
                </Badge>
              </div>
              <p className="text-sm font-medium text-muted-foreground">
                {candidate?.currentDesignation ?? lead.candidateTitle} ·{" "}
                {candidate?.currentCompany ?? "Current company"}
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <LeadStatusBadge status={lead.status} />
              <Badge
                variant="outline"
                className={cn("text-[11px]", availabilityBadgeClass)}
              >
                {eligibility.statusTitle}
              </Badge>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" />
              <span>{lead.candidateLocation}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Briefcase className="size-3.5" />
              <span>{candidate?.experienceLabel ?? "Experience verified"}</span>
            </span>
            {candidate?.education && (
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="size-3.5" />
                <span className="truncate">{candidate.education}</span>
              </span>
            )}
          </div>

          <div className="rounded-lg border border-border/80 bg-muted/25 p-2.5 text-xs">
            <p className="font-semibold text-foreground">
              Target Job: {lead.jobTitle} ({lead.clientName})
            </p>
            <p className="mt-1 flex items-start gap-1.5 text-muted-foreground">
              <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <span>{lead.matchReasons[0] ?? lead.lastActivitySummary}</span>
            </p>
          </div>

          {skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {skills.slice(0, 5).map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="font-normal text-foreground"
                >
                  {skill}
                </Badge>
              ))}
              {skills.length > 5 && (
                <Badge variant="outline" className="font-normal text-muted-foreground">
                  +{skills.length - 5}
                </Badge>
              )}
            </div>
          )}

          {eligibility.requiresReconfirmationWarning && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>Profile information requires reconfirmation</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {eligibility.category !== "assigned_self" && (
              <span className="inline-flex items-center gap-1 text-slate-600">
                <Lock className="size-3" />
                <span>Contact hidden</span>
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span>Updated {formatRelativeTime(lead.updatedAt, now)}</span>
          </div>

          <Button
            type="button"
            size="sm"
            variant={eligibility.canClaim ? "default" : "outline"}
            onClick={() => onViewProfile(lead)}
          >
            <Eye className="size-3.5" />
            <span>
              {eligibility.category === "assigned_self"
                ? "Open Workspace"
                : "View Profile"}
            </span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

import {
  ArrowRight,
  Briefcase,
  Calendar,
  MapPin,
  Users,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CompanyAvatar } from "@/features/jobs/components/CompanyAvatar";
import {
  JobPriorityBadge,
  JobStatusBadge,
} from "@/features/jobs/components/JobStatusBadges";
import { buildContextualLink } from "@/lib/routeContext";
import { cn } from "@/lib/utils";
import { formatJobPostedDate } from "@/services/jobService";
import { formatRelativeTime } from "@/services/leadService";
import type { Job, JobLeadMetrics } from "@/types";

interface JobCardProps {
  job: Job;
  metrics: JobLeadMetrics;
}

export function JobCard({ job, metrics }: JobCardProps) {
  const location = useLocation();
  const isClosed = job.status === "CLOSED";
  const isPaused = job.status === "PAUSED";
  const jobLink = buildContextualLink({
    destination: `/partner/jobs/${job.id}`,
    returnTo: `${location.pathname}${location.search}`,
    returnLabel: "Back to Explore Opportunities",
    allowedRole: "partner",
    backKind: "list",
  });

  return (
    <Card
      className={cn(
        "flex h-full flex-col border-border bg-white py-5 transition-colors hover:border-primary/40",
        isClosed && "bg-slate-50/60",
      )}
    >
      <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5">
        <div className="space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <CompanyAvatar
                companyName={job.companyName}
                brandAccent={job.companyBrandAccent}
              />
              <div className="min-w-0 space-y-0.5">
                <Link
                  to={jobLink.to}
                  state={jobLink.state}
                  className="block truncate text-base font-semibold tracking-tight text-foreground hover:text-primary hover:underline"
                >
                  {job.title}
                </Link>
                <p className="truncate text-sm font-medium text-muted-foreground">
                  {job.companyName}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1">
              <JobStatusBadge status={job.status} />
              <JobPriorityBadge priority={job.priority} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5 text-muted-foreground/80" />
              <span>
                {job.location} · {job.workMode}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="size-3.5 text-muted-foreground/80" />
              <span>
                {job.experienceLabel} · {job.employmentType}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {job.compensationRange ? (
              <span className="rounded-md border border-border bg-muted/40 px-2 py-0.5 font-medium text-foreground">
                {job.compensationRange}
              </span>
            ) : (
              <span className="rounded-md border border-dashed border-border px-2 py-0.5 text-muted-foreground">
                Compensation undisclosed
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <Calendar className="size-3.5" />
              <span>
                Posted {formatJobPostedDate(job.postedAt)} (
                {formatRelativeTime(job.postedAt)})
              </span>
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {job.requiredSkills.slice(0, 4).map((skill) => (
              <Badge
                key={skill}
                variant="secondary"
                className="font-normal text-foreground"
              >
                {skill}
              </Badge>
            ))}
            {job.requiredSkills.length > 4 && (
              <Badge variant="outline" className="font-normal text-muted-foreground">
                +{job.requiredSkills.length - 4} more
              </Badge>
            )}
          </div>
        </div>

        <div className="space-y-3 border-t border-border/70 pt-3.5">
          {isPaused && (
            <p className="text-xs font-medium text-amber-800">
              Role paused — new lead claims are temporarily disabled.
            </p>
          )}
          {isClosed && (
            <p className="text-xs font-medium text-muted-foreground">
              Role closed — archived for reference; no new claims or submissions.
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
              <div>
                <span className="font-semibold text-foreground">
                  {metrics.availableLeadsCount}
                </span>{" "}
                <span className="text-muted-foreground">
                  {metrics.availableLeadsCount === 1
                    ? "available lead"
                    : "available leads"}
                </span>
              </div>
              <div className="inline-flex items-center gap-1 text-muted-foreground">
                <Users className="size-3.5" />
                <span>
                  <strong className="font-semibold text-foreground">
                    {metrics.activePartnersCount}
                  </strong>{" "}
                  {metrics.activePartnersCount === 1 ? "partner" : "partners"}{" "}
                  working
                </span>
              </div>
            </div>

            <Button asChild size="sm" variant={job.status === "OPEN" ? "default" : "outline"}>
              <Link to={jobLink.to} state={jobLink.state}>
                <span>View Details</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

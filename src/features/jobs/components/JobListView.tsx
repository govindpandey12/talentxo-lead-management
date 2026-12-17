import { ArrowRight } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CompanyAvatar } from "@/features/jobs/components/CompanyAvatar";
import {
  JobPriorityBadge,
  JobStatusBadge,
} from "@/features/jobs/components/JobStatusBadges";
import { buildContextualLink } from "@/lib/routeContext";
import { formatJobPostedDate } from "@/services/jobService";
import type { Job, JobLeadMetrics } from "@/types";

interface JobListViewProps {
  jobs: Job[];
  metricsByJobId: Record<string, JobLeadMetrics>;
}

export function JobListView({ jobs, metricsByJobId }: JobListViewProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  return (
    <Card className="overflow-hidden border-border bg-white py-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
              <th className="px-4 py-3">Role & Company</th>
              <th className="px-4 py-3">Location & Mode</th>
              <th className="px-4 py-3">Experience & Type</th>
              <th className="px-4 py-3">Compensation</th>
              <th className="px-4 py-3">Status & Priority</th>
              <th className="px-4 py-3">Leads / Partners</th>
              <th className="px-4 py-3">Posted</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {jobs.map((job) => {
              const metrics = metricsByJobId[job.id] ?? {
                availableLeadsCount: 0,
                assignedLeadsCount: 0,
                activeWorkLeadsCount: 0,
                submittedApplicationsCount: 0,
                activePartnersCount: 0,
              };
              const jobLink = buildContextualLink({
                destination: `/partner/jobs/${job.id}`,
                returnTo,
                returnLabel: "Back to Explore Opportunities",
                allowedRole: "partner",
                backKind: "list",
              });

              return (
                <tr key={job.id} className="transition-colors hover:bg-muted/25">
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex items-start gap-3">
                      <CompanyAvatar
                        companyName={job.companyName}
                        brandAccent={job.companyBrandAccent}
                        size="sm"
                      />
                      <div>
                        <Link
                          to={jobLink.to}
                          state={jobLink.state}
                          className="font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {job.title}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {job.companyName}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    <p className="font-medium text-foreground">{job.location}</p>
                    <p className="text-muted-foreground">{job.workMode}</p>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    <p className="font-medium text-foreground">
                      {job.experienceLabel}
                    </p>
                    <p className="text-muted-foreground">{job.employmentType}</p>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    {job.compensationRange ? (
                      <span className="font-medium text-foreground">
                        {job.compensationRange}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Undisclosed</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <JobStatusBadge status={job.status} />
                      <JobPriorityBadge priority={job.priority} />
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs">
                    <p className="font-medium text-foreground">
                      {metrics.availableLeadsCount} available
                    </p>
                    <p className="text-muted-foreground">
                      {metrics.activePartnersCount} active{" "}
                      {metrics.activePartnersCount === 1 ? "partner" : "partners"}
                    </p>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs text-muted-foreground">
                    {formatJobPostedDate(job.postedAt)}
                  </td>

                  <td className="px-4 py-3.5 text-right align-top">
                    <Button asChild size="sm" variant="outline">
                      <Link to={jobLink.to} state={jobLink.state}>
                        <span>View Details</span>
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

import { useEffect, useMemo } from "react";
import { Briefcase, ExternalLink, RotateCcw, Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { HighlightText } from "@/components/common/HighlightText";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  CompanyAvatar,
  JobPriorityBadge,
  JobStatusBadge,
} from "@/features/jobs";
import { buildContextualLink } from "@/lib/routeContext";
import { buildOpsJobMetricsMap } from "@/services/opsService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { JobStatus } from "@/types";

export function OpsJobsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const jobs = useWorkspaceStore((state) => state.jobs);
  const partners = useWorkspaceStore((state) => state.partners);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const activities = useWorkspaceStore((state) => state.activities);
  const followUps = useWorkspaceStore((state) => state.followUps);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const searchQuery = searchParams.get("q") ?? "";
  const statusFilter =
    (searchParams.get("status") as "all" | JobStatus | null) ?? "all";

  const updateJobParams = (patch: {
    q?: string;
    status?: "all" | JobStatus;
  }) => {
    const next = new URLSearchParams(searchParams);
    const nextQ = patch.q !== undefined ? patch.q : searchQuery;
    const nextStatus = patch.status !== undefined ? patch.status : statusFilter;
    if (nextQ) next.set("q", nextQ);
    else next.delete("q");
    if (nextStatus !== "all") next.set("status", nextStatus);
    else next.delete("status");
    setSearchParams(next, { replace: true });
  };

  const setSearchQuery = (q: string) => updateJobParams({ q });
  const setStatusFilter = (status: "all" | JobStatus) =>
    updateJobParams({ status });
  const currentListUrl = `${location.pathname}${location.search}`;

  const metricsMap = useMemo(
    () =>
      buildOpsJobMetricsMap({
        partners,
        jobs,
        candidates,
        leads,
        assignments,
        applications,
        activities,
        followUps,
      }),
    [
      partners,
      jobs,
      candidates,
      leads,
      assignments,
      applications,
      activities,
      followUps,
    ],
  );

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (statusFilter !== "all" && job.status !== statusFilter) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.companyName.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q)
      );
    });
  }, [jobs, searchQuery, statusFilter]);

  const hasFilters = searchQuery !== "" || statusFilter !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Job Management"
        description="Oversee client requisitions, inspect lead distribution, and control OPEN, PAUSED, and CLOSED hiring status."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            <Briefcase className="mr-1.5 size-3.5 text-primary" />
            {jobs.length} Requisitions
          </Badge>
        }
      />

      <Card className="border-border bg-white py-4">
        <CardContent className="flex flex-wrap items-center gap-3 px-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search job title, company, or location..."
              className="h-9 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | JobStatus)}
            aria-label="Filter job status"
            className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="PAUSED">Paused</option>
            <option value="CLOSED">Closed</option>
          </select>

          {hasFilters && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
              }}
              className="gap-1.5"
            >
              <RotateCcw className="size-3.5" />
              <span>Clear</span>
            </Button>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-white py-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1020px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-3">Job Title</th>
                <th className="px-3 py-3">Company</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Employment Type</th>
                <th className="px-3 py-3">Job Status</th>
                <th className="px-3 py-3 text-right">Total Leads</th>
                <th className="px-3 py-3 text-right">Available</th>
                <th className="px-3 py-3 text-right">Assigned</th>
                <th className="px-3 py-3 text-right">Applications</th>
                <th className="px-3 py-3 text-right">Hired</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filteredJobs.map((job) => {
                const m = metricsMap[job.id];
                return (
                  <tr
                    key={job.id}
                    className="transition-colors hover:bg-muted/20"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">
                        <HighlightText text={job.title} query={searchQuery} />
                      </div>
                      <div className="mt-1">
                        <JobPriorityBadge priority={job.priority} />
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <CompanyAvatar
                          companyName={job.companyName}
                          brandAccent={job.companyBrandAccent}
                        />
                        <span className="font-medium text-foreground">
                          <HighlightText
                            text={job.companyName}
                            query={searchQuery}
                          />
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      <HighlightText text={job.location} query={searchQuery} /> ·{" "}
                      {job.workMode}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {job.employmentType}
                    </td>
                    <td className="px-3 py-3">
                      <JobStatusBadge status={job.status} />
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-foreground">
                      {m.totalLeadsCount}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-foreground">
                      {m.availableLeadsCount}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-foreground">
                      {m.assignedLeadsCount}
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-foreground">
                      {m.submittedApplicationsCount}
                    </td>
                    <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                      {m.hiredCount}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(() => {
                        const jobLink = buildContextualLink({
                          destination: `/ops/jobs/${job.id}`,
                          returnTo: currentListUrl,
                          returnLabel: "Back to Job Management",
                          allowedRole: "operations",
                          backKind: "list",
                        });
                        return (
                          <Button asChild size="sm" variant="outline">
                            <Link to={jobLink.to} state={jobLink.state}>
                              <span>Manage</span>
                              <ExternalLink className="size-3.5" />
                            </Link>
                          </Button>
                        );
                      })()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

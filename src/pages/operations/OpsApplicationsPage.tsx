import { useEffect, useMemo } from "react";
import { ClipboardList, ExternalLink, RotateCcw, Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { HighlightText } from "@/components/common/HighlightText";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ApplicationMetricsCards,
  ApplicationStageBadge,
} from "@/features/applications";
import { buildContextualLink } from "@/lib/routeContext";
import {
  calculateApplicationMetrics,
  DEFAULT_APPLICATION_FILTERS,
  filterAndSortApplications,
  hasActiveApplicationFilters,
  isTerminalApplicationStage,
  type ApplicationFilterParams,
  type ApplicationLifecycleFilter,
  type ApplicationSortOption,
} from "@/services/applicationService";
import { formatDateTimeLabel, formatRelativeTime } from "@/services/leadService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { ApplicationStage } from "@/types";

export function OpsApplicationsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const applications = useWorkspaceStore((state) => state.applications);
  const partners = useWorkspaceStore((state) => state.partners);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const filters = useMemo<ApplicationFilterParams>(
    () => ({
      ...DEFAULT_APPLICATION_FILTERS,
      searchQuery: searchParams.get("q") ?? "",
      stage: (searchParams.get("stage") as "all" | ApplicationStage | null) ?? "all",
      lifecycle:
        (searchParams.get("lifecycle") as ApplicationLifecycleFilter | null) ??
        "all",
      partnerFilterId: searchParams.get("partnerId") ?? "all",
      company: searchParams.get("company") ?? "all",
      jobId: searchParams.get("jobId") ?? "all",
      sortBy:
        (searchParams.get("sort") as ApplicationSortOption | null) ??
        "latest_submission",
    }),
    [searchParams],
  );

  const setFilters = (
    updater:
      | ApplicationFilterParams
      | ((prev: ApplicationFilterParams) => ApplicationFilterParams),
  ) => {
    const next = typeof updater === "function" ? updater(filters) : updater;
    const params = new URLSearchParams();
    if (next.searchQuery) params.set("q", next.searchQuery);
    if (next.stage !== "all") params.set("stage", next.stage);
    if (next.lifecycle !== "all") params.set("lifecycle", next.lifecycle);
    if (next.partnerFilterId && next.partnerFilterId !== "all") {
      params.set("partnerId", next.partnerFilterId);
    }
    if (next.company && next.company !== "all") {
      params.set("company", next.company);
    }
    if (next.jobId !== "all") params.set("jobId", next.jobId);
    if (next.sortBy !== "latest_submission") params.set("sort", next.sortBy);
    setSearchParams(params, { replace: true });
  };

  const currentListUrl = `${location.pathname}${location.search}`;
  const now = useMemo(() => new Date(), []);

  const partnersById = useMemo(
    () => Object.fromEntries(partners.map((p) => [p.id, p])),
    [partners],
  );

  const companies = useMemo(
    () =>
      Array.from(new Set(applications.map((a) => a.clientName))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [applications],
  );

  const filteredApplications = useMemo(
    () =>
      filterAndSortApplications({
        applications,
        filters,
        partnerId: "all",
      }),
    [applications, filters],
  );

  const metrics = useMemo(
    () => calculateApplicationMetrics(filteredApplications),
    [filteredApplications],
  );

  const activeFilters = hasActiveApplicationFilters(filters);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Application Management"
        description="Manage all partner-submitted candidate pipelines, review packets, and progress applications through client stages."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {metrics.activeCount} Active · {metrics.totalCount} Shown
          </Badge>
        }
      />

      <ApplicationMetricsCards metrics={metrics} />

      <Card className="border-border bg-white py-4">
        <CardContent className="space-y-3 px-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="relative xl:col-span-2">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) =>
                  setFilters((p) => ({ ...p, searchQuery: e.target.value }))
                }
                placeholder="Search candidate, job title, or company..."
                className="h-9 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <select
              value={filters.stage}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  stage: e.target.value as "all" | ApplicationStage,
                }))
              }
              aria-label="Filter by stage"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Stages</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="INTERVIEW">Interview</option>
              <option value="OFFER">Offer</option>
              <option value="HIRED">Hired</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
            </select>

            <select
              value={filters.lifecycle}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  lifecycle: e.target.value as ApplicationLifecycleFilter,
                }))
              }
              aria-label="Filter by lifecycle"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All (Active & Terminal)</option>
              <option value="active">Active Applications Only</option>
              <option value="terminal">Terminal Outcomes Only</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <select
              value={filters.partnerFilterId ?? "all"}
              onChange={(e) =>
                setFilters((p) => ({ ...p, partnerFilterId: e.target.value }))
              }
              aria-label="Filter by partner"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Talent Partners</option>
              {partners.map((partner) => (
                <option key={partner.id} value={partner.id}>
                  {partner.name}
                </option>
              ))}
            </select>

            <select
              value={filters.company ?? "all"}
              onChange={(e) =>
                setFilters((p) => ({ ...p, company: e.target.value }))
              }
              aria-label="Filter by company"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Companies</option>
              {companies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={filters.jobId}
              onChange={(e) =>
                setFilters((p) => ({ ...p, jobId: e.target.value }))
              }
              aria-label="Filter by job"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Jobs</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title} ({job.companyName})
                </option>
              ))}
            </select>

            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  sortBy: e.target.value as ApplicationSortOption,
                }))
              }
              aria-label="Sort applications"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="latest_submission">Sort: Latest Submission</option>
              <option value="latest_update">Sort: Latest Update</option>
            </select>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
            <span className="text-muted-foreground">
              Showing {filteredApplications.length} of {applications.length}{" "}
              applications
            </span>
            {activeFilters && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setFilters(DEFAULT_APPLICATION_FILTERS)}
                className="gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>Clear filters</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {filteredApplications.length === 0 ? (
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <ClipboardList className="size-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              No applications match these filters
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border bg-white py-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-3 py-3">Job</th>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Talent Partner</th>
                  <th className="px-3 py-3">Submitted</th>
                  <th className="px-3 py-3">Current Stage</th>
                  <th className="px-3 py-3">Last Updated</th>
                  <th className="px-3 py-3">Outcome</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredApplications.map((app) => {
                  const terminal = isTerminalApplicationStage(app.stage);
                  const partner = partnersById[app.partnerId];
                  return (
                    <tr
                      key={app.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3 font-semibold text-foreground">
                        <HighlightText
                          text={app.candidateName}
                          query={filters.searchQuery}
                        />
                      </td>
                      <td className="px-3 py-3 font-medium text-foreground">
                        <HighlightText
                          text={app.jobTitle}
                          query={filters.searchQuery}
                        />
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        <HighlightText
                          text={app.clientName}
                          query={filters.searchQuery}
                        />
                      </td>
                      <td className="px-3 py-3">
                        {partner ? (
                          (() => {
                            const partnerLink = buildContextualLink({
                              destination: `/ops/partners/${partner.id}`,
                              returnTo: currentListUrl,
                              returnLabel: "Back to Application Management",
                              allowedRole: "operations",
                              backKind: "list",
                            });
                            return (
                              <Link
                                to={partnerLink.to}
                                state={partnerLink.state}
                                className="font-medium text-primary hover:underline"
                              >
                                {partner.name}
                              </Link>
                            );
                          })()
                        ) : (
                          app.partnerId
                        )}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {formatDateTimeLabel(app.submittedAt)}
                      </td>
                      <td className="px-3 py-3">
                        <ApplicationStageBadge stage={app.stage} />
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {formatRelativeTime(app.updatedAt, now)}
                      </td>
                      <td className="px-3 py-3">
                        {terminal ? (
                          <Badge variant="secondary">
                            {app.terminalOutcome ?? app.stage}
                          </Badge>
                        ) : (
                          <span className="font-medium text-emerald-700">
                            Active Pipeline
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {(() => {
                          const appLink = buildContextualLink({
                            destination: `/ops/applications/${app.id}`,
                            returnTo: currentListUrl,
                            returnLabel: "Back to Application Management",
                            allowedRole: "operations",
                            backKind: "list",
                          });
                          return (
                            <Button asChild size="sm" variant="outline">
                              <Link to={appLink.to} state={appLink.state}>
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
      )}
    </div>
  );
}

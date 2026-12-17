import { useEffect, useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RotateCcw,
  Search,
  Users,
} from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { HighlightText } from "@/components/common/HighlightText";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import {
  formatDateTimeLabel,
  formatRelativeTime,
  getFirstOutreachDeadline,
  isFirstOutreachApproaching,
  isFirstOutreachOverdue,
} from "@/services/leadService";
import {
  ASSIGNMENT_STATUS_META,
  getActiveAssignmentForLead,
} from "@/services/leadWorkflowService";
import {
  DEFAULT_OPS_LEAD_FILTERS,
  filterAndSortOpsLeads,
  type OpsLeadFilterParams,
} from "@/services/opsService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type {
  AssignmentStatus,
  CandidateProfile,
  LeadStatus,
} from "@/types";

const PAGE_SIZE = 15;

export function OpsLeadsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const partners = useWorkspaceStore((state) => state.partners);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const filters = useMemo<OpsLeadFilterParams>(
    () => ({
      ...DEFAULT_OPS_LEAD_FILTERS,
      searchQuery: searchParams.get("q") ?? "",
      status: (searchParams.get("status") as LeadStatus | null) ?? "all",
      partnerId: searchParams.get("partnerId") ?? "all",
      jobId: searchParams.get("jobId") ?? "all",
      company: searchParams.get("company") ?? "all",
      assignmentStatus:
        (searchParams.get("asgStatus") as OpsLeadFilterParams["assignmentStatus"]) ??
        "all",
      overdueOnly: searchParams.get("overdue") === "1",
      sortBy:
        (searchParams.get("sort") as OpsLeadFilterParams["sortBy"]) ??
        "latest_activity",
    }),
    [searchParams],
  );

  const setFilters = (
    updater:
      | OpsLeadFilterParams
      | ((prev: OpsLeadFilterParams) => OpsLeadFilterParams),
  ) => {
    const nextFilters =
      typeof updater === "function" ? updater(filters) : updater;
    const nextParams = new URLSearchParams();
    if (nextFilters.searchQuery) nextParams.set("q", nextFilters.searchQuery);
    if (nextFilters.status !== "all") nextParams.set("status", nextFilters.status);
    if (nextFilters.partnerId !== "all")
      nextParams.set("partnerId", nextFilters.partnerId);
    if (nextFilters.jobId !== "all") nextParams.set("jobId", nextFilters.jobId);
    if (nextFilters.company !== "all")
      nextParams.set("company", nextFilters.company);
    if (nextFilters.assignmentStatus !== "all")
      nextParams.set("asgStatus", nextFilters.assignmentStatus);
    if (nextFilters.overdueOnly) nextParams.set("overdue", "1");
    if (nextFilters.sortBy !== "latest_activity")
      nextParams.set("sort", nextFilters.sortBy);
    setSearchParams(nextParams, { replace: true });
  };

  const page = useMemo(() => {
    const raw = Number.parseInt(searchParams.get("page") ?? "1", 10);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }, [searchParams]);

  const setPage = (updater: number | ((prev: number) => number)) => {
    const nextPage = typeof updater === "function" ? updater(page) : updater;
    const clamped = Math.max(1, nextPage);
    const nextParams = new URLSearchParams(searchParams);
    if (clamped <= 1) {
      nextParams.delete("page");
    } else {
      nextParams.set("page", String(clamped));
    }
    setSearchParams(nextParams, { replace: true });
  };

  const now = useMemo(() => new Date(), []);

  const candidatesById = useMemo(() => {
    const map: Record<string, CandidateProfile> = {};
    for (const c of candidates) map[c.id] = c;
    return map;
  }, [candidates]);

  const partnersById = useMemo(
    () => Object.fromEntries(partners.map((p) => [p.id, p])),
    [partners],
  );

  const companies = useMemo(
    () =>
      Array.from(new Set(jobs.map((j) => j.companyName))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [jobs],
  );

  const filteredLeads = useMemo(
    () =>
      filterAndSortOpsLeads({
        leads,
        assignments,
        candidatesById,
        filters,
        now,
      }),
    [leads, assignments, candidatesById, filters, now],
  );

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLeads = filteredLeads.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const hasActiveFilters =
    filters.searchQuery !== "" ||
    filters.status !== "all" ||
    filters.jobId !== "all" ||
    filters.company !== "all" ||
    filters.partnerId !== "all" ||
    filters.assignmentStatus !== "all" ||
    filters.overdueOnly ||
    filters.sortBy !== "latest_activity";

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const currentListUrl = `${location.pathname}${location.search}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lead Inventory"
        description="Inspect every candidate-job lead across all Talent Partners, unassigned pool records, SLA states, and profile freshness."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {filteredLeads.length} of {leads.length} Leads
          </Badge>
        }
        actions={
          <Button asChild size="sm" variant="outline">
            <Link to="/ops/assignments">Open Assignment Monitor</Link>
          </Button>
        }
      />

      {/* Filter Bar */}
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
                placeholder="Search candidate, company, job, or skill..."
                aria-label="Search leads"
                className="h-9 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <select
              value={filters.status}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  status: e.target.value as OpsLeadFilterParams["status"],
                }))
              }
              aria-label="Filter by lead status"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Lead Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="CLAIMED">Claimed</option>
              <option value="CONTACTED">Contacted</option>
              <option value="INTERESTED">Interested</option>
              <option value="QUALIFIED">Qualified</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="CLOSED">Closed</option>
            </select>

            <select
              value={filters.partnerId}
              onChange={(e) =>
                setFilters((p) => ({ ...p, partnerId: e.target.value }))
              }
              aria-label="Filter by assigned partner"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Partners & Unassigned</option>
              <option value="unassigned">Unassigned Only</option>
              {partners.map((partner) => (
                <option key={partner.id} value={partner.id}>
                  {partner.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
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
              value={filters.company}
              onChange={(e) =>
                setFilters((p) => ({ ...p, company: e.target.value }))
              }
              aria-label="Filter by company"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Companies</option>
              {companies.map((company) => (
                <option key={company} value={company}>
                  {company}
                </option>
              ))}
            </select>

            <select
              value={filters.assignmentStatus}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  assignmentStatus: e.target.value as
                    | "all"
                    | AssignmentStatus
                    | "unassigned",
                }))
              }
              aria-label="Filter by assignment status"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="all">All Assignment Statuses</option>
              <option value="ACTIVE">Active Ownership</option>
              <option value="COMPLETED">Completed</option>
              <option value="RELEASED">Released</option>
              <option value="EXPIRED">Expired</option>
              <option value="REVOKED">Revoked</option>
              <option value="unassigned">No Assignment Record</option>
            </select>

            <select
              value={filters.sortBy}
              onChange={(e) =>
                setFilters((p) => ({
                  ...p,
                  sortBy: e.target.value as OpsLeadFilterParams["sortBy"],
                }))
              }
              aria-label="Sort leads"
              className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
            >
              <option value="latest_activity">Sort: Latest Activity</option>
              <option value="newest_created">Sort: Newest Assigned/Updated</option>
              <option value="oldest_created">Sort: Oldest Assigned/Updated</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={filters.overdueOnly}
                  onChange={(e) =>
                    setFilters((p) => ({ ...p, overdueOnly: e.target.checked }))
                  }
                  className="size-4 rounded border-input accent-primary"
                />
                <span>24h First Outreach SLA Overdue Only</span>
              </label>

              <span className="text-muted-foreground">
                Showing {filteredLeads.length} leads
              </span>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>Clear filters</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {filteredLeads.length === 0 ? (
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Users className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No leads match these operational filters
              </p>
              <p className="text-xs text-muted-foreground">
                Try clearing filters or broadening your search query.
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
              >
                Clear filters
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border bg-white py-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-3 py-3">Job</th>
                  <th className="px-3 py-3">Company</th>
                  <th className="px-3 py-3">Lead Status</th>
                  <th className="px-3 py-3">Assigned Partner</th>
                  <th className="px-3 py-3">Assignment</th>
                  <th className="px-3 py-3">Created / Assigned</th>
                  <th className="px-3 py-3">Last Activity</th>
                  <th className="px-3 py-3">First Outreach SLA</th>
                  <th className="px-3 py-3">Profile Freshness</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {pagedLeads.map((lead) => {
                  const candidate = candidatesById[lead.candidateId];
                  const activeAsg = getActiveAssignmentForLead(
                    assignments,
                    lead.id,
                  );
                  const latestAsg = [...assignments]
                    .filter((a) => a.leadId === lead.id)
                    .sort(
                      (a, b) =>
                        new Date(b.assignedAt).getTime() -
                        new Date(a.assignedAt).getTime(),
                    )[0];
                  const effectiveAsg = activeAsg ?? latestAsg;
                  const partner = lead.partnerId
                    ? partnersById[lead.partnerId]
                    : undefined;

                  const overdue = isFirstOutreachOverdue(lead, now);
                  const approaching = isFirstOutreachApproaching(lead, now);
                  const deadline = getFirstOutreachDeadline(lead);

                  return (
                    <tr
                      key={lead.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">
                          <HighlightText
                            text={lead.candidateName}
                            query={filters.searchQuery}
                          />
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          <HighlightText
                            text={lead.candidateTitle}
                            query={filters.searchQuery}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3 font-medium text-foreground">
                        <HighlightText
                          text={lead.jobTitle}
                          query={filters.searchQuery}
                        />
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        <HighlightText
                          text={lead.clientName}
                          query={filters.searchQuery}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <LeadStatusBadge status={lead.status} />
                      </td>
                      <td className="px-3 py-3 text-foreground">
                        {partner ? (
                          (() => {
                            const partnerLink = buildContextualLink({
                              destination: `/ops/partners/${partner.id}`,
                              returnTo: currentListUrl,
                              returnLabel: "Back to Lead Inventory",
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
                          <span className="text-muted-foreground">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {effectiveAsg ? (
                          <Badge
                            variant="outline"
                            className={
                              ASSIGNMENT_STATUS_META[effectiveAsg.status]
                                .badgeClass
                            }
                          >
                            {ASSIGNMENT_STATUS_META[effectiveAsg.status].label}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">None</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {lead.assignedAt
                          ? formatDateTimeLabel(lead.assignedAt)
                          : formatDateTimeLabel(lead.updatedAt)}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {lead.lastActivityAt
                          ? formatRelativeTime(lead.lastActivityAt, now)
                          : "—"}
                      </td>
                      <td className="px-3 py-3">
                        {lead.firstMeaningfulActivityAt ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="size-3.5" />
                            <span>Met</span>
                          </span>
                        ) : overdue ? (
                          <Badge
                            variant="outline"
                            className="border-rose-200 bg-rose-50 text-rose-700"
                          >
                            Breached
                          </Badge>
                        ) : approaching ? (
                          <Badge
                            variant="outline"
                            className="border-amber-200 bg-amber-50 text-amber-800"
                          >
                            Due Soon
                          </Badge>
                        ) : deadline && lead.partnerId ? (
                          <span className="text-muted-foreground">
                            Due {formatRelativeTime(deadline.toISOString(), now)}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-muted-foreground">
                            {candidate?.freshnessLabel ?? "Unknown"}
                          </span>
                          {(candidate?.requiresReconfirmation ||
                            candidate?.isProfileIncomplete) && (
                            <AlertTriangle className="size-3.5 text-amber-600" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {(() => {
                          const inspectLink = buildContextualLink({
                            destination: `/ops/leads/${lead.id}`,
                            returnTo: currentListUrl,
                            returnLabel: "Back to Lead Inventory",
                            allowedRole: "operations",
                            backKind: "list",
                          });
                          return (
                            <Button asChild size="sm" variant="outline">
                              <Link
                                to={inspectLink.to}
                                state={inspectLink.state}
                              >
                                <span>Inspect</span>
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

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
              <span className="text-muted-foreground">
                Page {safePage} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Prev</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

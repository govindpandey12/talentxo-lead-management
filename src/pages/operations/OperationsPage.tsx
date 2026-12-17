import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ClockAlert,
  ShieldAlert,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import { APPLICATION_STAGE_META } from "@/services/applicationService";
import { LEAD_STATUS_META } from "@/services/leadService";
import { ASSIGNMENT_STATUS_META } from "@/services/leadWorkflowService";
import {
  buildOpsAttentionQueue,
  buildPartnerWorkloadSummaries,
  calculateOpsOverviewMetrics,
  type OpsAttentionSeverity,
} from "@/services/opsService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type {
  ApplicationStage,
  AssignmentStatus,
  LeadStatus,
} from "@/types";

const LEAD_STATUS_ORDER: LeadStatus[] = [
  "AVAILABLE",
  "CLAIMED",
  "CONTACTED",
  "INTERESTED",
  "QUALIFIED",
  "SUBMITTED",
  "CLOSED",
];

const APP_STAGE_ORDER: ApplicationStage[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

const ASSIGNMENT_STATUS_ORDER: AssignmentStatus[] = [
  "ACTIVE",
  "COMPLETED",
  "RELEASED",
  "EXPIRED",
  "REVOKED",
];

export function OperationsPage() {
  const partners = useWorkspaceStore((state) => state.partners);
  const jobs = useWorkspaceStore((state) => state.jobs);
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

  const [attentionFilter, setAttentionFilter] = useState<
    "all" | OpsAttentionSeverity
  >("all");
  const now = useMemo(() => new Date(), []);

  const slice = useMemo(
    () => ({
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

  const metrics = useMemo(
    () => calculateOpsOverviewMetrics(slice, now),
    [slice, now],
  );
  const attentionQueue = useMemo(
    () => buildOpsAttentionQueue(slice, now),
    [slice, now],
  );
  const partnerWorkloads = useMemo(
    () => buildPartnerWorkloadSummaries(slice, now),
    [slice, now],
  );

  const filteredAttention = useMemo(() => {
    if (attentionFilter === "all") return attentionQueue;
    return attentionQueue.filter((item) => item.severity === attentionFilter);
  }, [attentionQueue, attentionFilter]);

  const violationCount = attentionQueue.filter(
    (item) => item.severity === "violation",
  ).length;
  const warningCount = attentionQueue.filter(
    (item) => item.severity === "warning",
  ).length;

  const summaryGroups = [
    {
      heading: "Lead Inventory & Distribution",
      cards: [
        {
          label: "Total Candidates",
          value: metrics.totalCandidates,
          hint: "Unique profiles across workspace",
          to: "/ops/leads",
        },
        {
          label: "Total Leads",
          value: metrics.totalLeads,
          hint: "Job-specific candidate opportunities",
          to: "/ops/leads",
        },
        {
          label: "Available Leads",
          value: metrics.availableLeads,
          hint: "OPEN jobs · not DNC · no active app",
          to: "/ops/leads?status=AVAILABLE",
        },
        {
          label: "Assigned Leads",
          value: metrics.assignedLeads,
          hint: "Active owned leads across partners",
          to: "/ops/leads",
        },
      ],
    },
    {
      heading: "Ownership & SLA Health",
      cards: [
        {
          label: "Leads Requiring Attention",
          value: metrics.leadsRequiringAttention,
          hint: `${violationCount} violations · ${warningCount} warnings`,
          to: "/ops/leads",
        },
        {
          label: "First Outreach SLA Breaches",
          value: metrics.firstOutreachSlaBreaches,
          hint: ">24h without outreach (ownership retained)",
          to: "/ops/assignments",
        },
        {
          label: "Assignments Expiring Soon",
          value: metrics.expiringAssignments,
          hint: "Within 48h of 7-day deadline",
          to: "/ops/assignments",
        },
        {
          label: "Stored ACTIVE Assignments",
          value: metrics.storedActiveAssignments,
          hint: `${metrics.withinWindowActiveAssignments} within 7d window · ${metrics.timestampExpiredActiveAssignments} past expiry`,
          to: "/ops/assignments",
        },
      ],
    },
    {
      heading: "Application Pipeline",
      cards: [
        {
          label: "Active Applications",
          value: metrics.activeApplications,
          hint: "Excludes HIRED, REJECTED, WITHDRAWN",
          to: "/ops/applications",
        },
        {
          label: "Applications in Interview",
          value: metrics.applicationsInInterview,
          hint: "Current INTERVIEW stage",
          to: "/ops/applications",
        },
        {
          label: "Offers",
          value: metrics.offers,
          hint: "Current OFFER stage",
          to: "/ops/applications",
        },
        {
          label: "Hired Applications",
          value: metrics.hiredApplications,
          hint: "Terminal HIRED placements",
          to: "/ops/applications",
        },
      ],
    },
  ];

  const leadStatusCounts = useMemo(() => {
    const map: Record<LeadStatus, number> = {
      AVAILABLE: 0,
      CLAIMED: 0,
      CONTACTED: 0,
      INTERESTED: 0,
      QUALIFIED: 0,
      SUBMITTED: 0,
      CLOSED: 0,
    };
    for (const l of leads) map[l.status] += 1;
    return map;
  }, [leads]);

  const appStageCounts = useMemo(() => {
    const map: Record<ApplicationStage, number> = {
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      INTERVIEW: 0,
      OFFER: 0,
      HIRED: 0,
      REJECTED: 0,
      WITHDRAWN: 0,
    };
    for (const a of applications) map[a.stage] += 1;
    return map;
  }, [applications]);

  const assignmentStatusCounts = useMemo(() => {
    const map: Record<AssignmentStatus, number> = {
      ACTIVE: 0,
      COMPLETED: 0,
      RELEASED: 0,
      EXPIRED: 0,
      REVOKED: 0,
    };
    for (const a of assignments) map[a.status] += 1;
    return map;
  }, [assignments]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations Overview"
        description="Cross-partner visibility into lead distribution, 24-hour SLA compliance, assignment windows, and client application progression."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {partners.length} Partners · {jobs.length} Jobs ·{" "}
            {metrics.totalApplications} Applications
          </Badge>
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/ops/assignments">Assignment Monitor</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/ops/applications">Manage Applications</Link>
            </Button>
          </div>
        }
      />

      {/* Summary Metrics */}
      <div className="space-y-5">
        {summaryGroups.map((group) => (
          <section key={group.heading} className="space-y-2.5">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {group.heading}
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
              {group.cards.map((card) => (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  <Card className="h-full border-border bg-white py-4 transition-colors group-hover:border-primary/40">
                    <CardContent className="space-y-1.5 px-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-muted-foreground">
                          {card.label}
                        </p>
                        <ArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                      <p className="text-2xl font-semibold tracking-tight text-foreground">
                        {card.value}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {card.hint}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Operational Attention Queue */}
      <Card className="border-border bg-white py-5">
        <CardHeader className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <ClockAlert className="size-4 text-primary" />
              <span>Operational Attention Queue</span>
              <Badge variant="secondary">{filteredAttention.length}</Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Separates policy violations (24h SLA breaches, overdue follow-ups,
              expired ACTIVE windows) from operational warnings (expiring soon,
              &gt;48h inactivity, stale/incomplete profiles, paused/closed role leads).
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all", label: `All (${attentionQueue.length})` },
                { id: "violation", label: `Violations (${violationCount})` },
                { id: "warning", label: `Warnings (${warningCount})` },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.id}
                type="button"
                size="sm"
                variant={attentionFilter === opt.id ? "default" : "outline"}
                onClick={() => setAttentionFilter(opt.id)}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="px-5">
          {filteredAttention.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              No operational attention items match this filter.
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {filteredAttention.slice(0, 12).map((item) => {
                const isViolation = item.severity === "violation";
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={
                            isViolation
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }
                        >
                          {isViolation ? (
                            <ShieldAlert className="mr-1 size-3" />
                          ) : (
                            <AlertTriangle className="mr-1 size-3" />
                          )}
                          {item.badgeLabel}
                        </Badge>
                        <span className="text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {item.detail}
                      </p>
                    </div>

                    <Button
                      asChild
                      size="sm"
                      variant="outline"
                      className="shrink-0"
                    >
                      {/^\/ops\/(leads|applications|jobs|partners)\/[^/?]+/.test(
                        item.targetRoute,
                      ) ? (
                        (() => {
                          const targetLink = buildContextualLink({
                            destination: item.targetRoute,
                            returnTo: "/ops",
                            returnLabel: "Back to Operations Overview",
                            allowedRole: "operations",
                            backKind: "list",
                          });
                          return (
                            <Link to={targetLink.to} state={targetLink.state}>
                              <span>{item.targetLabel}</span>
                              <ArrowRight className="size-3.5" />
                            </Link>
                          );
                        })()
                      ) : (
                        <Link to={item.targetRoute}>
                          <span>{item.targetLabel}</span>
                          <ArrowRight className="size-3.5" />
                        </Link>
                      )}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
          {filteredAttention.length > 12 && (
            <p className="mt-3 text-[11px] text-muted-foreground">
              Showing top 12 prioritized items out of {filteredAttention.length}.
              Inspect full lists in Lead Inventory, Assignment Monitor, and Applications.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Decision Visualizations (Derived Counts Only) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Lead Distribution by Status */}
        <Card className="border-border bg-white py-5">
          <CardHeader className="px-5">
            <CardTitle className="text-base">Lead Distribution by Status</CardTitle>
            <CardDescription className="text-xs">
              Derived from all {metrics.totalLeads} lead records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-5">
            {LEAD_STATUS_ORDER.map((status) => {
              const count = leadStatusCounts[status];
              const pct = metrics.totalLeads
                ? Math.round((count / metrics.totalLeads) * 100)
                : 0;
              return (
                <div key={status} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">
                      {LEAD_STATUS_META[status].label}
                    </span>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Application Distribution by Stage */}
        <Card className="border-border bg-white py-5">
          <CardHeader className="px-5">
            <CardTitle className="text-base">
              Application Pipeline by Stage
            </CardTitle>
            <CardDescription className="text-xs">
              Derived from all {metrics.totalApplications} applications (
              {metrics.activeApplications} active).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-5">
            {APP_STAGE_ORDER.map((stage) => {
              const count = appStageCounts[stage];
              const pct = metrics.totalApplications
                ? Math.round((count / metrics.totalApplications) * 100)
                : 0;
              return (
                <div key={stage} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">
                      {APPLICATION_STAGE_META[stage].label}
                    </span>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Assignment Status Distribution */}
        <Card className="border-border bg-white py-5">
          <CardHeader className="px-5">
            <CardTitle className="text-base">
              Assignment Lifecycle Breakdown
            </CardTitle>
            <CardDescription className="text-xs">
              All {assignments.length} current and historical ownership records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 px-5">
            {ASSIGNMENT_STATUS_ORDER.map((status) => {
              const count = assignmentStatusCounts[status];
              const pct = assignments.length
                ? Math.round((count / assignments.length) * 100)
                : 0;
              return (
                <div key={status} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">
                      {ASSIGNMENT_STATUS_META[status].label}
                    </span>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-slate-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Partner Workload Comparison */}
        <Card className="border-border bg-white py-5">
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-5">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="size-4 text-primary" />
                <span>Partner Workload Comparison</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Active assignments, SLA breaches, and submitted pipeline.
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="outline">
              <Link to="/ops/partners">Directory</Link>
            </Button>
          </CardHeader>
          <CardContent className="px-5">
            <div className="space-y-3">
              {partnerWorkloads.map((row) => {
                const partnerLink = buildContextualLink({
                  destination: `/ops/partners/${row.partner.id}`,
                  returnTo: "/ops",
                  returnLabel: "Back to Operations Overview",
                  allowedRole: "operations",
                  backKind: "list",
                });
                return (
                <Link
                  key={row.partner.id}
                  to={partnerLink.to}
                  state={partnerLink.state}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-xs transition-colors hover:border-primary/40"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {row.partner.name}
                    </p>
                    <p className="text-muted-foreground">
                      {row.partner.region} · {row.applicationsSubmitted} apps (
                      {row.activeApplications} active)
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <Badge variant="outline">
                      {row.activeAssignments} active
                    </Badge>
                    {row.overdueSlaCount > 0 && (
                      <Badge
                        variant="outline"
                        className="border-rose-200 bg-rose-50 text-rose-700"
                      >
                        {row.overdueSlaCount} SLA breach
                      </Badge>
                    )}
                  </div>
                </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

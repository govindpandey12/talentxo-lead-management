import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Search,
  UserPlus,
} from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { HighlightText } from "@/components/common/HighlightText";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  OpsAssignmentActionDialog,
  type OpsAssignmentModalMode,
} from "@/features/operations/components/OpsAssignmentActionDialog";
import { buildContextualLink } from "@/lib/routeContext";
import {
  formatDateTimeLabel,
  formatRelativeTime,
} from "@/services/leadService";
import {
  ASSIGNMENT_STATUS_META,
  isLeadGloballyEligibleForAssignment,
} from "@/services/leadWorkflowService";
import {
  getAssignmentSlaMeta,
  type AssignmentSlaCode,
} from "@/services/opsService";
import { useAppStore } from "@/store/useAppStore";
import { useWorkspaceStore, type ActionFeedback } from "@/store/useWorkspaceStore";
import type { AssignmentStatus, CandidateProfile, Job, Lead } from "@/types";

export function OpsAssignmentsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeRole = useAppStore((state) => state.activeRole);
  const partners = useWorkspaceStore((state) => state.partners);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );
  const assignLeadByOperations = useWorkspaceStore(
    (state) => state.assignLeadByOperations,
  );
  const reassignLeadByOperations = useWorkspaceStore(
    (state) => state.reassignLeadByOperations,
  );
  const releaseLeadByOperations = useWorkspaceStore(
    (state) => state.releaseLeadByOperations,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const searchQuery = searchParams.get("q") ?? "";
  const statusFilter =
    (searchParams.get("status") as "all" | AssignmentStatus | null) ?? "all";
  const slaFilter =
    (searchParams.get("sla") as "all" | AssignmentSlaCode | null) ?? "all";
  const partnerFilter = searchParams.get("partnerId") ?? "all";

  const updateParams = (patch: {
    q?: string;
    status?: "all" | AssignmentStatus;
    sla?: "all" | AssignmentSlaCode;
    partnerId?: string;
  }) => {
    const next = new URLSearchParams(searchParams);
    const nextQ = patch.q !== undefined ? patch.q : searchQuery;
    const nextStatus = patch.status !== undefined ? patch.status : statusFilter;
    const nextSla = patch.sla !== undefined ? patch.sla : slaFilter;
    const nextPartner =
      patch.partnerId !== undefined ? patch.partnerId : partnerFilter;

    if (nextQ) next.set("q", nextQ);
    else next.delete("q");
    if (nextStatus !== "all") next.set("status", nextStatus);
    else next.delete("status");
    if (nextSla !== "all") next.set("sla", nextSla);
    else next.delete("sla");
    if (nextPartner !== "all") next.set("partnerId", nextPartner);
    else next.delete("partnerId");

    setSearchParams(next, { replace: true });
  };

  const setSearchQuery = (q: string) => updateParams({ q });
  const setStatusFilter = (status: "all" | AssignmentStatus) =>
    updateParams({ status });
  const setPartnerFilter = (partnerId: string) => updateParams({ partnerId });
  const currentListUrl = `${location.pathname}${location.search}`;

  const [modalState, setModalState] = useState<{
    mode: OpsAssignmentModalMode;
    lead: Lead | null;
  } | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  const now = useMemo(() => new Date(), []);

  const leadsById = useMemo(
    () => Object.fromEntries(leads.map((l) => [l.id, l])),
    [leads],
  );
  const jobsById = useMemo(() => {
    const m: Record<string, Job> = {};
    for (const j of jobs) m[j.id] = j;
    return m;
  }, [jobs]);
  const candsById = useMemo(() => {
    const m: Record<string, CandidateProfile> = {};
    for (const c of candidates) m[c.id] = c;
    return m;
  }, [candidates]);
  const partnersById = useMemo(
    () => Object.fromEntries(partners.map((p) => [p.id, p])),
    [partners],
  );

  const eligibleUnassignedLeads = useMemo(
    () =>
      leads.filter((lead) =>
        isLeadGloballyEligibleForAssignment({
          lead,
          job: jobsById[lead.jobId],
          candidate: candsById[lead.candidateId],
          assignments,
          applications,
        }),
      ),
    [leads, jobsById, candsById, assignments, applications],
  );

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...assignments]
      .map((asg) => {
        const lead = leadsById[asg.leadId];
        const sla = getAssignmentSlaMeta(asg, lead, now);
        const partner = partnersById[asg.partnerId];
        return { asg, lead, sla, partner };
      })
      .filter(({ asg, lead, sla, partner }) => {
        if (statusFilter !== "all" && asg.status !== statusFilter) {
          return false;
        }
        if (slaFilter !== "all" && sla.code !== slaFilter) {
          return false;
        }
        if (partnerFilter !== "all" && asg.partnerId !== partnerFilter) {
          return false;
        }
        if (!q) return true;
        return (
          (lead?.candidateName.toLowerCase().includes(q) ?? false) ||
          (lead?.jobTitle.toLowerCase().includes(q) ?? false) ||
          (lead?.clientName.toLowerCase().includes(q) ?? false) ||
          (partner?.name.toLowerCase().includes(q) ?? false) ||
          asg.id.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          new Date(b.asg.assignedAt).getTime() -
          new Date(a.asg.assignedAt).getTime(),
      );
  }, [
    assignments,
    leadsById,
    partnersById,
    searchQuery,
    statusFilter,
    slaFilter,
    partnerFilter,
    now,
  ]);

  const activeRows = assignments.filter((a) => a.status === "ACTIVE");
  const withinWindowCount = activeRows.filter(
    (a) => new Date(a.expiresAt).getTime() > now.getTime(),
  ).length;
  const expiredWhileActiveCount = activeRows.filter(
    (a) => new Date(a.expiresAt).getTime() <= now.getTime(),
  ).length;
  const breachedCount = assignments.filter(
    (a) => getAssignmentSlaMeta(a, leadsById[a.leadId], now).isSlaBreached,
  ).length;
  const expiringSoonCount = assignments.filter(
    (a) => getAssignmentSlaMeta(a, leadsById[a.leadId], now).code === "expiring_soon",
  ).length;

  const hasFilters =
    searchQuery !== "" ||
    statusFilter !== "all" ||
    slaFilter !== "all" ||
    partnerFilter !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignment Monitor"
        description="Monitor every current and historical 7-day ownership window, audit 24-hour first outreach SLAs, and execute manual assignments, reassignments, or releases."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {activeRows.length} Stored ACTIVE ({withinWindowCount} within 7d ·{" "}
            {expiredWhileActiveCount} past expiry)
          </Badge>
        }
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => setModalState({ mode: "assign", lead: null })}
            className="gap-1.5"
          >
            <UserPlus className="size-4" />
            <span>
              Assign Available Lead ({eligibleUnassignedLeads.length})
            </span>
          </Button>
        }
      />

      {feedback && (
        <div
          role="status"
          className={
            feedback.ok
              ? "flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              : "flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          }
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="font-medium">{feedback.message}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setFeedback(null)}
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* Quick SLA Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={slaFilter === "all" && statusFilter === "all" ? "default" : "outline"}
          onClick={() => {
            updateParams({ status: "all", sla: "all" });
          }}
        >
          All Records ({assignments.length})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={statusFilter === "ACTIVE" && slaFilter === "all" ? "default" : "outline"}
          onClick={() => {
            updateParams({ status: "ACTIVE", sla: "all" });
          }}
        >
          Active Ownership ({activeRows.length})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={slaFilter === "sla_breached" ? "default" : "outline"}
          onClick={() => {
            updateParams({ status: "ACTIVE", sla: "sla_breached" });
          }}
        >
          24h SLA Breached ({breachedCount})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={slaFilter === "expiring_soon" ? "default" : "outline"}
          onClick={() => {
            updateParams({ status: "ACTIVE", sla: "expiring_soon" });
          }}
        >
          Expiring &lt;48h ({expiringSoonCount})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={slaFilter === "timestamp_expired" ? "default" : "outline"}
          onClick={() => {
            updateParams({ status: "ACTIVE", sla: "timestamp_expired" });
          }}
        >
          Past 7d Expiry Retained ({expiredWhileActiveCount})
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="border-border bg-white py-4">
        <CardContent className="grid grid-cols-1 gap-3 px-4 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate, job, company, partner, or assignment ID..."
              className="h-9 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | AssignmentStatus)
            }
            aria-label="Filter assignment status"
            className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active Ownership</option>
            <option value="COMPLETED">Completed</option>
            <option value="RELEASED">Released</option>
            <option value="EXPIRED">Expired</option>
            <option value="REVOKED">Revoked</option>
          </select>

          <select
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            aria-label="Filter assigned partner"
            className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
          >
            <option value="all">All Partners</option>
            {partners.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {hasFilters && (
            <div className="flex items-center justify-between md:col-span-4 text-xs">
              <span className="text-muted-foreground">
                Showing {rows.length} of {assignments.length} assignments
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearchParams({}, { replace: true });
                }}
              >
                Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-white py-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-3">Lead</th>
                <th className="px-3 py-3">Candidate</th>
                <th className="px-3 py-3">Job</th>
                <th className="px-3 py-3">Assigned Partner</th>
                <th className="px-3 py-3">Assigned Date</th>
                <th className="px-3 py-3">First Activity SLA</th>
                <th className="px-3 py-3">First Activity Recorded</th>
                <th className="px-3 py-3">7d Expiry</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">SLA Condition</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    No assignments match the selected filters.
                  </td>
                </tr>
              ) : (
                rows.map(({ asg, lead, sla, partner }) => {
                  const canMutate =
                    asg.status === "ACTIVE" &&
                    lead &&
                    lead.status !== "SUBMITTED" &&
                    lead.status !== "CLOSED";
                  return (
                    <tr
                      key={asg.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground">
                        {(() => {
                          const leadLink = buildContextualLink({
                            destination: `/ops/leads/${asg.leadId}`,
                            returnTo: currentListUrl,
                            returnLabel: "Back to Assignment Monitor",
                            allowedRole: "operations",
                            backKind: "list",
                          });
                          return (
                            <Link
                              to={leadLink.to}
                              state={leadLink.state}
                              className="text-primary hover:underline"
                            >
                              <HighlightText text={asg.leadId} query={searchQuery} />
                            </Link>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-3 font-semibold text-foreground">
                        <HighlightText
                          text={lead?.candidateName ?? asg.candidateId}
                          query={searchQuery}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-foreground">
                          <HighlightText
                            text={lead?.jobTitle ?? asg.jobId}
                            query={searchQuery}
                          />
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          <HighlightText
                            text={lead?.clientName ?? ""}
                            query={searchQuery}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        {partner ? (
                          (() => {
                            const partnerLink = buildContextualLink({
                              destination: `/ops/partners/${partner.id}`,
                              returnTo: currentListUrl,
                              returnLabel: "Back to Assignment Monitor",
                              allowedRole: "operations",
                              backKind: "list",
                            });
                            return (
                              <Link
                                to={partnerLink.to}
                                state={partnerLink.state}
                                className="font-medium text-primary hover:underline"
                              >
                                <HighlightText
                                  text={partner.name}
                                  query={searchQuery}
                                />
                              </Link>
                            );
                          })()
                        ) : (
                          asg.partnerId
                        )}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {formatDateTimeLabel(asg.assignedAt)}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {formatDateTimeLabel(asg.firstActivityDeadlineAt)}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {asg.firstMeaningfulActivityAt
                          ? formatDateTimeLabel(asg.firstMeaningfulActivityAt)
                          : "—"}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        <div>{formatDateTimeLabel(asg.expiresAt)}</div>
                        <div className="text-[11px]">
                          {formatRelativeTime(asg.expiresAt, now)}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant="outline"
                          className={ASSIGNMENT_STATUS_META[asg.status].badgeClass}
                        >
                          {ASSIGNMENT_STATUS_META[asg.status].label}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="outline" className={sla.badgeClass}>
                          {sla.label}
                        </Badge>
                        {asg.reasonNote && (
                          <p className="mt-1 max-w-[200px] truncate text-[11px] text-muted-foreground">
                            {asg.reasonNote}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {canMutate && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setModalState({ mode: "reassign", lead })
                                }
                                title="Reassign lead"
                              >
                                <ArrowLeftRight className="size-3.5" />
                                <span>Reassign</span>
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setModalState({ mode: "release", lead })
                                }
                                title="Release assignment"
                              >
                                <RotateCcw className="size-3.5" />
                              </Button>
                            </>
                          )}
                          {(() => {
                            const inspectLink = buildContextualLink({
                              destination: `/ops/leads/${asg.leadId}`,
                              returnTo: currentListUrl,
                              returnLabel: "Back to Assignment Monitor",
                              allowedRole: "operations",
                              backKind: "list",
                            });
                            return (
                              <Button asChild size="sm" variant="ghost">
                                <Link to={inspectLink.to} state={inspectLink.state}>
                                  <ExternalLink className="size-3.5" />
                                </Link>
                              </Button>
                            );
                          })()}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {modalState && (
        <OpsAssignmentActionDialog
          open
          mode={modalState.mode}
          lead={modalState.lead}
          eligibleLeads={eligibleUnassignedLeads}
          candidate={
            modalState.lead ? candsById[modalState.lead.candidateId] : undefined
          }
          job={modalState.lead ? jobsById[modalState.lead.jobId] : undefined}
          partners={partners}
          onClose={() => setModalState(null)}
          onAssign={(params) =>
            assignLeadByOperations({ ...params, actorRole: activeRole })
          }
          onReassign={(params) =>
            reassignLeadByOperations({ ...params, actorRole: activeRole })
          }
          onRelease={(params) =>
            releaseLeadByOperations({ ...params, actorRole: activeRole })
          }
          onSuccess={setFeedback}
        />
      )}
    </div>
  );
}

import { useEffect, useMemo } from "react";
import { History, RotateCcw, Search } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { HighlightText } from "@/components/common/HighlightText";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { buildContextualLink } from "@/lib/routeContext";
import { formatDateTimeLabel, formatRelativeTime } from "@/services/leadService";
import {
  DEFAULT_OPS_AUDIT_FILTERS,
  filterAndSortOpsAuditEvents,
  inferAuditActorRole,
  type OpsAuditFilterParams,
} from "@/services/opsService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { PartnerActivity, PartnerActivityType, UserRole } from "@/types";

const EVENT_LABELS: Record<PartnerActivityType, string> = {
  lead_claimed: "Lead Claimed",
  lead_assigned: "Lead Assigned (Ops)",
  lead_reassigned: "Lead Reassigned (Ops)",
  outreach: "Outreach Logged",
  candidate_response: "Candidate Response",
  status_change: "Lead Status Changed",
  qualification: "Lead Qualified",
  application_submitted: "Application Submitted",
  application_stage_updated: "Application Stage Updated",
  partner_note_added: "Partner Note Added",
  ops_note_added: "Operations Note Added",
  follow_up_scheduled: "Follow-up Scheduled",
  lead_released: "Lead Released (Partner)",
  assignment_released: "Assignment Released (Ops)",
  assignment_expired: "Assignment Expired",
  lead_closed: "Lead Closed",
  job_status_changed: "Job Status Changed",
};

function getRelatedRecordRoute(act: PartnerActivity): {
  to: string;
  label: string;
} | null {
  if (act.applicationId) {
    return {
      to: `/ops/applications/${act.applicationId}`,
      label: `${act.candidateName} · App ${act.applicationId}`,
    };
  }
  if (act.leadId) {
    return {
      to: `/ops/leads/${act.leadId}`,
      label: `${act.candidateName} · ${act.jobTitle}`,
    };
  }
  if (act.jobId) {
    return {
      to: `/ops/jobs/${act.jobId}`,
      label: `${act.jobTitle} (${act.clientName})`,
    };
  }
  return null;
}

export function OpsAuditPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const activities = useWorkspaceStore((state) => state.activities);
  const partners = useWorkspaceStore((state) => state.partners);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const filters = useMemo<OpsAuditFilterParams>(
    () => ({
      ...DEFAULT_OPS_AUDIT_FILTERS,
      searchQuery: searchParams.get("q") ?? "",
      eventType:
        (searchParams.get("event") as "all" | PartnerActivityType | null) ??
        "all",
      actorRole:
        (searchParams.get("role") as "all" | UserRole | null) ?? "all",
      partnerId: searchParams.get("partnerId") ?? "all",
    }),
    [searchParams],
  );

  const setFilters = (
    updater:
      | OpsAuditFilterParams
      | ((prev: OpsAuditFilterParams) => OpsAuditFilterParams),
  ) => {
    const next = typeof updater === "function" ? updater(filters) : updater;
    const params = new URLSearchParams();
    if (next.searchQuery) params.set("q", next.searchQuery);
    if (next.eventType !== "all") params.set("event", next.eventType);
    if (next.actorRole !== "all") params.set("role", next.actorRole);
    if (next.partnerId !== "all") params.set("partnerId", next.partnerId);
    setSearchParams(params, { replace: true });
  };

  const currentListUrl = `${location.pathname}${location.search}`;
  const now = useMemo(() => new Date(), []);

  const partnersById = useMemo(
    () => Object.fromEntries(partners.map((p) => [p.id, p])),
    [partners],
  );

  const filteredEvents = useMemo(
    () => filterAndSortOpsAuditEvents({ activities, filters }),
    [activities, filters],
  );

  const hasFilters =
    filters.searchQuery !== "" ||
    filters.eventType !== "all" ||
    filters.actorRole !== "all" ||
    filters.partnerId !== "all";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Trail"
        description="Chronological audit log derived strictly from workspace lead, assignment, application, and job events."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            <History className="mr-1.5 size-3.5 text-primary" />
            {filteredEvents.length} Events
          </Badge>
        }
      />

      <Card className="border-border bg-white py-4">
        <CardContent className="grid grid-cols-1 gap-3 px-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={filters.searchQuery}
              onChange={(e) =>
                setFilters((p) => ({ ...p, searchQuery: e.target.value }))
              }
              placeholder="Search actor, candidate, job, reason, or summary..."
              className="h-9 w-full rounded-md border border-input bg-white pr-3 pl-9 text-sm focus:border-primary focus:outline-none"
            />
          </div>

          <select
            value={filters.eventType}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                eventType: e.target.value as "all" | PartnerActivityType,
              }))
            }
            aria-label="Filter event type"
            className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
          >
            <option value="all">All Event Types</option>
            {Object.entries(EVENT_LABELS).map(([type, label]) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={filters.actorRole}
            onChange={(e) =>
              setFilters((p) => ({
                ...p,
                actorRole: e.target.value as "all" | UserRole,
              }))
            }
            aria-label="Filter actor role"
            className="h-9 rounded-md border border-input bg-white px-2.5 text-sm focus:border-primary focus:outline-none"
          >
            <option value="all">All Actor Roles</option>
            <option value="operations">Operations</option>
            <option value="partner">Talent Partner</option>
          </select>

          <select
            value={filters.partnerId}
            onChange={(e) =>
              setFilters((p) => ({ ...p, partnerId: e.target.value }))
            }
            aria-label="Filter partner"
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
            <div className="flex items-center justify-between md:col-span-2 xl:col-span-5 text-xs">
              <span className="text-muted-foreground">
                Showing {filteredEvents.length} of {activities.length} recorded
                events
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setFilters(DEFAULT_OPS_AUDIT_FILTERS)}
                className="gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>Clear filters</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-white py-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-3 py-3">Actor</th>
                <th className="px-3 py-3">Action</th>
                <th className="px-3 py-3">Related Record</th>
                <th className="px-3 py-3">Previous Value</th>
                <th className="px-3 py-3">New Value</th>
                <th className="px-4 py-3">Reason / Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {filteredEvents.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-10 text-center text-muted-foreground"
                  >
                    No audit events match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredEvents.map((act) => {
                  const role = inferAuditActorRole(act);
                  const actor =
                    act.actorName ??
                    (act.partnerId
                      ? partnersById[act.partnerId]?.name ?? act.partnerId
                      : "Operations");
                  const link = getRelatedRecordRoute(act);

                  return (
                    <tr
                      key={act.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                        <div>{formatDateTimeLabel(act.timestamp)}</div>
                        <div className="text-[11px]">
                          {formatRelativeTime(act.timestamp, now)}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-foreground">
                          <HighlightText
                            text={actor}
                            query={filters.searchQuery}
                          />
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            role === "operations"
                              ? "mt-1 border-indigo-200 bg-indigo-50 text-indigo-700"
                              : "mt-1 border-blue-200 bg-blue-50 text-primary"
                          }
                        >
                          {role}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-foreground">
                          {EVENT_LABELS[act.type]}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          <HighlightText
                            text={act.summary}
                            query={filters.searchQuery}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        {link ? (
                          (() => {
                            const recordLink = buildContextualLink({
                              destination: link.to,
                              returnTo: currentListUrl,
                              returnLabel: "Back to Audit Trail",
                              allowedRole: "operations",
                              backKind: "list",
                            });
                            return (
                              <Link
                                to={recordLink.to}
                                state={recordLink.state}
                                className="font-medium text-primary hover:underline"
                              >
                                <HighlightText
                                  text={link.label}
                                  query={filters.searchQuery}
                                />
                              </Link>
                            );
                          })()
                        ) : (
                          <span className="text-muted-foreground">
                            <HighlightText
                              text={`${act.candidateName} · ${act.jobTitle}`}
                              query={filters.searchQuery}
                            />
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {act.previousValue ?? "—"}
                      </td>
                      <td className="px-3 py-3 font-medium text-foreground">
                        {act.newValue ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        <HighlightText
                          text={act.reason ?? act.detail}
                          query={filters.searchQuery}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

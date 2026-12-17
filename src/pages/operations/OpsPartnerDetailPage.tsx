import { useEffect, useMemo } from "react";
import { AlertCircle, ArrowLeft, ExternalLink } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { DetailBreadcrumb } from "@/components/common/DetailBreadcrumb";
import { Badge } from "@/components/ui/badge";
import {
  buildContextualLink,
  resolveContextualNavigation,
} from "@/lib/routeContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApplicationStageBadge } from "@/features/applications";
import { LeadActivityTimeline } from "@/features/leads";
import {
  formatDateTimeLabel,
  formatRelativeTime,
} from "@/services/leadService";
import { ASSIGNMENT_STATUS_META } from "@/services/leadWorkflowService";
import {
  buildPartnerWorkloadSummaries,
  getAssignmentSlaMeta,
} from "@/services/opsService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

export function OpsPartnerDetailPage() {
  const { partnerId } = useParams<{ partnerId: string }>();
  const location = useLocation();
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

  const now = useMemo(() => new Date(), []);
  const partner = partners.find((p) => p.id === partnerId);

  if (!partner) {
    return (
      <div className="space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/ops/partners">
            <ArrowLeft className="size-4" />
            <span>Back to Partners</span>
          </Link>
        </Button>

        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <AlertCircle className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-foreground">
                Partner not found
              </h1>
              <p className="text-sm text-muted-foreground">
                No Talent Partner matching ID{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                  {partnerId ?? "unknown"}
                </code>{" "}
                exists.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const workload = buildPartnerWorkloadSummaries(
    {
      partners: [partner],
      jobs,
      candidates,
      leads,
      assignments,
      applications,
      activities,
      followUps,
    },
    now,
  )[0];

  const leadsById = Object.fromEntries(leads.map((l) => [l.id, l]));

  const currentAssignments = assignments
    .filter((a) => a.partnerId === partner.id && a.status === "ACTIVE")
    .sort(
      (a, b) =>
        new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
    );

  const historicalAssignments = assignments
    .filter((a) => a.partnerId === partner.id && a.status !== "ACTIVE")
    .sort(
      (a, b) =>
        new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
    );

  const partnerApps = applications
    .filter((a) => a.partnerId === partner.id)
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

  const partnerActivities = activities
    .filter((a) => a.partnerId === partner.id)
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "operations",
    currentPathname: location.pathname,
    canonicalParentTo: "/ops/partners",
    canonicalParentLabel: "Partners",
    canonicalBackLabel: "Back to Partner Management",
    currentLabel: partner.name,
  });

  return (
    <div className="space-y-6">
      <DetailBreadcrumb items={nav.breadcrumbs} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm">
          <Link to={nav.backTo}>
            <ArrowLeft className="size-4" />
            <span>{nav.backLabel}</span>
          </Link>
        </Button>

        <Button asChild variant="outline" size="sm">
          <Link to="/ops/assignments">Open Assignment Monitor</Link>
        </Button>
      </div>

      {/* Partner Profile & Workload Header */}
      <Card className="border-border bg-white py-5">
        <CardContent className="space-y-5 px-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {partner.initials}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-semibold text-foreground">
                    {partner.name}
                  </h1>
                  {partner.isCurrentDemoPartner && (
                    <Badge variant="secondary">Current Demo Partner</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {partner.roleTitle} · {partner.region} · {partner.email}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 text-xs">
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Active Ownership</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {workload.activeAssignments}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">24h SLA Breaches</p>
              <p className="mt-1 text-lg font-semibold text-rose-700">
                {workload.overdueSlaCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Expiring &lt;48h</p>
              <p className="mt-1 text-lg font-semibold text-amber-700">
                {workload.expiringSoonCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Apps Submitted</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {workload.applicationsSubmitted}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Active Apps</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {workload.activeApplications}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Interviews / Offers</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {workload.interviews} / {workload.offers}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Hired</p>
              <p className="mt-1 text-lg font-semibold text-emerald-700">
                {workload.hires}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Current Assignments */}
        <Card className="border-border bg-white py-5">
          <CardHeader className="px-5">
            <CardTitle className="text-base">
              Current Active Assignments ({currentAssignments.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Active 7-day lead ownership records and SLA states.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 px-5 text-xs">
            {currentAssignments.length === 0 ? (
              <p className="text-muted-foreground">No active assignments.</p>
            ) : (
              currentAssignments.map((asg) => {
                const lead = leadsById[asg.leadId];
                const sla = getAssignmentSlaMeta(asg, lead, now);
                const leadLink = buildContextualLink({
                  destination: `/ops/leads/${asg.leadId}`,
                  returnTo: location.pathname,
                  returnLabel: `Back to Partner: ${partner.name}`,
                  allowedRole: "operations",
                  backKind: "record",
                  recordBreadcrumbLabel: partner.name,
                  recordParentLabel: "Partners",
                  recordParentTo: "/ops/partners",
                });
                return (
                  <Link
                    key={asg.id}
                    to={leadLink.to}
                    state={leadLink.state}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        {lead?.candidateName ?? asg.candidateId} —{" "}
                        {lead?.jobTitle ?? asg.jobId}
                      </p>
                      <p className="text-muted-foreground">
                        Assigned {formatDateTimeLabel(asg.assignedAt)} · Expires{" "}
                        {formatRelativeTime(asg.expiresAt, now)}
                      </p>
                    </div>
                    <Badge variant="outline" className={sla.badgeClass}>
                      {sla.label}
                    </Badge>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Partner Applications */}
        <Card className="border-border bg-white py-5">
          <CardHeader className="px-5">
            <CardTitle className="text-base">
              Submitted Applications ({partnerApps.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Active and terminal submissions attributed to {partner.name}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 px-5 text-xs">
            {partnerApps.length === 0 ? (
              <p className="text-muted-foreground">No submitted applications.</p>
            ) : (
              partnerApps.map((app) => {
                const appLink = buildContextualLink({
                  destination: `/ops/applications/${app.id}`,
                  returnTo: location.pathname,
                  returnLabel: `Back to Partner: ${partner.name}`,
                  allowedRole: "operations",
                  backKind: "record",
                  recordBreadcrumbLabel: partner.name,
                  recordParentLabel: "Partners",
                  recordParentTo: "/ops/partners",
                });
                return (
                  <Link
                    key={app.id}
                    to={appLink.to}
                    state={appLink.state}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 transition-colors hover:border-primary/40"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {app.candidateName}
                      </p>
                      <p className="text-muted-foreground">
                        {app.jobTitle} ({app.clientName}) · Submitted{" "}
                        {formatDateTimeLabel(app.submittedAt)}
                      </p>
                    </div>
                    <ApplicationStageBadge stage={app.stage} />
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Historical Assignments */}
      <Card className="border-border bg-white py-5">
        <CardHeader className="px-5">
          <CardTitle className="text-base">
            Historical Assignments ({historicalAssignments.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 text-xs">
          {historicalAssignments.length === 0 ? (
            <p className="text-muted-foreground">No historical assignments.</p>
          ) : (
            <div className="divide-y divide-border/70">
              {historicalAssignments.map((asg) => {
                const lead = leadsById[asg.leadId];
                const leadLink = buildContextualLink({
                  destination: `/ops/leads/${asg.leadId}`,
                  returnTo: location.pathname,
                  returnLabel: `Back to Partner: ${partner.name}`,
                  allowedRole: "operations",
                  backKind: "record",
                  recordBreadcrumbLabel: partner.name,
                  recordParentLabel: "Partners",
                  recordParentTo: "/ops/partners",
                });
                return (
                  <div
                    key={asg.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <span className="font-semibold text-foreground">
                        {lead?.candidateName ?? asg.candidateId}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        ({lead?.jobTitle ?? asg.jobId}) · Assigned{" "}
                        {formatDateTimeLabel(asg.assignedAt)}
                      </span>
                      {asg.reasonNote && (
                        <p className="text-muted-foreground">
                          Reason: {asg.reasonNote}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={ASSIGNMENT_STATUS_META[asg.status].badgeClass}
                      >
                        {ASSIGNMENT_STATUS_META[asg.status].label}
                      </Badge>
                      <Button asChild size="sm" variant="ghost">
                        <Link to={leadLink.to} state={leadLink.state}>
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <LeadActivityTimeline activities={partnerActivities.slice(0, 20)} now={now} />
    </div>
  );
}

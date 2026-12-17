import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  GraduationCap,
  IndianRupee,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  UserPlus,
} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { DetailBreadcrumb } from "@/components/common/DetailBreadcrumb";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import {
  buildContextualLink,
  resolveContextualNavigation,
} from "@/lib/routeContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ApplicationStageBadge } from "@/features/applications";
import { LeadActivityTimeline } from "@/features/leads";
import {
  OpsAssignmentActionDialog,
  type OpsAssignmentModalMode,
} from "@/features/operations/components/OpsAssignmentActionDialog";
import {
  formatDateTimeLabel,
  formatRelativeTime,
  getFirstOutreachDeadline,
  isFirstOutreachOverdue,
} from "@/services/leadService";
import {
  ASSIGNMENT_STATUS_META,
  CLOSED_REASON_META,
  isLeadGloballyEligibleForAssignment,
} from "@/services/leadWorkflowService";
import { getAssignmentSlaMeta } from "@/services/opsService";
import { useAppStore } from "@/store/useAppStore";
import { useWorkspaceStore, type ActionFeedback } from "@/store/useWorkspaceStore";

export function OpsLeadDetailPage() {
  const { leadId } = useParams<{ leadId: string }>();
  const location = useLocation();
  const activeRole = useAppStore((state) => state.activeRole);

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

  const [modalMode, setModalMode] = useState<OpsAssignmentModalMode | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const now = useMemo(() => new Date(), []);

  const lead = leads.find((item) => item.id === leadId);

  if (!lead) {
    return (
      <div className="space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/ops/leads">
            <ArrowLeft className="size-4" />
            <span>Back to Lead Inventory</span>
          </Link>
        </Button>

        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <AlertCircle className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-foreground">
                Lead not found
              </h1>
              <p className="text-sm text-muted-foreground">
                No lead matching ID{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                  {leadId ?? "unknown"}
                </code>{" "}
                exists in this workspace.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const candidate = candidates.find((c) => c.id === lead.candidateId);
  const job = jobs.find((j) => j.id === lead.jobId);
  const currentOwner = lead.partnerId
    ? partners.find((p) => p.id === lead.partnerId)
    : undefined;
  const partnersById = Object.fromEntries(partners.map((p) => [p.id, p]));

  const leadAssignments = [...assignments]
    .filter((a) => a.leadId === lead.id)
    .sort(
      (a, b) =>
        new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime(),
    );

  const leadApplications = applications
    .filter((a) => a.leadId === lead.id)
    .sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
    );

  const leadFollowUps = followUps
    .filter((f) => f.leadId === lead.id)
    .sort(
      (a, b) =>
        new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime(),
    );

  const leadActivities = activities
    .filter((a) => a.leadId === lead.id)
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

  const canAssignGlobally = isLeadGloballyEligibleForAssignment({
    lead,
    job,
    candidate,
    assignments,
    applications,
  });

  const canReassignOrRelease =
    lead.partnerId !== null &&
    lead.status !== "AVAILABLE" &&
    lead.status !== "SUBMITTED" &&
    lead.status !== "CLOSED";

  const overdue = isFirstOutreachOverdue(lead, now);
  const deadline = getFirstOutreachDeadline(lead);
  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "operations",
    currentPathname: location.pathname,
    canonicalParentTo: "/ops/leads",
    canonicalParentLabel: "Lead Inventory",
    canonicalBackLabel: "Back to Lead Inventory",
    currentLabel: lead.candidateName,
  });

  const jobLink = job
    ? buildContextualLink({
        destination: `/ops/jobs/${job.id}`,
        returnTo: location.pathname,
        returnLabel: `Back to Lead: ${lead.candidateName}`,
        allowedRole: "operations",
        backKind: "record",
        recordBreadcrumbLabel: lead.candidateName,
        recordParentLabel: "Lead Inventory",
        recordParentTo: "/ops/leads",
      })
    : null;

  return (
    <div className="space-y-6">
      <DetailBreadcrumb items={nav.breadcrumbs} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={nav.backTo}>
              <ArrowLeft className="size-4" />
              <span>{nav.backLabel}</span>
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link to="/ops/assignments">Assignment Monitor</Link>
          </Button>
        </div>

        {job && jobLink && (
          <Button asChild variant="outline" size="sm">
            <Link to={jobLink.to} state={jobLink.state}>
              <span>View Job ({job.status})</span>
              <ExternalLink className="size-3.5" />
            </Link>
          </Button>
        )}
      </div>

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

      {/* Header Card */}
      <Card className="border-border bg-white py-5">
        <CardContent className="flex flex-col gap-4 px-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
                {lead.candidateName}
              </h1>
              <LeadStatusBadge status={lead.status} />
              <Badge variant="outline">{lead.matchRelevance} Match</Badge>
              {candidate?.doNotContact && (
                <Badge
                  variant="outline"
                  className="border-rose-200 bg-rose-50 text-rose-700"
                >
                  <Ban className="mr-1 size-3" />
                  Do Not Contact
                </Badge>
              )}
              {overdue && (
                <Badge
                  variant="outline"
                  className="border-rose-200 bg-rose-50 text-rose-700"
                >
                  24h SLA Breached (Ownership Retained)
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {candidate?.currentDesignation ?? lead.candidateTitle} at{" "}
              {candidate?.currentCompany ?? "—"} · Role:{" "}
              <strong className="font-semibold text-foreground">
                {lead.jobTitle} ({lead.clientName})
              </strong>
            </p>
            {lead.closedReason && (
              <p className="text-xs font-medium text-rose-700">
                Closed Reason: {CLOSED_REASON_META[lead.closedReason].label} —{" "}
                {CLOSED_REASON_META[lead.closedReason].description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {canAssignGlobally && (
              <Button
                type="button"
                size="sm"
                onClick={() => setModalMode("assign")}
                className="gap-1.5"
              >
                <UserPlus className="size-3.5" />
                <span>Assign Partner</span>
              </Button>
            )}
            {canReassignOrRelease && (
              <>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setModalMode("reassign")}
                  className="gap-1.5"
                >
                  <ArrowLeftRight className="size-3.5" />
                  <span>Reassign</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setModalMode("release")}
                  className="gap-1.5"
                >
                  <RotateCcw className="size-3.5" />
                  <span>Release</span>
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          {/* Candidate Full Operational Profile */}
          {candidate && (
            <Card className="border-border bg-white py-5">
              <CardHeader className="px-5">
                <CardTitle className="text-base">
                  Full Candidate Profile (Operations View)
                </CardTitle>
                <CardDescription className="text-xs">
                  Freshness: {candidate.freshnessLabel} · Updated{" "}
                  {formatDateTimeLabel(candidate.profileUpdatedAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-5 text-xs">
                {(candidate.requiresReconfirmation ||
                  candidate.isProfileIncomplete) && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                    <div className="space-y-0.5">
                      {candidate.requiresReconfirmation && (
                        <p className="font-semibold">
                          Profile details require candidate reconfirmation.
                        </p>
                      )}
                      {candidate.isProfileIncomplete && (
                        <p>
                          {candidate.completenessNotes ??
                            "Candidate profile is missing compensation or notice details."}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                    <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Email
                      </p>
                      <p className="break-all font-semibold text-foreground">
                        {candidate.privateContact.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                    <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Phone
                      </p>
                      <p className="break-words font-semibold text-foreground">
                        {candidate.privateContact.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                    <IndianRupee className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Compensation Expectation
                      </p>
                      <p className="break-words font-semibold text-foreground">
                        {candidate.compensationExpectation ?? "Not provided"}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                    <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Notice Period
                      </p>
                      <p className="break-words font-semibold text-foreground">
                        {candidate.noticePeriod ?? "Not provided"}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        Location & Experience
                      </p>
                      <p className="break-words font-semibold text-foreground">
                        {candidate.location} · {candidate.experienceLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-border bg-muted/20 p-3">
                    <Globe className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        LinkedIn Profile
                      </p>
                      <p className="break-all font-medium text-foreground">
                        {candidate.privateContact.linkedinUrl}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-foreground">
                  {candidate.summary}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {candidate.skills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>

                <Separator />

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                      <Briefcase className="size-3.5 shrink-0 text-primary" />
                      <span>Employment History ({candidate.experienceLabel})</span>
                    </p>
                  </div>
                  {candidate.employmentHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-border/80 p-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 font-semibold text-foreground">
                        <span className="min-w-0 break-words">
                          {item.role} · {item.company}
                        </span>
                        <span className="shrink-0 font-normal text-muted-foreground">
                          {item.duration}
                        </span>
                      </div>
                      <p className="mt-1 leading-relaxed text-muted-foreground">
                        {item.summary}
                      </p>
                    </div>
                  ))}
                </div>

                {candidate.education && (
                  <div className="flex items-start gap-2 rounded-lg border border-border/70 bg-muted/15 px-3 py-2.5 text-foreground">
                    <GraduationCap className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <span className="font-semibold">Education: </span>
                      <span className="break-words text-muted-foreground">
                        {candidate.education}
                      </span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Assignment History */}
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Assignment History ({leadAssignments.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Preserves every historical ownership, revocation, release, expiry,
                and completion record.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-5">
              {leadAssignments.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No assignments recorded for this lead yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {leadAssignments.map((asg) => {
                    const sla = getAssignmentSlaMeta(asg, lead, now);
                    const pName = partnersById[asg.partnerId]?.name ?? asg.partnerId;
                    const pLink = buildContextualLink({
                      destination: `/ops/partners/${asg.partnerId}`,
                      returnTo: location.pathname,
                      returnLabel: `Back to Lead: ${lead.candidateName}`,
                      allowedRole: "operations",
                      backKind: "record",
                      recordBreadcrumbLabel: lead.candidateName,
                      recordParentLabel: "Lead Inventory",
                      recordParentTo: "/ops/leads",
                    });
                    return (
                      <div
                        key={asg.id}
                        className="rounded-lg border border-border p-3 text-xs space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={pLink.to}
                              state={pLink.state}
                              className="font-semibold text-primary hover:underline"
                            >
                              {pName}
                            </Link>
                            <Badge
                              variant="outline"
                              className={ASSIGNMENT_STATUS_META[asg.status].badgeClass}
                            >
                              {ASSIGNMENT_STATUS_META[asg.status].label}
                            </Badge>
                            <Badge variant="outline" className={sla.badgeClass}>
                              {sla.label}
                            </Badge>
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {asg.id}
                          </span>
                        </div>
                        <p className="text-muted-foreground">
                          Assigned {formatDateTimeLabel(asg.assignedAt)} · 24h
                          SLA {formatDateTimeLabel(asg.firstActivityDeadlineAt)} ·
                          7d Expiry {formatDateTimeLabel(asg.expiresAt)}
                        </p>
                        {asg.assignedByActorName && (
                          <p className="text-muted-foreground">
                            Assigned by {asg.assignedByActorName} (
                            {asg.assignedByRole ?? "partner"})
                          </p>
                        )}
                        {asg.reasonNote && (
                          <p className="text-foreground">
                            Reason: {asg.reasonNote}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <LeadActivityTimeline activities={leadActivities} now={now} />
        </div>

        {/* Right Column: Current SLA, Linked Apps & Follow-ups */}
        <div className="space-y-6">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">Ownership & SLA</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Current Owner</span>
                <span className="font-semibold text-foreground">
                  {currentOwner ? (
                    (() => {
                      const ownerLink = buildContextualLink({
                        destination: `/ops/partners/${currentOwner.id}`,
                        returnTo: location.pathname,
                        returnLabel: `Back to Lead: ${lead.candidateName}`,
                        allowedRole: "operations",
                        backKind: "record",
                        recordBreadcrumbLabel: lead.candidateName,
                        recordParentLabel: "Lead Inventory",
                        recordParentTo: "/ops/leads",
                      });
                      return (
                        <Link
                          to={ownerLink.to}
                          state={ownerLink.state}
                          className="text-primary hover:underline"
                        >
                          {currentOwner.name}
                        </Link>
                      );
                    })()
                  ) : (
                    "Unassigned"
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">24h SLA Deadline</span>
                <span className="font-medium text-foreground">
                  {deadline ? formatDateTimeLabel(deadline.toISOString()) : "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">First Outreach At</span>
                <span className="font-medium text-foreground">
                  {lead.firstMeaningfulActivityAt
                    ? formatDateTimeLabel(lead.firstMeaningfulActivityAt)
                    : "Not recorded"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Assignment Expiry</span>
                <span className="font-medium text-foreground">
                  {lead.assignmentExpiresAt
                    ? formatDateTimeLabel(lead.assignmentExpiresAt)
                    : "—"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Applications ({leadApplications.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              {leadApplications.length === 0 ? (
                <p className="text-muted-foreground">
                  No applications linked to this lead.
                </p>
              ) : (
                leadApplications.map((app) => {
                  const appLink = buildContextualLink({
                    destination: `/ops/applications/${app.id}`,
                    returnTo: location.pathname,
                    returnLabel: `Back to Lead: ${lead.candidateName}`,
                    allowedRole: "operations",
                    backKind: "record",
                    recordBreadcrumbLabel: lead.candidateName,
                    recordParentLabel: "Lead Inventory",
                    recordParentTo: "/ops/leads",
                  });
                  return (
                    <Link
                      key={app.id}
                      to={appLink.to}
                      state={appLink.state}
                      className="block rounded-lg border border-border p-3 transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {app.id}
                        </span>
                        <ApplicationStageBadge stage={app.stage} />
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        Submitted by{" "}
                        {partnersById[app.partnerId]?.name ?? app.partnerId} ·{" "}
                        {formatRelativeTime(app.submittedAt, now)}
                      </p>
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Follow-ups ({leadFollowUps.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              {leadFollowUps.length === 0 ? (
                <p className="text-muted-foreground">
                  No scheduled follow-ups recorded.
                </p>
              ) : (
                leadFollowUps.map((fu) => (
                  <div
                    key={fu.id}
                    className="rounded-lg border border-border p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {partnersById[fu.partnerId]?.name ?? fu.partnerId}
                      </span>
                      <Badge variant="outline">{fu.status}</Badge>
                    </div>
                    <p className="text-muted-foreground">{fu.note}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Scheduled: {formatDateTimeLabel(fu.scheduledAt)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {modalMode && (
        <OpsAssignmentActionDialog
          open
          mode={modalMode}
          lead={lead}
          candidate={candidate}
          job={job}
          partners={partners}
          onClose={() => setModalMode(null)}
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

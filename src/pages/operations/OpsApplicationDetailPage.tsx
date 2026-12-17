import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Mail,
  MessageSquarePlus,
  Phone,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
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
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  ApplicationStageBadge,
  ApplicationStageStepper,
} from "@/features/applications";
import {
  ALLOWED_APPLICATION_STAGE_TRANSITIONS,
  APPLICATION_STAGE_META,
  buildApplicationTimeline,
  isTerminalApplicationStage,
} from "@/services/applicationService";
import { formatDateTimeLabel, formatRelativeTime } from "@/services/leadService";
import { ASSIGNMENT_STATUS_META } from "@/services/leadWorkflowService";
import { useAppStore } from "@/store/useAppStore";
import { useWorkspaceStore, type ActionFeedback } from "@/store/useWorkspaceStore";
import type { ApplicationStage } from "@/types";

export function OpsApplicationDetailPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const location = useLocation();
  const activeRole = useAppStore((state) => state.activeRole);

  const applications = useWorkspaceStore((state) => state.applications);
  const partners = useWorkspaceStore((state) => state.partners);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const activities = useWorkspaceStore((state) => state.activities);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );
  const advanceApplicationStageByOperations = useWorkspaceStore(
    (state) => state.advanceApplicationStageByOperations,
  );
  const addOperationsApplicationNote = useWorkspaceStore(
    (state) => state.addOperationsApplicationNote,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const [pendingStage, setPendingStage] = useState<ApplicationStage | null>(null);
  const [stageNote, setStageNote] = useState("");
  const [stageError, setStageError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [opsNoteInput, setOpsNoteInput] = useState("");

  const now = useMemo(() => new Date(), []);
  const application = applications.find((item) => item.id === applicationId);

  if (!application) {
    return (
      <div className="space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/ops/applications">
            <ArrowLeft className="size-4" />
            <span>Back to Applications</span>
          </Link>
        </Button>
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <AlertCircle className="size-5" />
            </div>
            <h1 className="text-lg font-semibold text-foreground">
              Application not found
            </h1>
            <p className="text-sm text-muted-foreground">
              No application matching ID{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                {applicationId ?? "unknown"}
              </code>{" "}
              exists.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const job = jobs.find((j) => j.id === application.jobId);
  const candidate = candidates.find((c) => c.id === application.candidateId);
  const lead = leads.find((l) => l.id === application.leadId);
  const partner = partners.find((p) => p.id === application.partnerId);
  const leadAssignments = assignments.filter(
    (a) => a.leadId === application.leadId,
  );
  const allowedNextStages =
    ALLOWED_APPLICATION_STAGE_TRANSITIONS[application.stage];
  const isTerminal = isTerminalApplicationStage(application.stage);
  const timeline = buildApplicationTimeline(application, activities);

  const handleOpenTransition = (nextStage: ApplicationStage) => {
    setPendingStage(nextStage);
    setStageNote("");
    setStageError(null);
  };

  const handleConfirmTransition = (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingStage) return;
    if (isTerminalApplicationStage(pendingStage) && !stageNote.trim()) {
      setStageError(
        `Please enter a reason or outcome note before marking ${APPLICATION_STAGE_META[pendingStage].label}.`,
      );
      return;
    }

    const res = advanceApplicationStageByOperations({
      applicationId: application.id,
      nextStage: pendingStage,
      actorRole: activeRole,
      note: stageNote,
    });
    if (!res.ok) {
      setStageError(res.message);
      return;
    }
    setFeedback(res);
    setPendingStage(null);
  };

  const handleSaveOpsNote = (event: React.FormEvent) => {
    event.preventDefault();
    const res = addOperationsApplicationNote({
      applicationId: application.id,
      content: opsNoteInput,
      actorRole: activeRole,
    });
    setFeedback(res);
    if (res.ok) {
      setOpsNoteInput("");
    }
  };

  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "operations",
    currentPathname: location.pathname,
    canonicalParentTo: "/ops/applications",
    canonicalParentLabel: "Applications",
    canonicalBackLabel: "Back to Applications",
    currentLabel: application.candidateName,
  });

  const jobLink = job
    ? buildContextualLink({
        destination: `/ops/jobs/${job.id}`,
        returnTo: location.pathname,
        returnLabel: `Back to App: ${application.candidateName}`,
        allowedRole: "operations",
        backKind: "record",
        recordBreadcrumbLabel: `${application.candidateName} App`,
        recordParentLabel: "Applications",
        recordParentTo: "/ops/applications",
      })
    : null;

  const leadLink = buildContextualLink({
    destination: `/ops/leads/${application.leadId}`,
    returnTo: location.pathname,
    returnLabel: `Back to App: ${application.candidateName}`,
    allowedRole: "operations",
    backKind: "record",
    recordBreadcrumbLabel: `${application.candidateName} App`,
    recordParentLabel: "Applications",
    recordParentTo: "/ops/applications",
  });

  const partnerLink = partner
    ? buildContextualLink({
        destination: `/ops/partners/${partner.id}`,
        returnTo: location.pathname,
        returnLabel: `Back to App: ${application.candidateName}`,
        allowedRole: "operations",
        backKind: "record",
        recordBreadcrumbLabel: `${application.candidateName} App`,
        recordParentLabel: "Applications",
        recordParentTo: "/ops/applications",
      })
    : null;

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

        <div className="flex flex-wrap gap-2">
          {job && jobLink && (
            <Button asChild variant="outline" size="sm">
              <Link to={jobLink.to} state={jobLink.state}>
                <span>Job ({job.status})</span>
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link to={leadLink.to} state={leadLink.state}>
              <span>Lead & History</span>
              <ExternalLink className="size-3.5" />
            </Link>
          </Button>
        </div>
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

      {/* Header + Stage Progression */}
      <Card className="border-border bg-white py-5">
        <CardContent className="space-y-5 px-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
                  {application.candidateName}
                </h1>
                <ApplicationStageBadge stage={application.stage} />
                {isTerminal ? (
                  <Badge variant="secondary">
                    Terminal Outcome: {application.terminalOutcome ?? application.stage}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-blue-200 bg-blue-50 text-primary"
                  >
                    Active Pipeline
                  </Badge>
                )}
                {job && job.status !== "OPEN" && (
                  <Badge
                    variant="outline"
                    className="border-amber-200 bg-amber-50 text-amber-800"
                  >
                    Job {job.status} (Existing App Progressable)
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Briefcase className="size-4 text-primary" />
                  {application.jobTitle}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="size-4" />
                  {application.clientName}
                </span>
              </div>
            </div>

            <div className="space-y-1 text-xs text-muted-foreground lg:text-right">
              <p className="inline-flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-primary" />
                <span>
                  Partner:{" "}
                  {partner && partnerLink ? (
                    <Link
                      to={partnerLink.to}
                      state={partnerLink.state}
                      className="font-semibold text-primary hover:underline"
                    >
                      {partner.name}
                    </Link>
                  ) : (
                    application.partnerId
                  )}
                </span>
              </p>
              <p className="flex items-center gap-1.5 lg:justify-end">
                <Calendar className="size-3.5" />
                <span>Submitted {formatDateTimeLabel(application.submittedAt)}</span>
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Stage Progression
            </h2>
            <ApplicationStageStepper currentStage={application.stage} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Candidate & Submission Terms
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 px-5 text-xs">
              {candidate && (
                <div className="space-y-2">
                  <p className="font-medium text-muted-foreground">
                    {candidate.currentDesignation} at {candidate.currentCompany} ·{" "}
                    {candidate.experienceLabel} · {candidate.location}
                  </p>
                  <div className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-muted/15 p-3 sm:grid-cols-2">
                    <div className="flex min-w-0 items-center gap-2 text-foreground">
                      <Mail className="size-3.5 shrink-0 text-primary" />
                      <span className="min-w-0 break-all font-medium">
                        {candidate.privateContact.email}
                      </span>
                    </div>
                    <div className="flex min-w-0 items-center gap-2 text-foreground">
                      <Phone className="size-3.5 shrink-0 text-primary" />
                      <span className="min-w-0 break-words font-medium">
                        {candidate.privateContact.phone}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">
                    {candidate.summary}
                  </p>
                </div>
              )}

              <Separator />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <p className="text-muted-foreground">Compensation</p>
                  <p className="mt-1 font-semibold text-foreground">
                    {application.compensationExpectation ?? "Not specified"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <p className="text-muted-foreground">Notice Period</p>
                  <p className="mt-1 font-semibold text-foreground">
                    {application.noticePeriod ?? "Not specified"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/20 p-3">
                  <p className="text-muted-foreground">Consent</p>
                  <p className="mt-1 font-semibold text-emerald-700">
                    {application.candidateConsentConfirmed ? "Confirmed" : "Recorded"}
                  </p>
                </div>
              </div>

              {application.submissionSummary && (
                <div className="space-y-1">
                  <p className="font-semibold text-foreground">
                    Submission Summary
                  </p>
                  <p className="leading-relaxed text-muted-foreground">
                    {application.submissionSummary}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Application Timeline */}
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Application Stage History & Activity Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5">
              <ol className="space-y-3.5">
                {timeline.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-3 border-b border-border/60 pb-3.5 last:border-b-0 last:pb-0"
                  >
                    <div className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0 flex-1 space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatDateTimeLabel(item.timestamp)} ·{" "}
                          {formatRelativeTime(item.timestamp, now)}
                        </span>
                      </div>
                      <p className="text-muted-foreground">{item.detail}</p>
                      <p className="text-[11px] text-muted-foreground">
                        Actor: {item.actorLabel}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Stage Progression Controls + Lead/Assignment Context + Ops Notes */}
        <div className="space-y-6">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Operations Stage Control
              </CardTitle>
              <CardDescription className="text-xs">
                Advance candidate stage according to canonical transition rules.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-5 text-xs">
              {allowedNextStages.length === 0 ? (
                <p className="rounded-md border border-border bg-muted/30 p-3 text-muted-foreground">
                  This application reached terminal stage{" "}
                  <strong>{application.stage}</strong>. No further stage
                  transitions are permitted.
                </p>
              ) : (
                <div className="space-y-2">
                  {allowedNextStages.map((nextStage) => {
                    const meta = APPLICATION_STAGE_META[nextStage];
                    const terminalTarget = isTerminalApplicationStage(nextStage);
                    return (
                      <Button
                        key={nextStage}
                        type="button"
                        size="sm"
                        variant={terminalTarget ? "outline" : "default"}
                        onClick={() => handleOpenTransition(nextStage)}
                        className="w-full justify-between"
                      >
                        <span>Move to {meta.label}</span>
                        <ArrowRight className="size-3.5" />
                      </Button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Originating Lead & Assignments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              <p className="text-muted-foreground">
                Lead:{" "}
                <Link
                  to={leadLink.to}
                  state={leadLink.state}
                  className="font-semibold text-primary hover:underline"
                >
                  {application.leadId} ({lead?.status ?? "—"})
                </Link>
              </p>
              {leadAssignments.map((asg) => (
                <div
                  key={asg.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/80 p-2"
                >
                  <span>{formatDateTimeLabel(asg.assignedAt)}</span>
                  <Badge
                    variant="outline"
                    className={ASSIGNMENT_STATUS_META[asg.status].badgeClass}
                  >
                    {ASSIGNMENT_STATUS_META[asg.status].label}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquarePlus className="size-4 text-primary" />
                <span>Partner & Operations Notes</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Internal coordination log across Talent Partner & Operations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 px-5 text-xs">
              <form onSubmit={handleSaveOpsNote} className="space-y-2">
                <textarea
                  rows={3}
                  value={opsNoteInput}
                  onChange={(e) => setOpsNoteInput(e.target.value)}
                  placeholder="Record client interview feedback, Ops review notes, or scheduling context..."
                  className="w-full rounded-md border border-input bg-white p-2.5 focus:border-primary focus:outline-none"
                />
                <Button type="submit" size="sm" variant="outline" className="w-full">
                  Add Operations Note
                </Button>
              </form>

              <Separator />

              {application.notes.length === 0 ? (
                <p className="text-muted-foreground">No notes recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {application.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-border bg-muted/20 p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          {n.authorName}{" "}
                          <Badge variant="outline" className="ml-1 text-[10px]">
                            {n.authorRole}
                          </Badge>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {formatRelativeTime(n.createdAt, now)}
                        </span>
                      </div>
                      <p className="mt-1 text-muted-foreground">{n.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Stage Transition Confirmation Modal */}
      <Dialog
        open={pendingStage !== null}
        onOpenChange={(next) => !next && setPendingStage(null)}
        maxWidthClass="max-w-md"
      >
        {pendingStage && (
          <>
            <DialogHeader
              title={`Confirm Transition to ${APPLICATION_STAGE_META[pendingStage].label}`}
              description={`${application.candidateName} · ${application.jobTitle}`}
              onClose={() => setPendingStage(null)}
            />
            <form onSubmit={handleConfirmTransition}>
              <DialogBody className="space-y-4 text-xs">
                {stageError && (
                  <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                    {stageError}
                  </div>
                )}

                {isTerminalApplicationStage(pendingStage) && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-900">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" />
                    <p>
                      <strong>Terminal Outcome Warning:</strong> Moving to{" "}
                      <strong>{pendingStage}</strong> locks this application from
                      further stage changes, removes it from active pipeline
                      counts, and marks the linked lead as CLOSED.
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="font-medium text-foreground">
                    Stage Transition Note{" "}
                    {isTerminalApplicationStage(pendingStage) ? (
                      <span className="text-rose-600">* (Required for terminal outcome)</span>
                    ) : (
                      "(Optional)"
                    )}
                  </label>
                  <textarea
                    rows={3}
                    value={stageNote}
                    onChange={(e) => setStageNote(e.target.value)}
                    placeholder="Add client feedback, panel details, or outcome rationale..."
                    className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPendingStage(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant={
                    pendingStage === "REJECTED" || pendingStage === "WITHDRAWN"
                      ? "destructive"
                      : "default"
                  }
                >
                  Confirm {APPLICATION_STAGE_META[pendingStage].label}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </Dialog>
    </div>
  );
}

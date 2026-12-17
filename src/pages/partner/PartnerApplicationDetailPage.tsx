import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Info,
  Lock,
  MessageSquarePlus,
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
import { Separator } from "@/components/ui/separator";
import { DEMO_PARTNER_ID, PARTNER_DIRECTORY } from "@/data/mockWorkspace";
import {
  ApplicationStageBadge,
  ApplicationStageStepper,
} from "@/features/applications";
import {
  APPLICATION_STAGE_META,
  buildApplicationTimeline,
  canPartnerAddApplicationNote,
  canPartnerViewApplication,
  isTerminalApplicationStage,
} from "@/services/applicationService";
import { formatDateTimeLabel, formatRelativeTime } from "@/services/leadService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

export function PartnerApplicationDetailPage() {
  const { applicationId } = useParams<{ applicationId: string }>();
  const location = useLocation();

  const applications = useWorkspaceStore((state) => state.applications);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const activities = useWorkspaceStore((state) => state.activities);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );
  const addApplicationNote = useWorkspaceStore(
    (state) => state.addApplicationNote,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const [noteInput, setNoteInput] = useState("");
  const [noteFeedback, setNoteFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const now = useMemo(() => new Date(), []);

  const application = applications.find((item) => item.id === applicationId);

  if (!application) {
    return (
      <div className="space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/partner/applications">
            <ArrowLeft className="size-4" />
            <span>Back to My Applications</span>
          </Link>
        </Button>

        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <AlertCircle className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-foreground">
                Application not found
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                No application matching ID{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {applicationId ?? "unknown"}
                </code>{" "}
                exists in this workspace.
              </p>
            </div>
            <Button asChild size="sm" className="mt-1">
              <Link to="/partner/applications">Return to My Applications</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const job = jobs.find((item) => item.id === application.jobId);
  const candidate = candidates.find(
    (item) => item.id === application.candidateId,
  );
  const isOwnedByCurrentPartner = canPartnerViewApplication(
    application,
    DEMO_PARTNER_ID,
  );
  const canAddNote = canPartnerAddApplicationNote(
    application,
    DEMO_PARTNER_ID,
  );
  const stageMeta = APPLICATION_STAGE_META[application.stage];
  const isTerminal = isTerminalApplicationStage(application.stage);
  const submittingPartnerName =
    PARTNER_DIRECTORY[application.partnerId] ?? "Talent Partner";
  const timeline = isOwnedByCurrentPartner
    ? buildApplicationTimeline(application, activities)
    : [];

  const handleSaveNote = (event: React.FormEvent) => {
    event.preventDefault();
    const res = addApplicationNote({
      applicationId: application.id,
      content: noteInput,
      partnerId: DEMO_PARTNER_ID,
    });
    setNoteFeedback({ ok: res.ok, message: res.message });
    if (res.ok) {
      setNoteInput("");
    }
  };

  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "partner",
    currentPathname: location.pathname,
    canonicalParentTo: "/partner/applications",
    canonicalParentLabel: "Applications",
    canonicalBackLabel: "Back to My Applications",
    currentLabel: application.candidateName,
  });

  const jobLink = buildContextualLink({
    destination: `/partner/jobs/${application.jobId}`,
    returnTo: location.pathname,
    returnLabel: `Back to App: ${application.candidateName}`,
    allowedRole: "partner",
    backKind: "record",
    recordBreadcrumbLabel: `${application.candidateName} App`,
    recordParentLabel: "Applications",
    recordParentTo: "/partner/applications",
  });

  const leadLink = buildContextualLink({
    destination: `/partner/leads/${application.leadId}`,
    returnTo: location.pathname,
    returnLabel: `Back to App: ${application.candidateName}`,
    allowedRole: "partner",
    backKind: "record",
    recordBreadcrumbLabel: `${application.candidateName} App`,
    recordParentLabel: "Applications",
    recordParentTo: "/partner/applications",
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

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={jobLink.to} state={jobLink.state}>
              <span>View Job</span>
              <ExternalLink className="size-3.5" />
            </Link>
          </Button>
          {isOwnedByCurrentPartner && (
            <Button asChild variant="outline" size="sm">
              <Link to={leadLink.to} state={leadLink.state}>
                <span>Open Lead Workspace</span>
                <ExternalLink className="size-3.5" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      {/* Operations Governance Notice */}
      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-slate-800">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" />
        <div>
          <p className="font-semibold text-foreground">
            Managed by TalentXO Operations
          </p>
          <p className="mt-0.5 text-muted-foreground">
            Application review stages, interview milestones, client feedback,
            and hiring or rejection decisions are managed by TalentXO Operations.
            {isOwnedByCurrentPartner
              ? " You can monitor progression and add supporting partner notes below."
              : " This record belongs to a peer partner; restricted details are hidden."}
          </p>
        </div>
      </div>

      {!isOwnedByCurrentPartner && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <Lock className="mt-0.5 size-4 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Peer Application — Read-Only Summary</p>
            <p className="mt-0.5">
              Candidate contact details, private partner notes, and activity
              logs are hidden for applications owned by other partners.
            </p>
          </div>
        </div>
      )}

      {/* Overview Header */}
      <Card className="border-border bg-white py-5">
        <CardContent className="space-y-5 px-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {application.candidateName}
                </h1>
                <ApplicationStageBadge stage={application.stage} />
                {isTerminal ? (
                  <Badge variant="secondary">
                    Outcome: {application.terminalOutcome ?? application.stage}
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-blue-200 bg-blue-50 text-primary"
                  >
                    Active Pipeline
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
                  <Building2 className="size-4 text-muted-foreground" />
                  {application.clientName}
                  {job ? ` (${job.location} · ${job.workMode})` : ""}
                </span>
              </div>
            </div>

            <div className="space-y-1 text-xs text-muted-foreground lg:text-right">
              <p className="inline-flex items-center gap-1.5">
                <UserCheck className="size-3.5 text-primary" />
                <span>
                  Submitted by{" "}
                  <strong className="font-semibold text-foreground">
                    {submittingPartnerName}
                  </strong>
                </span>
              </p>
              <p className="flex items-center gap-1.5 lg:justify-end">
                <Calendar className="size-3.5" />
                <span>
                  Submitted {formatDateTimeLabel(application.submittedAt)}
                </span>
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
        {/* Left 2 cols: Candidate & Submission Details + Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5 sm:px-6">
              <CardTitle className="text-base">
                Candidate & Submission Summary
              </CardTitle>
              <CardDescription className="text-xs">
                Profile snapshot and submission terms shared with the client.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 px-5 sm:px-6 text-sm">
              {candidate && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {candidate.currentDesignation} at {candidate.currentCompany}{" "}
                    · {candidate.experienceLabel} · {candidate.location}
                  </p>
                  <p className="leading-relaxed text-foreground">
                    {candidate.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {candidate.skills.slice(0, 6).map((skill) => (
                      <Badge key={skill} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {isOwnedByCurrentPartner && (
                <>
                  <Separator />
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                    <div className="rounded-lg border border-border bg-muted/20 p-3">
                      <p className="text-muted-foreground">
                        Compensation Expectation
                      </p>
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
                      <p className="text-muted-foreground">Candidate Consent</p>
                      <p className="mt-1 font-semibold text-emerald-700">
                        {application.candidateConsentConfirmed
                          ? "Confirmed"
                          : "Recorded"}
                      </p>
                    </div>
                  </div>

                  {application.submissionSummary && (
                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-foreground">
                        Submission Summary
                      </p>
                      <p className="leading-relaxed text-muted-foreground">
                        {application.submissionSummary}
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {isOwnedByCurrentPartner && (
            <Card className="border-border bg-white py-5">
              <CardHeader className="px-5 sm:px-6">
                <CardTitle className="text-base">
                  Application Activity Timeline
                </CardTitle>
                <CardDescription className="text-xs">
                  Stage milestones and partner activity recorded for this
                  application.
                </CardDescription>
              </CardHeader>

              <CardContent className="px-5 sm:px-6">
                {timeline.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No timeline events recorded yet.
                  </p>
                ) : (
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
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Col: Next Step + Partner Notes */}
        <div className="space-y-6">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">Next Step</CardTitle>
              <CardDescription className="text-xs">
                {stageMeta.label} · Updated{" "}
                {formatRelativeTime(application.updatedAt, now)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 px-5 text-xs">
              <p className="leading-relaxed text-foreground">
                {application.nextStepNote ?? stageMeta.defaultNextStep}
              </p>
              {application.terminalReason && (
                <div className="rounded-md border border-border bg-muted/30 p-3">
                  <p className="font-semibold text-foreground">
                    Outcome Reason
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    {application.terminalReason}
                  </p>
                </div>
              )}
              {job && (
                <div className="border-t border-border pt-3 text-muted-foreground">
                  Job Status:{" "}
                  <strong className="font-semibold text-foreground">
                    {job.status}
                  </strong>
                  {job.status === "PAUSED" && !isTerminal && (
                    <p className="mt-1">
                      Existing applications continue progressing even while new
                      submissions for this role are paused.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {isOwnedByCurrentPartner && (
            <Card className="border-border bg-white py-5">
              <CardHeader className="px-5">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageSquarePlus className="size-4 text-primary" />
                  <span>Partner Notes</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Internal notes for TalentXO Operations only (not shared with the client).
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 px-5">
                {canAddNote ? (
                  <form onSubmit={handleSaveNote} className="space-y-2.5">
                    {noteFeedback && (
                      <p
                        className={
                          noteFeedback.ok
                            ? "flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-800"
                            : "rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800"
                        }
                      >
                        {noteFeedback.ok && (
                          <CheckCircle2 className="size-3.5 shrink-0" />
                        )}
                        <span>{noteFeedback.message}</span>
                      </p>
                    )}
                    <textarea
                      rows={3}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add candidate availability, interview prep notes, or compensation context..."
                      className="w-full rounded-md border border-input bg-white p-2.5 text-xs focus:border-primary focus:outline-none"
                    />
                    <Button type="submit" size="sm" className="w-full">
                      Save Partner Note
                    </Button>
                  </form>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Notes are locked once an application reaches a terminal
                    outcome.
                  </p>
                )}

                <Separator />

                {application.notes.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No partner notes added yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {application.notes.map((note) => (
                      <div
                        key={note.id}
                        className="rounded-lg border border-border bg-muted/20 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">
                            {note.authorName}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {formatRelativeTime(note.createdAt, now)}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-muted-foreground">
                          {note.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

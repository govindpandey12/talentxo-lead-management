import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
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
import {
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { ApplicationStageBadge } from "@/features/applications";
import {
  CompanyAvatar,
  JobPriorityBadge,
  JobStatusBadge,
} from "@/features/jobs";
import { JOB_STATUS_META } from "@/services/jobService";
import { formatDateTimeLabel, formatRelativeTime } from "@/services/leadService";
import { buildOpsJobMetricsMap } from "@/services/opsService";
import { useAppStore } from "@/store/useAppStore";
import { useWorkspaceStore, type ActionFeedback } from "@/store/useWorkspaceStore";
import type { JobStatus } from "@/types";

const JOB_STATUS_OPTIONS: JobStatus[] = ["OPEN", "PAUSED", "CLOSED"];

export function OpsJobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const location = useLocation();
  const activeRole = useAppStore((state) => state.activeRole);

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
  const changeJobStatusByOperations = useWorkspaceStore(
    (state) => state.changeJobStatusByOperations,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const [pendingStatus, setPendingStatus] = useState<JobStatus | null>(null);
  const [reason, setReason] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

  const now = useMemo(() => new Date(), []);
  const job = jobs.find((j) => j.id === jobId);

  if (!job) {
    return (
      <div className="space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/ops/jobs">
            <ArrowLeft className="size-4" />
            <span>Back to Job Management</span>
          </Link>
        </Button>
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <AlertCircle className="size-5" />
            </div>
            <h1 className="text-lg font-semibold text-foreground">
              Job not found
            </h1>
          </CardContent>
        </Card>
      </div>
    );
  }

  const metricsMap = buildOpsJobMetricsMap({
    partners,
    jobs,
    candidates,
    leads,
    assignments,
    applications,
    activities,
    followUps,
  });
  const m = metricsMap[job.id];
  const partnersById = Object.fromEntries(partners.map((p) => [p.id, p]));

  const jobLeads = leads.filter((l) => l.jobId === job.id);
  const jobApps = applications.filter((a) => a.jobId === job.id);
  const jobHistory = activities
    .filter((act) => act.jobId === job.id)
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );

  const handleOpenStatusChange = (nextStatus: JobStatus) => {
    setPendingStatus(nextStatus);
    setReason("");
    setModalError(null);
  };

  const handleConfirmStatusChange = (event: React.FormEvent) => {
    event.preventDefault();
    if (!pendingStatus) return;
    const res = changeJobStatusByOperations({
      jobId: job.id,
      nextStatus: pendingStatus,
      reason,
      actorRole: activeRole,
    });
    if (!res.ok) {
      setModalError(res.message);
      return;
    }
    setFeedback(res);
    setPendingStatus(null);
  };

  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "operations",
    currentPathname: location.pathname,
    canonicalParentTo: "/ops/jobs",
    canonicalParentLabel: "Job Management",
    canonicalBackLabel: "Back to Job Management",
    currentLabel: job.title,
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
          <Link to="/ops/audit">Inspect Audit Trail</Link>
        </Button>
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

      {/* Overview Header + Status Controls */}
      <Card className="border-border bg-white py-5">
        <CardContent className="space-y-5 px-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3.5">
              <CompanyAvatar
                companyName={job.companyName}
                brandAccent={job.companyBrandAccent}
                size="lg"
              />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
                    {job.title}
                  </h1>
                  <JobStatusBadge status={job.status} />
                  <JobPriorityBadge priority={job.priority} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {job.companyName} · {job.companyIndustry} ({job.companySize}) ·{" "}
                  {job.location} ({job.workMode}) · {job.experienceLabel}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {JOB_STATUS_OPTIONS.filter((s) => s !== job.status).map(
                (nextStatus) => (
                  <Button
                    key={nextStatus}
                    type="button"
                    size="sm"
                    variant={nextStatus === "OPEN" ? "default" : "outline"}
                    onClick={() => handleOpenStatusChange(nextStatus)}
                  >
                    {nextStatus === "OPEN"
                      ? "Reopen to OPEN"
                      : nextStatus === "PAUSED"
                        ? "Pause Job"
                        : "Close Job"}
                  </Button>
                ),
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Total Leads</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {m.totalLeadsCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Available Pool</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {m.availableLeadsCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Assigned Leads</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {m.assignedLeadsCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Active Partners</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {m.activePartnersCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Applications</p>
              <p className="mt-1 text-lg font-semibold text-foreground">
                {m.submittedApplicationsCount}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-3">
              <p className="text-muted-foreground">Hired</p>
              <p className="mt-1 text-lg font-semibold text-emerald-700">
                {m.hiredCount}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Description + Leads & Application Pipeline */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Role Description & Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 px-5 text-xs">
              <p className="text-sm leading-relaxed text-foreground">
                {job.overview}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {job.requiredSkills.map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
              <Separator />
              <div className="space-y-1">
                <p className="font-semibold text-foreground">Hiring Notes</p>
                <p className="text-muted-foreground">{job.hiringNotes}</p>
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-foreground">
                  Partner Instructions
                </p>
                <p className="text-muted-foreground">{job.partnerInstructions}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Lead Distribution & Partner Activity ({jobLeads.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              {jobLeads.map((lead) => {
                const leadLink = buildContextualLink({
                  destination: `/ops/leads/${lead.id}`,
                  returnTo: location.pathname,
                  returnLabel: `Back to Job: ${job.title}`,
                  allowedRole: "operations",
                  backKind: "record",
                  recordBreadcrumbLabel: job.title,
                  recordParentLabel: "Job Management",
                  recordParentTo: "/ops/jobs",
                });
                return (
                  <div
                    key={lead.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={leadLink.to}
                          state={leadLink.state}
                          className="font-semibold text-primary hover:underline"
                        >
                          {lead.candidateName}
                        </Link>
                        <LeadStatusBadge status={lead.status} />
                      </div>
                      <p className="mt-0.5 text-muted-foreground">
                        Owner:{" "}
                        {lead.partnerId
                          ? partnersById[lead.partnerId]?.name ?? lead.partnerId
                          : "Unassigned"}{" "}
                        · {lead.lastActivitySummary}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="ghost">
                      <Link to={leadLink.to} state={leadLink.state}>
                        <ExternalLink className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Application Pipeline & Job History */}
        <div className="space-y-6">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="text-base">
                Application Pipeline ({jobApps.length})
              </CardTitle>
              <CardDescription className="text-xs">
                All existing applications remain progressable by Operations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              {jobApps.length === 0 ? (
                <p className="text-muted-foreground">
                  No applications submitted for this job yet.
                </p>
              ) : (
                jobApps.map((app) => {
                  const appLink = buildContextualLink({
                    destination: `/ops/applications/${app.id}`,
                    returnTo: location.pathname,
                    returnLabel: `Back to Job: ${job.title}`,
                    allowedRole: "operations",
                    backKind: "record",
                    recordBreadcrumbLabel: job.title,
                    recordParentLabel: "Job Management",
                    recordParentTo: "/ops/jobs",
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
                          {app.candidateName}
                        </span>
                        <ApplicationStageBadge stage={app.stage} />
                      </div>
                      <p className="mt-1 text-muted-foreground">
                        Partner:{" "}
                        {partnersById[app.partnerId]?.name ?? app.partnerId} ·{" "}
                        {formatRelativeTime(app.updatedAt, now)}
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
                Job Activity History ({jobHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 px-5 text-xs">
              {jobHistory.length === 0 ? (
                <p className="text-muted-foreground">
                  No job status updates logged yet.
                </p>
              ) : (
                jobHistory.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border/80 p-2.5 space-y-1"
                  >
                    <p className="font-semibold text-foreground">
                      {item.summary}
                    </p>
                    <p className="text-muted-foreground">{item.detail}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {item.actorName ?? "System"} ·{" "}
                      {formatDateTimeLabel(item.timestamp)}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Job Status Change Confirmation Modal */}
      <Dialog
        open={pendingStatus !== null}
        onOpenChange={(next) => !next && setPendingStatus(null)}
        maxWidthClass="max-w-md"
      >
        {pendingStatus && (
          <>
            <DialogHeader
              title={`Confirm Job Status: ${job.status} → ${pendingStatus}`}
              description={`${job.title} (${job.companyName})`}
              onClose={() => setPendingStatus(null)}
            />
            <form onSubmit={handleConfirmStatusChange}>
              <DialogBody className="space-y-4 text-xs">
                {modalError && (
                  <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                    {modalError}
                  </div>
                )}

                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                  <div className="space-y-1 leading-relaxed">
                    <p className="font-semibold">
                      Operational Impact ({JOB_STATUS_META[pendingStatus].label})
                    </p>
                    {pendingStatus === "PAUSED" && (
                      <p>
                        New lead claims and new application submissions will be
                        blocked. Existing assignments and applications remain
                        intact and can continue progressing via Operations.
                      </p>
                    )}
                    {pendingStatus === "CLOSED" && (
                      <p>
                        New lead claims and new application submissions will be
                        blocked. Historical assignments and applications remain
                        intact; Operations can continue progressing existing
                        historical applications.
                      </p>
                    )}
                    {pendingStatus === "OPEN" && (
                      <p>
                        Eligible AVAILABLE leads become open for Partner claims
                        and submissions. Any leads previously closed with{" "}
                        <strong>JOB_CLOSED</strong> remain closed unless reopened
                        separately.
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-medium text-foreground">
                    Reason for Status Change{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Document client instruction, budget hold, or requisition reopening context..."
                    className="w-full rounded-md border border-input bg-white p-2.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setPendingStatus(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant={pendingStatus === "CLOSED" ? "destructive" : "default"}
                >
                  Confirm {pendingStatus}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </Dialog>
    </div>
  );
}

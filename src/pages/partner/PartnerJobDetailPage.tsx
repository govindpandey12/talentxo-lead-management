import { useEffect } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  FileText,
  GraduationCap,
  Info,
  Layers,
  MapPin,
  PauseCircle,
  Users,
  XCircle,
} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { DetailBreadcrumb } from "@/components/common/DetailBreadcrumb";
import { Badge } from "@/components/ui/badge";
import { resolveContextualNavigation } from "@/lib/routeContext";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  CompanyAvatar,
  JobPriorityBadge,
  JobStatusBadge,
} from "@/features/jobs";
import {
  calculateJobLeadMetrics,
  formatJobPostedDate,
  JOB_STATUS_META,
} from "@/services/jobService";
import { formatRelativeTime } from "@/services/leadService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { CandidateProfile } from "@/types";

export function PartnerJobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const location = useLocation();
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const job = jobs.find((item) => item.id === jobId);

  if (!job) {
    return (
      <div className="space-y-6">
        <div>
          <Button asChild variant="outline" size="sm">
            <Link to="/partner/jobs">
              <ArrowLeft className="size-4" />
              <span>Back to Explore Opportunities</span>
            </Link>
          </Button>
        </div>

        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <AlertCircle className="size-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-foreground">
                Job opportunity not found
              </h1>
              <p className="max-w-md text-sm text-muted-foreground">
                No role matching ID{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {jobId ?? "unknown"}
                </code>{" "}
                exists in the workspace catalog.
              </p>
            </div>
            <Button asChild size="sm" className="mt-1">
              <Link to="/partner/jobs">Return to Jobs Marketplace</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const candidatesById: Record<string, CandidateProfile> = {};
  for (const candidate of candidates) {
    candidatesById[candidate.id] = candidate;
  }

  const metrics = calculateJobLeadMetrics({
    job,
    leads,
    candidatesById,
    assignments,
    applications,
    currentPartnerId: DEMO_PARTNER_ID,
  });
  const statusMeta = JOB_STATUS_META[job.status];
  const isOpen = job.status === "OPEN";
  const isPaused = job.status === "PAUSED";
  const isClosed = job.status === "CLOSED";

  const availabilityStats = [
    {
      label: "Available Leads",
      value: metrics.availableLeadsCount,
      note: isOpen
        ? "Unclaimed candidates ready for discovery"
        : "Discovery paused/closed",
    },
    {
      label: "Candidates Assigned",
      value: metrics.assignedLeadsCount,
      note: `${metrics.activePartnersCount} active ${metrics.activePartnersCount === 1 ? "partner" : "partners"}`,
    },
    {
      label: "Currently Worked On",
      value: metrics.activeWorkLeadsCount,
      note: "Active outreach & discovery",
    },
    {
      label: "Submitted Applications",
      value: metrics.submittedApplicationsCount,
      note: "Client review & interviews",
    },
  ];

  const matchingCriteria = [
    { label: "Skills Alignment", detail: job.matchingGuidance.skills },
    { label: "Experience Profile", detail: job.matchingGuidance.experience },
    { label: "Industry Background", detail: job.matchingGuidance.industry },
    { label: "Location & Logistics", detail: job.matchingGuidance.location },
  ];

  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "partner",
    currentPathname: location.pathname,
    canonicalParentTo: "/partner/jobs",
    canonicalParentLabel: "Jobs",
    canonicalBackLabel: "Back to Explore Opportunities",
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

        {isOpen ? (
          <Button asChild size="sm">
            <Link to={`/partner/leads?jobId=${job.id}`}>
              <span>View Available Leads</span>
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        ) : (
          <Button size="sm" disabled title={statusMeta.description}>
            <span>
              {isPaused
                ? "New Lead Claims Paused"
                : "Role Closed for Discovery"}
            </span>
          </Button>
        )}
      </div>

      {/* Status notice banner for non-open roles */}
      {(isPaused || isClosed) && (
        <div
          className={
            isPaused
              ? "flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900"
              : "flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-100/80 px-4 py-3 text-xs text-slate-800"
          }
        >
          {isPaused ? (
            <PauseCircle className="mt-0.5 size-4 shrink-0 text-amber-700" />
          ) : (
            <XCircle className="mt-0.5 size-4 shrink-0 text-slate-600" />
          )}
          <div className="space-y-0.5">
            <p className="font-semibold">
              {isPaused ? "Requisition Paused" : "Requisition Closed"}
            </p>
            <p>{statusMeta.description}</p>
          </div>
        </div>
      )}

      {/* A. Job Overview */}
      <Card className="border-border bg-white py-5">
        <CardContent className="space-y-5 px-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-3.5">
              <CompanyAvatar
                companyName={job.companyName}
                brandAccent={job.companyBrandAccent}
                size="lg"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    {job.title}
                  </h1>
                  <JobStatusBadge status={job.status} />
                  <JobPriorityBadge priority={job.priority} />
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Building2 className="size-4 text-muted-foreground" />
                    {job.companyName}
                  </span>
                  <span>·</span>
                  <span>{job.companyIndustry}</span>
                  <span>·</span>
                  <span>{job.companySize}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground lg:text-right">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5" />
                <span>
                  Posted {formatJobPostedDate(job.postedAt)} (
                  {formatRelativeTime(job.postedAt)})
                </span>
              </span>
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Location & Work Mode
              </p>
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                <MapPin className="size-3.5 text-primary" />
                <span>
                  {job.location} ({job.workMode})
                </span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Experience
              </p>
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                <Briefcase className="size-3.5 text-primary" />
                <span>{job.experienceLabel}</span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Employment Type
              </p>
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                <Layers className="size-3.5 text-primary" />
                <span>{job.employmentType}</span>
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Compensation Range
              </p>
              <p className="text-sm font-medium text-foreground">
                {job.compensationRange ?? "Undisclosed (Executive band)"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* D. Lead Availability */}
      <Card className="border-border bg-white py-5">
        <CardHeader className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="size-4 text-primary" />
              <span>Lead Availability</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Live candidate pool and partner activity calculated from shared
              workspace leads.
            </CardDescription>
          </div>

          {isOpen ? (
            <Button asChild size="sm">
              <Link to={`/partner/leads?jobId=${job.id}`}>
                <span>View Available Leads ({metrics.availableLeadsCount})</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          ) : (
            <Badge variant="outline" className="text-xs">
              {isPaused ? "New lead claims paused" : "Requisition closed"}
            </Badge>
          )}
        </CardHeader>

        <CardContent className="px-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {availabilityStats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg border border-border bg-muted/25 p-3.5"
              >
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.note}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* B. Job Description */}
        <Card className="border-border bg-white py-5 lg:col-span-2">
          <CardHeader className="px-5 sm:px-6">
            <CardTitle className="flex items-center gap-2 text-base">
              <FileText className="size-4 text-primary" />
              <span>Job Description</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-5 px-5 sm:px-6">
            <div className="space-y-1.5">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Role Overview
              </h2>
              <p className="text-sm leading-relaxed text-foreground">
                {job.overview}
              </p>
            </div>

            <Separator />

            <div className="space-y-2">
              <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Key Responsibilities
              </h2>
              <ul className="space-y-2">
                {job.responsibilities.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-foreground"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Separator />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Required Skills
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {job.requiredSkills.map((skill) => (
                    <Badge key={skill} variant="secondary">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Preferred Skills
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {job.preferredSkills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-3">
              <div className="space-y-1">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Experience Expectations
                </h2>
                <p className="text-sm text-foreground">
                  {job.experienceExpectations}
                </p>
              </div>

              {job.qualifications && (
                <div className="space-y-1">
                  <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    <GraduationCap className="size-3.5" />
                    <span>Education & Qualifications</span>
                  </h2>
                  <p className="text-sm text-foreground">
                    {job.qualifications}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* C. Hiring Information + E. Matching Guidance */}
        <div className="space-y-6">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Info className="size-4 text-primary" />
                <span>Hiring Information</span>
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-4 px-5 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/25 p-3">
                <div>
                  <p className="text-xs text-muted-foreground">Positions</p>
                  <p className="font-semibold text-foreground">
                    {job.positionsCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Urgency</p>
                  <p className="font-semibold text-foreground">
                    {job.priority}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Timeline & Urgency Note
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {job.urgencyNote}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-foreground">
                  Hiring Notes
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {job.hiringNotes}
                </p>
              </div>

              <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                <p className="text-xs font-semibold text-foreground">
                  Partner Instructions
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {job.partnerInstructions}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Compass className="size-4 text-primary" />
                <span>Matching Guidance</span>
              </CardTitle>
              <CardDescription className="text-xs">
                What makes a candidate profile strong for this mandate.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3 px-5">
              {matchingCriteria.map((criterion) => (
                <div
                  key={criterion.label}
                  className="space-y-0.5 border-b border-border/60 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <p className="text-xs font-semibold text-foreground">
                    {criterion.label}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {criterion.detail}
                  </p>
                </div>
              ))}

              <div className="pt-2">
                {isOpen ? (
                  <Button asChild className="w-full" size="sm">
                    <Link to={`/partner/leads?jobId=${job.id}`}>
                      <span>View Available Leads</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                ) : (
                  <Button className="w-full" size="sm" disabled>
                    <span>
                      {isPaused
                        ? "Discovery Paused for This Role"
                        : "Role Closed"}
                    </span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

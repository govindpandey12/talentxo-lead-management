import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Lock,
  Mail,
  MapPin,
  Phone,
  Sparkles,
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
import { DEMO_PARTNER_ID, PARTNER_DIRECTORY } from "@/data/mockWorkspace";
import {
  ClaimConfirmDialog,
  LeadActivityTimeline,
  LeadAssignmentPanel,
  LeadWorkspaceActions,
  SubmitApplicationDialog,
} from "@/features/leads";
import {
  evaluateLeadClaimEligibility,
  getLatestAssignmentForLead,
  getVisibleCandidateContact,
} from "@/services/leadWorkflowService";
import {
  useWorkspaceStore,
  type ActionFeedback,
} from "@/store/useWorkspaceStore";

export function PartnerLeadDetailPage() {
  const { leadId } = useParams<{ leadId: string }>();
  const location = useLocation();

  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const activities = useWorkspaceStore((state) => state.activities);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  const claimLead = useWorkspaceStore((state) => state.claimLead);
  const logOutreach = useWorkspaceStore((state) => state.logOutreach);
  const recordCandidateResponse = useWorkspaceStore(
    (state) => state.recordCandidateResponse,
  );
  const scheduleFollowUp = useWorkspaceStore(
    (state) => state.scheduleFollowUp,
  );
  const updateLeadStatus = useWorkspaceStore(
    (state) => state.updateLeadStatus,
  );
  const releaseLead = useWorkspaceStore((state) => state.releaseLead);
  const submitLeadApplication = useWorkspaceStore(
    (state) => state.submitLeadApplication,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [confirmClaimOpen, setConfirmClaimOpen] = useState(false);
  const [submitAppOpen, setSubmitAppOpen] = useState(false);

  const now = useMemo(() => new Date(), []);

  const lead = leads.find((item) => item.id === leadId);

  if (!lead) {
    return (
      <div className="space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/partner/leads">
            <ArrowLeft className="size-4" />
            <span>Back to Leads Marketplace</span>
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
              <p className="max-w-md text-sm text-muted-foreground">
                No lead matching ID{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground">
                  {leadId ?? "unknown"}
                </code>{" "}
                exists in this workspace.
              </p>
            </div>
            <div className="mt-1 flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link to="/partner/leads">Return to Leads Marketplace</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/partner/day">Back to My Day</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const candidate = candidates.find((c) => c.id === lead.candidateId);
  const job = jobs.find((j) => j.id === lead.jobId);
  const assignment = getLatestAssignmentForLead(assignments, lead.id);
  const isOwnedByCurrentPartner =
    lead.partnerId === DEMO_PARTNER_ID && lead.status !== "AVAILABLE";

  const visibleContact = getVisibleCandidateContact(
    candidate,
    lead,
    DEMO_PARTNER_ID,
  );

  const eligibility = evaluateLeadClaimEligibility({
    lead,
    job,
    candidate,
    assignments,
    applications,
    currentPartnerId: DEMO_PARTNER_ID,
    partnerNames: PARTNER_DIRECTORY,
  });

  const isPeerOwnedLead =
    lead.partnerId !== null && lead.partnerId !== DEMO_PARTNER_ID;

  const leadActivities = isPeerOwnedLead
    ? []
    : activities
        .filter((act) => act.leadId === lead.id)
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        );

  const nav = resolveContextualNavigation({
    state: location.state,
    search: location.search,
    allowedRole: "partner",
    currentPathname: location.pathname,
    canonicalParentTo: "/partner/leads",
    canonicalParentLabel: "Leads",
    canonicalBackLabel: "Back to Leads",
    currentLabel: lead.candidateName,
  });

  const jobLink = buildContextualLink({
    destination: `/partner/jobs/${lead.jobId}`,
    returnTo: location.pathname,
    returnLabel: `Back to Lead: ${lead.candidateName}`,
    allowedRole: "partner",
    backKind: "record",
    recordBreadcrumbLabel: lead.candidateName,
    recordParentLabel: "Leads",
    recordParentTo: "/partner/leads",
  });

  const postSubmitAppLink = feedback?.applicationId
    ? buildContextualLink({
        destination: `/partner/applications/${feedback.applicationId}`,
        returnTo: location.pathname,
        returnLabel: `Back to Lead: ${lead.candidateName}`,
        allowedRole: "partner",
        backKind: "record",
        recordBreadcrumbLabel: lead.candidateName,
        recordParentLabel: "Leads",
        recordParentTo: "/partner/leads",
      })
    : null;

  return (
    <div className="space-y-6">
      <DetailBreadcrumb items={nav.breadcrumbs} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to={nav.backTo}>
              <ArrowLeft className="size-4" />
              <span>{nav.backLabel}</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/partner/day">Back to My Day</Link>
          </Button>
        </div>

        <Button asChild variant="outline" size="sm">
          <Link to={jobLink.to} state={jobLink.state}>
            <span>View Job: {lead.jobTitle}</span>
            <ExternalLink className="size-3.5" />
          </Link>
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className={
            feedback.ok
              ? "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900"
              : "flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          }
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="font-medium">{feedback.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {postSubmitAppLink && (
              <Button asChild size="sm" variant="outline" className="bg-white">
                <Link to={postSubmitAppLink.to} state={postSubmitAppLink.state}>
                  <span>View Application</span>
                  <ExternalLink className="size-3.5" />
                </Link>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFeedback(null)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Workspace Header */}
      <Card className="border-border bg-white py-5">
        <CardContent className="flex flex-col gap-4 px-5 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {lead.candidateName}
              </h1>
              <LeadStatusBadge status={lead.status} />
              <Badge variant="outline">{lead.matchRelevance} Match</Badge>
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              {candidate?.currentDesignation ?? lead.candidateTitle} at{" "}
              {candidate?.currentCompany ?? "Current company"} · Target:{" "}
              <span className="text-foreground">
                {lead.jobTitle} ({lead.clientName})
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" />
                {candidate?.location ?? lead.candidateLocation}
              </span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="size-3.5" />
                {candidate?.experienceLabel ?? "Verified experience"}
              </span>
              {candidate?.education && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="size-3.5" />
                  {candidate.education}
                </span>
              )}
            </div>
          </div>

          {/* Contact Box (strictly gated behind ownership) */}
          <div className="min-w-0 rounded-lg border border-border bg-muted/25 p-3.5 text-xs lg:w-80 lg:shrink-0">
            {visibleContact ? (
              <div className="space-y-2">
                <p className="font-semibold text-foreground">
                  Direct Contact (Unlocked)
                </p>
                <p className="flex min-w-0 items-start gap-2 text-foreground">
                  <Mail className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 break-all">{visibleContact.email}</span>
                </p>
                <p className="flex min-w-0 items-start gap-2 text-foreground">
                  <Phone className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 break-words">{visibleContact.phone}</span>
                </p>
                <p className="break-all text-muted-foreground">
                  {visibleContact.linkedinUrl}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2 text-muted-foreground">
                <Lock className="mt-0.5 size-4 shrink-0 text-slate-500" />
                <div>
                  <p className="font-semibold text-foreground">
                    Contact Details Protected
                  </p>
                  <p className="mt-0.5">
                    Phone, email, and LinkedIn details unlock only while you
                    hold an active claim on this lead.
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: A. Candidate Profile + C. Activity Timeline */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="border-border bg-white py-5">
            <CardHeader className="px-5 sm:px-6">
              <CardTitle className="text-base">Candidate Profile</CardTitle>
              <CardDescription className="text-xs">
                {candidate?.freshnessLabel ?? "Candidate profile summary"}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 px-5 sm:px-6">
              {candidate && (
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/20 p-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-muted-foreground">Notice Period</span>
                    <p className="mt-0.5 font-medium text-foreground">
                      {candidate.noticePeriod ?? "Not provided"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      Compensation Expectation
                    </span>
                    <p className="mt-0.5 font-medium text-foreground">
                      {candidate.compensationExpectation ?? "Not provided"}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Summary
                </h2>
                <p className="text-sm leading-relaxed text-foreground">
                  {candidate?.summary ?? lead.lastActivitySummary}
                </p>
              </div>

              <div className="space-y-2">
                <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                  Job-Specific Match Reasons
                </h2>
                <ul className="space-y-1.5">
                  {lead.matchReasons.map((reason) => (
                    <li
                      key={reason}
                      className="flex items-start gap-2 text-xs text-foreground"
                    >
                      <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Separator />

              {candidate && (
                <div className="space-y-2">
                  <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Skills & Experience ({candidate.experienceLabel})
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.skills.map((skill) => (
                      <Badge key={skill} variant="secondary">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {candidate && candidate.employmentHistory.length > 0 && (
                <div className="space-y-2.5">
                  <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                    Employment History
                  </h2>
                  <div className="space-y-2.5">
                    {candidate.employmentHistory.map((role) => (
                      <div
                        key={role.id}
                        className="rounded-lg border border-border/80 p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-semibold text-foreground">
                            {role.role} · {role.company}
                          </p>
                          <span className="text-muted-foreground">
                            {role.duration}
                          </span>
                        </div>
                        <p className="mt-1 text-muted-foreground">
                          {role.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {candidate?.education && (
                <div className="flex items-center gap-2 text-xs text-foreground">
                  <GraduationCap className="size-4 shrink-0 text-primary" />
                  <span>
                    <strong className="font-semibold">Education:</strong>{" "}
                    {candidate.education}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          <LeadActivityTimeline activities={leadActivities} now={now} />
        </div>

        {/* Right Column: B. Assignment Panel + D. Action Panel */}
        <div className="space-y-6">
          <LeadAssignmentPanel
            lead={lead}
            assignment={assignment}
            now={now}
          />

          <LeadWorkspaceActions
            lead={lead}
            isOwnedByCurrentPartner={isOwnedByCurrentPartner}
            eligibility={eligibility}
            onRequestClaim={() => setConfirmClaimOpen(true)}
            onRequestSubmitApplication={() => setSubmitAppOpen(true)}
            onLogOutreach={(params) =>
              logOutreach({ leadId: lead.id, ...params })
            }
            onRecordResponse={(params) =>
              recordCandidateResponse({ leadId: lead.id, ...params })
            }
            onScheduleFollowUp={(params) =>
              scheduleFollowUp({ leadId: lead.id, ...params })
            }
            onUpdateStatus={(params) =>
              updateLeadStatus({ leadId: lead.id, ...params })
            }
            onReleaseLead={(reasonNote) =>
              releaseLead({ leadId: lead.id, reasonNote })
            }
            onFeedback={setFeedback}
          />
        </div>
      </div>

      <ClaimConfirmDialog
        open={confirmClaimOpen}
        lead={lead}
        onCancel={() => setConfirmClaimOpen(false)}
        onConfirm={(targetLead) => {
          const res = claimLead(targetLead.id, DEMO_PARTNER_ID);
          setConfirmClaimOpen(false);
          setFeedback(res);
        }}
      />

      <SubmitApplicationDialog
        open={submitAppOpen}
        lead={lead}
        job={job}
        candidate={candidate}
        onClose={() => setSubmitAppOpen(false)}
        onSubmitApplication={(params) =>
          submitLeadApplication({
            leadId: lead.id,
            ...params,
          })
        }
        onSuccess={setFeedback}
      />
    </div>
  );
}

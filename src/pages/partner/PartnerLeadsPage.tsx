import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Users,
} from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  CandidatePreviewDialog,
  ClaimConfirmDialog,
  LeadsFilterBar,
  MarketplaceLeadCard,
  MyActiveLeadsTable,
} from "@/features/leads";
import { DEMO_PARTNER_ID, PARTNER_DIRECTORY } from "@/data/mockWorkspace";
import { useLeadsMarketplace } from "@/hooks/useLeadsMarketplace";
import { buildContextualLink } from "@/lib/routeContext";
import { evaluateLeadClaimEligibility } from "@/services/leadWorkflowService";
import type { Lead } from "@/types";

export function PartnerLeadsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    now,
    jobs,
    jobsById,
    candidatesById,
    assignments,
    applications,
    locations,
    filteredLeads,
    availablePoolCount,
    myActiveCount,
    filters,
    updateFilter,
    setTab,
    clearFilters,
    hasActiveFilters,
    claimLead,
  } = useLeadsMarketplace();

  const [previewLeadId, setPreviewLeadId] = useState<string | null>(null);
  const [confirmClaimLead, setConfirmClaimLead] = useState<Lead | null>(null);
  const PAGE_SIZE = 12;
  const page = useMemo(() => {
    const raw = Number.parseInt(searchParams.get("page") ?? "1", 10);
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }, [searchParams]);

  const setPage = (updater: number | ((prev: number) => number)) => {
    const nextPage = typeof updater === "function" ? updater(page) : updater;
    const clamped = Math.max(1, nextPage);
    const nextParams = new URLSearchParams(searchParams);
    if (clamped <= 1) {
      nextParams.delete("page");
    } else {
      nextParams.set("page", String(clamped));
    }
    setSearchParams(nextParams, { replace: true });
  };

  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedLeads = filteredLeads.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const currentListUrl = `${location.pathname}${location.search}`;
  const [claimBanner, setClaimBanner] = useState<{
    ok: boolean;
    message: string;
    leadId?: string;
  } | null>(null);

  const previewLead = previewLeadId
    ? filteredLeads.find((l) => l.id === previewLeadId) ?? null
    : null;

  const previewEligibility = previewLead
    ? evaluateLeadClaimEligibility({
        lead: previewLead,
        job: jobsById[previewLead.jobId],
        candidate: candidatesById[previewLead.candidateId],
        assignments,
        applications,
        currentPartnerId: DEMO_PARTNER_ID,
        partnerNames: PARTNER_DIRECTORY,
      })
    : null;

  const handleViewProfile = (lead: Lead) => {
    if (lead.partnerId === DEMO_PARTNER_ID && lead.isActive) {
      const target = buildContextualLink({
        destination: `/partner/leads/${lead.id}`,
        returnTo: currentListUrl,
        returnLabel: "Back to My Active Leads",
        allowedRole: "partner",
        backKind: "list",
      });
      navigate(target.to, { state: target.state });
      return;
    }
    setPreviewLeadId(lead.id);
  };

  const handleConfirmClaim = (lead: Lead) => {
    const result = claimLead(lead.id, DEMO_PARTNER_ID);
    setConfirmClaimLead(null);
    setPreviewLeadId(null);
    setClaimBanner({
      ok: result.ok,
      message: result.message,
      leadId: result.ok ? lead.id : undefined,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Available Candidate Leads"
        description="Discover relevant candidates across open roles and manage opportunities assigned to you."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {availablePoolCount} Available · {myActiveCount} Active
          </Badge>
        }
      />

      {claimBanner && (
        <div
          role="status"
          className={
            claimBanner.ok
              ? "flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
              : "flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
          }
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span className="font-medium">{claimBanner.message}</span>
          </div>
          <div className="flex items-center gap-2">
            {claimBanner.leadId && (
              (() => {
                const leadLink = buildContextualLink({
                  destination: `/partner/leads/${claimBanner.leadId}`,
                  returnTo: currentListUrl,
                  returnLabel: "Back to Leads Marketplace",
                  allowedRole: "partner",
                  backKind: "list",
                });
                return (
                  <Button asChild size="sm" variant="outline" className="bg-white">
                    <Link to={leadLink.to} state={leadLink.state}>
                      <span>Open Lead Workspace</span>
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </Button>
                );
              })()
            )}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setClaimBanner(null)}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <LeadsFilterBar
        filters={filters}
        jobs={jobs}
        locations={locations}
        resultCount={filteredLeads.length}
        hasActiveFilters={hasActiveFilters}
        availablePoolCount={availablePoolCount}
        myActiveCount={myActiveCount}
        onTabChange={setTab}
        onUpdateFilter={updateFilter}
        onClearFilters={clearFilters}
      />

      {filteredLeads.length === 0 ? (
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Users className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No candidate leads match your current filters
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                Adjust your search query, job filter, experience range, or
                status selection to inspect more opportunities.
              </p>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="mt-1 gap-1.5"
              >
                <RotateCcw className="size-3.5" />
                <span>Clear filters</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : filters.tab === "available" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {pagedLeads.map((lead) => {
              const candidate = candidatesById[lead.candidateId];
              const eligibility = evaluateLeadClaimEligibility({
                lead,
                job: jobsById[lead.jobId],
                candidate,
                assignments,
                applications,
                currentPartnerId: DEMO_PARTNER_ID,
                partnerNames: PARTNER_DIRECTORY,
              });
              return (
                <MarketplaceLeadCard
                  key={lead.id}
                  lead={lead}
                  candidate={candidate}
                  eligibility={eligibility}
                  now={now}
                  onViewProfile={handleViewProfile}
                />
              );
            })}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-white px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Page <strong className="text-foreground">{safePage}</strong> of{" "}
                <strong className="text-foreground">{totalPages}</strong> (
                {filteredLeads.length} eligible leads)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <MyActiveLeadsTable
            leads={pagedLeads}
            candidatesById={candidatesById}
            now={now}
          />
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-lg border border-border bg-white px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Page <strong className="text-foreground">{safePage}</strong> of{" "}
                <strong className="text-foreground">{totalPages}</strong> (
                {filteredLeads.length} active leads)
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-3.5" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <span>Next</span>
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <CandidatePreviewDialog
        open={previewLead !== null}
        lead={previewLead}
        candidate={
          previewLead ? candidatesById[previewLead.candidateId] : undefined
        }
        job={previewLead ? jobsById[previewLead.jobId] : undefined}
        eligibility={previewEligibility}
        onClose={() => setPreviewLeadId(null)}
        onRequestClaim={(leadToClaim) => setConfirmClaimLead(leadToClaim)}
      />

      <ClaimConfirmDialog
        open={confirmClaimLead !== null}
        lead={confirmClaimLead}
        onCancel={() => setConfirmClaimLead(null)}
        onConfirm={handleConfirmClaim}
      />
    </div>
  );
}

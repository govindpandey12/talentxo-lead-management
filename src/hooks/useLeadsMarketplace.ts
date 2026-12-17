import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  DEFAULT_MARKETPLACE_FILTERS,
  filterMarketplaceLeads,
  getUniqueLeadLocations,
  type LeadExperienceFilter,
  type LeadSortOption,
  type LeadsMarketplaceTab,
  type MarketplaceLeadFilterParams,
} from "@/services/leadService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { CandidateProfile, Job, LeadStatus, MatchRelevance } from "@/types";

const MY_ACTIVE_URL_FILTERS = new Set([
  "active",
  "outreach_due",
  "followups_today",
  "expiring",
]);

export function useLeadsMarketplace() {
  const [searchParams, setSearchParams] = useSearchParams();
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );
  const claimLead = useWorkspaceStore((state) => state.claimLead);

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const filters = useMemo<MarketplaceLeadFilterParams>(() => {
    const paramTab = searchParams.get("tab") as LeadsMarketplaceTab | null;
    const paramFilter = searchParams.get("filter");
    const hasQuickFromLegacyFilter = Boolean(
      paramFilter && MY_ACTIVE_URL_FILTERS.has(paramFilter),
    );
    const tab: LeadsMarketplaceTab =
      paramTab ?? (hasQuickFromLegacyFilter ? "my_active" : "available");
    const quick =
      searchParams.get("quick") ??
      (hasQuickFromLegacyFilter
        ? paramFilter === "active"
          ? "all"
          : paramFilter!
        : "all");

    return {
      ...DEFAULT_MARKETPLACE_FILTERS,
      tab,
      searchQuery: searchParams.get("q") ?? "",
      jobId: searchParams.get("jobId") ?? "all",
      experience:
        (searchParams.get("exp") as LeadExperienceFilter | null) ?? "all",
      location: searchParams.get("loc") ?? "all",
      status: (searchParams.get("status") as "all" | LeadStatus | null) ?? "all",
      relevance:
        (searchParams.get("rel") as "all" | MatchRelevance | null) ?? "all",
      activeQuickFilter: quick,
      sortBy: (searchParams.get("sort") as LeadSortOption | null) ?? "newest",
    };
  }, [searchParams]);

  const commitFilters = (nextFilters: MarketplaceLeadFilterParams) => {
    const nextParams = new URLSearchParams();
    if (nextFilters.tab !== "available") nextParams.set("tab", nextFilters.tab);
    if (nextFilters.searchQuery) nextParams.set("q", nextFilters.searchQuery);
    if (nextFilters.jobId !== "all") nextParams.set("jobId", nextFilters.jobId);
    if (nextFilters.experience !== "all") {
      nextParams.set("exp", nextFilters.experience);
    }
    if (nextFilters.location !== "all") nextParams.set("loc", nextFilters.location);
    if (nextFilters.status !== "all") nextParams.set("status", nextFilters.status);
    if (nextFilters.relevance !== "all") nextParams.set("rel", nextFilters.relevance);
    if (nextFilters.activeQuickFilter !== "all") {
      nextParams.set("quick", nextFilters.activeQuickFilter);
    }
    if (nextFilters.sortBy !== "newest") nextParams.set("sort", nextFilters.sortBy);
    setSearchParams(nextParams, { replace: true });
  };

  const now = useMemo(() => new Date(), []);

  const candidatesById = useMemo(() => {
    const map: Record<string, CandidateProfile> = {};
    for (const candidate of candidates) {
      map[candidate.id] = candidate;
    }
    return map;
  }, [candidates]);

  const jobsById = useMemo(() => {
    const map: Record<string, Job> = {};
    for (const job of jobs) {
      map[job.id] = job;
    }
    return map;
  }, [jobs]);

  const locations = useMemo(() => getUniqueLeadLocations(leads), [leads]);

  const availableFilteredLeads = useMemo(
    () =>
      filterMarketplaceLeads({
        leads,
        jobsById,
        candidatesById,
        assignments,
        applications,
        filters: {
          ...filters,
          tab: "available",
          activeQuickFilter: "all",
        },
        partnerId: DEMO_PARTNER_ID,
        now,
      }),
    [leads, jobsById, candidatesById, assignments, applications, filters, now],
  );

  const myActiveFilteredLeads = useMemo(
    () =>
      filterMarketplaceLeads({
        leads,
        jobsById,
        candidatesById,
        assignments,
        applications,
        filters: {
          ...filters,
          tab: "my_active",
        },
        partnerId: DEMO_PARTNER_ID,
        now,
      }),
    [leads, jobsById, candidatesById, assignments, applications, filters, now],
  );

  const filteredLeads =
    filters.tab === "available"
      ? availableFilteredLeads
      : myActiveFilteredLeads;

  const availablePoolCount = availableFilteredLeads.length;
  const myActiveCount = myActiveFilteredLeads.length;

  const updateFilter = <K extends keyof MarketplaceLeadFilterParams>(
    key: K,
    value: MarketplaceLeadFilterParams[K],
  ) => {
    commitFilters({ ...filters, [key]: value });
  };

  const setTab = (tab: LeadsMarketplaceTab) => {
    commitFilters({
      ...filters,
      tab,
      activeQuickFilter: "all",
      status: "all",
    });
  };

  const clearFilters = () => {
    commitFilters({
      ...DEFAULT_MARKETPLACE_FILTERS,
      tab: filters.tab,
    });
  };

  const hasActiveFilters =
    filters.searchQuery.trim() !== "" ||
    filters.jobId !== "all" ||
    filters.experience !== "all" ||
    filters.location !== "all" ||
    filters.status !== "all" ||
    filters.relevance !== "all" ||
    filters.activeQuickFilter !== "all" ||
    filters.sortBy !== "newest";

  return {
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
    updateFilter: updateFilter as <
      K extends keyof MarketplaceLeadFilterParams,
    >(
      key: K,
      value: MarketplaceLeadFilterParams[K],
    ) => void,
    setTab,
    clearFilters,
    hasActiveFilters,
    claimLead,
    setExperience: (v: LeadExperienceFilter) => updateFilter("experience", v),
    setSortBy: (v: LeadSortOption) => updateFilter("sortBy", v),
  };
}

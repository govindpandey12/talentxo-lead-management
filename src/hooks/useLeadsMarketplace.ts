import { useEffect, useMemo, useState } from "react";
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
import type { CandidateProfile, Job } from "@/types";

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

  const initialJobId = searchParams.get("jobId") ?? "all";
  const initialUrlFilter = searchParams.get("filter");

  const [filters, setFilters] = useState<MarketplaceLeadFilterParams>(() => {
    if (initialUrlFilter && MY_ACTIVE_URL_FILTERS.has(initialUrlFilter)) {
      return {
        ...DEFAULT_MARKETPLACE_FILTERS,
        tab: "my_active",
        activeQuickFilter:
          initialUrlFilter === "active" ? "all" : initialUrlFilter,
      };
    }
    return {
      ...DEFAULT_MARKETPLACE_FILTERS,
      tab: "available",
      jobId: initialJobId,
    };
  });

  // Sync URL query params when navigating from Jobs Marketplace or My Day
  useEffect(() => {
    const paramJobId = searchParams.get("jobId");
    const paramFilter = searchParams.get("filter");
    if (paramJobId) {
      setFilters((prev) => ({
        ...prev,
        tab: "available",
        jobId: paramJobId,
      }));
    } else if (paramFilter && MY_ACTIVE_URL_FILTERS.has(paramFilter)) {
      setFilters((prev) => ({
        ...prev,
        tab: "my_active",
        activeQuickFilter: paramFilter === "active" ? "all" : paramFilter,
      }));
    }
  }, [searchParams]);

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
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const setTab = (tab: LeadsMarketplaceTab) => {
    setFilters((prev) => ({
      ...prev,
      tab,
      activeQuickFilter: "all",
      status: "all",
    }));
  };

  const clearFilters = () => {
    setSearchParams({});
    setFilters((prev) => ({
      ...DEFAULT_MARKETPLACE_FILTERS,
      tab: prev.tab,
    }));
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

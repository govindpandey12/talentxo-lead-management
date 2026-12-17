import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  buildJobMetricsMap,
  DEFAULT_JOB_FILTERS,
  filterAndSortJobs,
  getUniqueJobLocations,
  hasActiveJobFilters,
  type ExperienceFilter,
  type JobFilterParams,
  type JobSortOption,
} from "@/services/jobService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { CandidateProfile, EmploymentType, JobStatus } from "@/types";

export type JobsViewMode = "grid" | "list";

export function useJobsMarketplace() {
  const [searchParams, setSearchParams] = useSearchParams();
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  const filters = useMemo<JobFilterParams>(
    () => ({
      searchQuery: searchParams.get("q") ?? DEFAULT_JOB_FILTERS.searchQuery,
      location: searchParams.get("location") ?? DEFAULT_JOB_FILTERS.location,
      experience:
        (searchParams.get("exp") as ExperienceFilter | null) ??
        DEFAULT_JOB_FILTERS.experience,
      employmentType:
        (searchParams.get("type") as "all" | EmploymentType | null) ??
        DEFAULT_JOB_FILTERS.employmentType,
      status:
        (searchParams.get("status") as "all" | JobStatus | null) ??
        DEFAULT_JOB_FILTERS.status,
      sortBy:
        (searchParams.get("sort") as JobSortOption | null) ??
        DEFAULT_JOB_FILTERS.sortBy,
    }),
    [searchParams],
  );

  const viewMode: JobsViewMode =
    searchParams.get("view") === "list" ? "list" : "grid";

  const commitParams = (nextFilters: JobFilterParams, nextView: JobsViewMode) => {
    const next = new URLSearchParams();
    if (nextFilters.searchQuery) next.set("q", nextFilters.searchQuery);
    if (nextFilters.location !== "all") next.set("location", nextFilters.location);
    if (nextFilters.experience !== "all") next.set("exp", nextFilters.experience);
    if (nextFilters.employmentType !== "all") {
      next.set("type", nextFilters.employmentType);
    }
    if (nextFilters.status !== "all") next.set("status", nextFilters.status);
    if (nextFilters.sortBy !== "newest") next.set("sort", nextFilters.sortBy);
    if (nextView === "list") next.set("view", "list");
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const candidatesById = useMemo(() => {
    const map: Record<string, CandidateProfile> = {};
    for (const candidate of candidates) {
      map[candidate.id] = candidate;
    }
    return map;
  }, [candidates]);

  const metricsByJobId = useMemo(
    () =>
      buildJobMetricsMap({
        jobs,
        leads,
        candidatesById,
        assignments,
        applications,
        currentPartnerId: DEMO_PARTNER_ID,
      }),
    [jobs, leads, candidatesById, assignments, applications],
  );

  const locations = useMemo(() => getUniqueJobLocations(jobs), [jobs]);

  const filteredJobs = useMemo(
    () => filterAndSortJobs(jobs, metricsByJobId, filters),
    [jobs, metricsByJobId, filters],
  );

  const openJobsCount = useMemo(
    () => jobs.filter((job) => job.status === "OPEN").length,
    [jobs],
  );

  const updateFilter = <K extends keyof JobFilterParams>(
    key: K,
    value: JobFilterParams[K],
  ) => {
    commitParams({ ...filters, [key]: value }, viewMode);
  };

  const setViewMode = (nextView: JobsViewMode) => {
    commitParams(filters, nextView);
  };

  const clearFilters = () => {
    commitParams(DEFAULT_JOB_FILTERS, viewMode);
  };

  return {
    jobs: filteredJobs,
    totalJobsCount: jobs.length,
    openJobsCount,
    metricsByJobId,
    locations,
    filters,
    updateFilter,
    clearFilters,
    hasActiveFilters: hasActiveJobFilters(filters),
    viewMode,
    setViewMode,
  };
}

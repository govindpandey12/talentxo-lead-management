import { useEffect, useMemo, useState } from "react";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  buildJobMetricsMap,
  DEFAULT_JOB_FILTERS,
  filterAndSortJobs,
  getUniqueJobLocations,
  hasActiveJobFilters,
  type JobFilterParams,
} from "@/services/jobService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { CandidateProfile } from "@/types";

export type JobsViewMode = "grid" | "list";

export function useJobsMarketplace() {
  const jobs = useWorkspaceStore((state) => state.jobs);
  const candidates = useWorkspaceStore((state) => state.candidates);
  const leads = useWorkspaceStore((state) => state.leads);
  const assignments = useWorkspaceStore((state) => state.assignments);
  const applications = useWorkspaceStore((state) => state.applications);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  const [filters, setFilters] = useState<JobFilterParams>(DEFAULT_JOB_FILTERS);
  const [viewMode, setViewMode] = useState<JobsViewMode>("grid");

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
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(DEFAULT_JOB_FILTERS);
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

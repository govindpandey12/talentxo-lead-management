import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  calculateApplicationMetrics,
  DEFAULT_APPLICATION_FILTERS,
  filterAndSortApplications,
  hasActiveApplicationFilters,
  type ApplicationFilterParams,
  type ApplicationLifecycleFilter,
  type ApplicationSortOption,
} from "@/services/applicationService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { ApplicationStage } from "@/types";

export function useApplications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const applications = useWorkspaceStore((state) => state.applications);
  const jobs = useWorkspaceStore((state) => state.jobs);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const filters = useMemo<ApplicationFilterParams>(() => {
    const paramFilter = searchParams.get("filter");
    const lifecycleParam = searchParams.get(
      "lifecycle",
    ) as ApplicationLifecycleFilter | null;
    const lifecycle: ApplicationLifecycleFilter =
      lifecycleParam ??
      (paramFilter === "in_progress" ? "active" : DEFAULT_APPLICATION_FILTERS.lifecycle);

    return {
      ...DEFAULT_APPLICATION_FILTERS,
      searchQuery: searchParams.get("q") ?? DEFAULT_APPLICATION_FILTERS.searchQuery,
      stage:
        (searchParams.get("stage") as "all" | ApplicationStage | null) ??
        DEFAULT_APPLICATION_FILTERS.stage,
      jobId: searchParams.get("jobId") ?? DEFAULT_APPLICATION_FILTERS.jobId,
      lifecycle,
      sortBy:
        (searchParams.get("sort") as ApplicationSortOption | null) ??
        DEFAULT_APPLICATION_FILTERS.sortBy,
    };
  }, [searchParams]);

  const filteredApplications = useMemo(
    () =>
      filterAndSortApplications({
        applications,
        filters,
        partnerId: DEMO_PARTNER_ID,
      }),
    [applications, filters],
  );

  const metrics = useMemo(
    () => calculateApplicationMetrics(filteredApplications),
    [filteredApplications],
  );

  const updateFilter = <K extends keyof ApplicationFilterParams>(
    key: K,
    value: ApplicationFilterParams[K],
  ) => {
    const nextFilters = { ...filters, [key]: value };
    const nextParams = new URLSearchParams();
    if (nextFilters.searchQuery) nextParams.set("q", nextFilters.searchQuery);
    if (nextFilters.stage !== "all") nextParams.set("stage", nextFilters.stage);
    if (nextFilters.jobId !== "all") nextParams.set("jobId", nextFilters.jobId);
    if (nextFilters.lifecycle !== "all") {
      nextParams.set("lifecycle", nextFilters.lifecycle);
    }
    if (nextFilters.sortBy !== "latest_submission") {
      nextParams.set("sort", nextFilters.sortBy);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return {
    applications: filteredApplications,
    metrics,
    jobs,
    filters,
    updateFilter,
    clearFilters,
    hasActiveFilters: hasActiveApplicationFilters(filters),
  };
}

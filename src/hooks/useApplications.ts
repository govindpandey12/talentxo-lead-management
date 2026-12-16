import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  calculateApplicationMetrics,
  DEFAULT_APPLICATION_FILTERS,
  filterAndSortApplications,
  hasActiveApplicationFilters,
  type ApplicationFilterParams,
} from "@/services/applicationService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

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

  const initialUrlFilter = searchParams.get("filter");

  const [filters, setFilters] = useState<ApplicationFilterParams>(() => {
    if (initialUrlFilter === "in_progress") {
      return { ...DEFAULT_APPLICATION_FILTERS, lifecycle: "active" };
    }
    return DEFAULT_APPLICATION_FILTERS;
  });

  useEffect(() => {
    const paramFilter = searchParams.get("filter");
    if (paramFilter === "in_progress") {
      setFilters((prev) => ({ ...prev, lifecycle: "active" }));
    }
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
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setSearchParams({});
    setFilters(DEFAULT_APPLICATION_FILTERS);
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

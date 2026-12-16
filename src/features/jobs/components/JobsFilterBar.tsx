import { LayoutGrid, List, RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { JobsViewMode } from "@/hooks/useJobsMarketplace";
import { cn } from "@/lib/utils";
import {
  EXPERIENCE_FILTER_OPTIONS,
  type ExperienceFilter,
  type JobFilterParams,
  type JobSortOption,
} from "@/services/jobService";
import type { EmploymentType, JobStatus } from "@/types";

interface JobsFilterBarProps {
  filters: JobFilterParams;
  locations: string[];
  hasActiveFilters: boolean;
  viewMode: JobsViewMode;
  resultCount: number;
  totalCount: number;
  onUpdateFilter: <K extends keyof JobFilterParams>(
    key: K,
    value: JobFilterParams[K],
  ) => void;
  onClearFilters: () => void;
  onViewModeChange: (mode: JobsViewMode) => void;
}

const selectClassName =
  "h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none";

export function JobsFilterBar({
  filters,
  locations,
  hasActiveFilters,
  viewMode,
  resultCount,
  totalCount,
  onUpdateFilter,
  onClearFilters,
  onViewModeChange,
}: JobsFilterBarProps) {
  return (
    <Card className="border-border bg-white py-4">
      <CardContent className="space-y-3 px-4 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={filters.searchQuery}
              onChange={(e) => onUpdateFilter("searchQuery", e.target.value)}
              placeholder="Search by job title, company, or skill (e.g. Go, Razorpay, Kubernetes)..."
              aria-label="Search opportunities"
              className="h-9 w-full rounded-md border border-input bg-white pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
            />
            {filters.searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onUpdateFilter("searchQuery", "")}
                aria-label="Clear search query"
                className="absolute top-1/2 right-1 size-7 -translate-y-1/2 text-muted-foreground"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <select
                value={filters.sortBy}
                onChange={(e) =>
                  onUpdateFilter("sortBy", e.target.value as JobSortOption)
                }
                aria-label="Sort opportunities"
                className={selectClassName}
              >
                <option value="newest">Sort: Newest</option>
                <option value="oldest">Sort: Oldest</option>
                <option value="relevant">Sort: Most Relevant</option>
              </select>
            </div>

            <div
              className="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5"
              role="group"
              aria-label="Layout view"
            >
              <button
                type="button"
                onClick={() => onViewModeChange("grid")}
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-sm transition-colors",
                  viewMode === "grid"
                    ? "bg-white text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange("list")}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-sm transition-colors",
                  viewMode === "list"
                    ? "bg-white text-primary shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <select
            value={filters.location}
            onChange={(e) => onUpdateFilter("location", e.target.value)}
            aria-label="Filter by location"
            className={selectClassName}
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={filters.experience}
            onChange={(e) =>
              onUpdateFilter("experience", e.target.value as ExperienceFilter)
            }
            aria-label="Filter by experience"
            className={selectClassName}
          >
            {EXPERIENCE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={filters.employmentType}
            onChange={(e) =>
              onUpdateFilter(
                "employmentType",
                e.target.value as "all" | EmploymentType,
              )
            }
            aria-label="Filter by employment type"
            className={selectClassName}
          >
            <option value="all">All Employment Types</option>
            <option value="Full-time">Full-time</option>
            <option value="Contract">Contract</option>
            <option value="Advisory">Advisory</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) =>
              onUpdateFilter("status", e.target.value as "all" | JobStatus)
            }
            aria-label="Filter by job status"
            className={selectClassName}
          >
            <option value="all">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="PAUSED">Paused</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            <strong className="font-semibold text-foreground">
              {resultCount}
            </strong>{" "}
            of {totalCount} roles
          </span>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-7 gap-1.5 px-2.5 text-xs text-primary hover:bg-accent hover:text-primary"
            >
              <RotateCcw className="size-3" />
              <span>Clear all filters</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

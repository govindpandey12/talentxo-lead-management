import { RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  APPLICATION_STAGE_META,
  type ApplicationFilterParams,
  type ApplicationLifecycleFilter,
  type ApplicationSortOption,
} from "@/services/applicationService";
import type { ApplicationStage, Job } from "@/types";

interface ApplicationsFilterBarProps {
  filters: ApplicationFilterParams;
  jobs: Job[];
  resultCount: number;
  hasActiveFilters: boolean;
  onUpdateFilter: <K extends keyof ApplicationFilterParams>(
    key: K,
    value: ApplicationFilterParams[K],
  ) => void;
  onClearFilters: () => void;
}

const selectClass =
  "h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none";

const STAGES: ApplicationStage[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "INTERVIEW",
  "OFFER",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

export function ApplicationsFilterBar({
  filters,
  jobs,
  resultCount,
  hasActiveFilters,
  onUpdateFilter,
  onClearFilters,
}: ApplicationsFilterBarProps) {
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
              placeholder="Search by candidate, job title, or company..."
              aria-label="Search applications"
              className="h-9 w-full rounded-md border border-input bg-white pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
            />
            {filters.searchQuery && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onUpdateFilter("searchQuery", "")}
                aria-label="Clear search"
                className="absolute top-1/2 right-1 size-7 -translate-y-1/2 text-muted-foreground"
              >
                <X className="size-3.5" />
              </Button>
            )}
          </div>

          <div className="w-full lg:w-52">
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onUpdateFilter(
                  "sortBy",
                  e.target.value as ApplicationSortOption,
                )
              }
              aria-label="Sort applications"
              className={selectClass}
            >
              <option value="latest_submission">Sort: Latest Submission</option>
              <option value="latest_update">Sort: Latest Update</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <select
            value={filters.stage}
            onChange={(e) =>
              onUpdateFilter(
                "stage",
                e.target.value as "all" | ApplicationStage,
              )
            }
            aria-label="Filter by stage"
            className={selectClass}
          >
            <option value="all">All Stages</option>
            {STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {APPLICATION_STAGE_META[stage].label}
              </option>
            ))}
          </select>

          <select
            value={filters.jobId}
            onChange={(e) => onUpdateFilter("jobId", e.target.value)}
            aria-label="Filter by job"
            className={selectClass}
          >
            <option value="all">All Jobs</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title} ({job.companyName})
              </option>
            ))}
          </select>

          <select
            value={filters.lifecycle}
            onChange={(e) =>
              onUpdateFilter(
                "lifecycle",
                e.target.value as ApplicationLifecycleFilter,
              )
            }
            aria-label="Filter active vs terminal applications"
            className={selectClass}
          >
            <option value="all">All Applications (Active & Terminal)</option>
            <option value="active">Active Only</option>
            <option value="terminal">Terminal Outcomes Only</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            <strong className="font-semibold text-foreground">
              {resultCount}
            </strong>{" "}
            {resultCount === 1 ? "application" : "applications"}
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
              <span>Clear filters</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

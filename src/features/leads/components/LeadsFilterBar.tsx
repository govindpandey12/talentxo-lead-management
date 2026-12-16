import { RotateCcw, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type {
  LeadExperienceFilter,
  LeadSortOption,
  LeadsMarketplaceTab,
  MarketplaceLeadFilterParams,
} from "@/services/leadService";
import type { Job, LeadStatus, MatchRelevance } from "@/types";

interface LeadsFilterBarProps {
  filters: MarketplaceLeadFilterParams;
  jobs: Job[];
  locations: string[];
  resultCount: number;
  hasActiveFilters: boolean;
  availablePoolCount: number;
  myActiveCount: number;
  onTabChange: (tab: LeadsMarketplaceTab) => void;
  onUpdateFilter: <K extends keyof MarketplaceLeadFilterParams>(
    key: K,
    value: MarketplaceLeadFilterParams[K],
  ) => void;
  onClearFilters: () => void;
}

const selectClass =
  "h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none";

const ACTIVE_QUICK_FILTERS = [
  { value: "all", label: "All Active" },
  { value: "outreach_due", label: "Outreach Due" },
  { value: "contacted", label: "Contacted" },
  { value: "engaged", label: "Engaged" },
  { value: "qualified", label: "Qualified" },
  { value: "expiring", label: "Expiring Soon" },
];

export function LeadsFilterBar({
  filters,
  jobs,
  locations,
  resultCount,
  hasActiveFilters,
  availablePoolCount,
  myActiveCount,
  onTabChange,
  onUpdateFilter,
  onClearFilters,
}: LeadsFilterBarProps) {
  return (
    <Card className="border-border bg-white py-4">
      <CardContent className="space-y-3.5 px-4 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
            role="tablist"
            aria-label="Leads views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={filters.tab === "available"}
              onClick={() => onTabChange("available")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                filters.tab === "available"
                  ? "bg-white text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              Available Pool ({availablePoolCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filters.tab === "my_active"}
              onClick={() => onTabChange("my_active")}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                filters.tab === "my_active"
                  ? "bg-white text-primary shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              My Active Leads ({myActiveCount})
            </button>
          </div>

          <div className="w-full sm:w-48">
            <select
              value={filters.sortBy}
              onChange={(e) =>
                onUpdateFilter("sortBy", e.target.value as LeadSortOption)
              }
              aria-label="Sort leads"
              className={selectClass}
            >
              <option value="newest">Sort: Newest</option>
              <option value="relevant">Sort: Most Relevant</option>
              <option value="assignment_date">Sort: Assignment Date</option>
            </select>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={filters.searchQuery}
            onChange={(e) => onUpdateFilter("searchQuery", e.target.value)}
            placeholder="Search by candidate name, skills, current company, or target job..."
            aria-label="Search leads"
            className="h-9 w-full rounded-md border border-input bg-white pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
          />
          {filters.searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onUpdateFilter("searchQuery", "")}
              aria-label="Clear lead search"
              className="absolute top-1/2 right-1 size-7 -translate-y-1/2 text-muted-foreground"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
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
            value={filters.experience}
            onChange={(e) =>
              onUpdateFilter(
                "experience",
                e.target.value as LeadExperienceFilter,
              )
            }
            aria-label="Filter by experience"
            className={selectClass}
          >
            <option value="all">All Experience</option>
            <option value="0-5">0–5 yrs</option>
            <option value="5-9">5–9 yrs</option>
            <option value="9-12">9–12 yrs</option>
            <option value="12+">12+ yrs</option>
          </select>

          <select
            value={filters.location}
            onChange={(e) => onUpdateFilter("location", e.target.value)}
            aria-label="Filter by location"
            className={selectClass}
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) =>
              onUpdateFilter("status", e.target.value as "all" | LeadStatus)
            }
            aria-label="Filter by lead status"
            className={selectClass}
          >
            <option value="all">All Lead Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="CLAIMED">Claimed</option>
            <option value="CONTACTED">Contacted</option>
            <option value="INTERESTED">Interested</option>
            <option value="QUALIFIED">Qualified</option>
            <option value="SUBMITTED">Submitted</option>
            <option value="CLOSED">Closed</option>
          </select>

          <select
            value={filters.relevance}
            onChange={(e) =>
              onUpdateFilter(
                "relevance",
                e.target.value as "all" | MatchRelevance,
              )
            }
            aria-label="Filter by match relevance"
            className={selectClass}
          >
            <option value="all">All Match Relevance</option>
            <option value="High">High Relevance</option>
            <option value="Strong">Strong Relevance</option>
            <option value="Moderate">Moderate Relevance</option>
          </select>
        </div>

        {filters.tab === "my_active" && (
          <div
            className="flex flex-wrap items-center gap-1.5 pt-0.5"
            role="group"
            aria-label="Active lead stage filters"
          >
            {ACTIVE_QUICK_FILTERS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onUpdateFilter("activeQuickFilter", opt.value)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  filters.activeQuickFilter === opt.value
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-white text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
          <span>
            Showing{" "}
            <strong className="font-semibold text-foreground">
              {resultCount}
            </strong>{" "}
            {resultCount === 1 ? "lead" : "leads"}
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

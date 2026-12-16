import { Briefcase, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  JobCard,
  JobListView,
  JobsFilterBar,
} from "@/features/jobs";
import { useJobsMarketplace } from "@/hooks/useJobsMarketplace";

export function PartnerJobsPage() {
  const {
    jobs,
    totalJobsCount,
    openJobsCount,
    metricsByJobId,
    locations,
    filters,
    updateFilter,
    clearFilters,
    hasActiveFilters,
    viewMode,
    setViewMode,
  } = useJobsMarketplace();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Explore Opportunities"
        description="Discover open roles, understand hiring requirements and find relevant candidate opportunities."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {openJobsCount} Open Roles
          </Badge>
        }
      />

      <JobsFilterBar
        filters={filters}
        locations={locations}
        hasActiveFilters={hasActiveFilters}
        viewMode={viewMode}
        resultCount={jobs.length}
        totalCount={totalJobsCount}
        onUpdateFilter={updateFilter}
        onClearFilters={clearFilters}
        onViewModeChange={setViewMode}
      />

      {jobs.length === 0 ? (
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Briefcase className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No opportunities match your filters
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                Try broadening your keyword search or clearing active location,
                experience, employment type, or status filters.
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
                <span>Clear all filters</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              metrics={
                metricsByJobId[job.id] ?? {
                  availableLeadsCount: 0,
                  assignedLeadsCount: 0,
                  activeWorkLeadsCount: 0,
                  submittedApplicationsCount: 0,
                  activePartnersCount: 0,
                }
              }
            />
          ))}
        </div>
      ) : (
        <JobListView jobs={jobs} metricsByJobId={metricsByJobId} />
      )}
    </div>
  );
}

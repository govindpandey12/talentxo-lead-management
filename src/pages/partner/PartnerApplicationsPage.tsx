import { ClipboardList, RotateCcw } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  ApplicationMetricsCards,
  ApplicationsFilterBar,
  ApplicationsTable,
} from "@/features/applications";
import { useApplications } from "@/hooks/useApplications";

export function PartnerApplicationsPage() {
  const {
    applications,
    metrics,
    jobs,
    filters,
    updateFilter,
    clearFilters,
    hasActiveFilters,
  } = useApplications();

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        description="Track submitted candidate applications, monitor client review progression, and follow active outcomes."
        badge={
          <Badge variant="outline" className="bg-white font-medium">
            {metrics.activeCount} Active · {metrics.totalCount} Total
          </Badge>
        }
      />

      <ApplicationMetricsCards metrics={metrics} />

      <ApplicationsFilterBar
        filters={filters}
        jobs={jobs}
        resultCount={applications.length}
        hasActiveFilters={hasActiveFilters}
        onUpdateFilter={updateFilter}
        onClearFilters={clearFilters}
      />

      {applications.length === 0 ? (
        <Card className="border-dashed border-border bg-white py-12">
          <CardContent className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <ClipboardList className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-foreground">
                No applications match your filters
              </p>
              <p className="max-w-md text-xs text-muted-foreground">
                Adjust your search query, stage, job, or lifecycle filter to
                inspect submitted candidate applications.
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
                <span>Clear filters</span>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <ApplicationsTable applications={applications} />
      )}
    </div>
  );
}

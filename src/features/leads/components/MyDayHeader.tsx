import { Calendar, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatDashboardDate,
  getGreetingForHour,
} from "@/services/leadService";

interface MyDayHeaderProps {
  partnerName: string;
  now: Date;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function MyDayHeader({
  partnerName,
  now,
  searchQuery,
  onSearchChange,
}: MyDayHeaderProps) {
  const greeting = getGreetingForHour(now);
  const formattedDate = formatDashboardDate(now);

  return (
    <div className="flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-white px-2.5 py-1 text-foreground">
            <Calendar className="size-3.5 text-primary" />
            <span>{formattedDate}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {greeting}, <strong className="font-semibold text-foreground">{partnerName}</strong>
          </span>
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          My Day
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Your daily workspace for managing candidate opportunities and moving
          the right talent forward.
        </p>
      </div>

      <div className="relative w-full lg:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search candidate, job, or client..."
          aria-label="Filter My Day items"
          className="h-9 w-full rounded-md border border-input bg-white pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none"
        />
        {searchQuery && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute top-1/2 right-1 size-7 -translate-y-1/2 text-muted-foreground"
          >
            <X className="size-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}

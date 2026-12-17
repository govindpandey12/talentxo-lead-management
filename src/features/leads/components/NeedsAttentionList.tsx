import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Info,
  ShieldAlert,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { LeadStatusBadge } from "@/components/common/LeadStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AttentionFilter } from "@/hooks/usePartnerDashboard";
import { buildContextualLink } from "@/lib/routeContext";
import { cn } from "@/lib/utils";
import type { AttentionItem } from "@/types";

interface NeedsAttentionListProps {
  items: AttentionItem[];
  totalCount: number;
  filter: AttentionFilter;
  onFilterChange: (filter: AttentionFilter) => void;
}

export function NeedsAttentionList({
  items,
  totalCount,
  filter,
  onFilterChange,
}: NeedsAttentionListProps) {
  const location = useLocation();
  const returnTo = `${location.pathname}${location.search}`;
  const filterOptions: { value: AttentionFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "overdue", label: "Overdue" },
    { value: "upcoming", label: "Upcoming" },
  ];

  return (
    <Card className="border-border bg-white py-5">
      <CardHeader className="flex flex-col gap-3 px-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base font-semibold text-foreground">
              Needs Attention
            </CardTitle>
            <Badge variant="secondary" className="font-semibold">
              {items.length}
              {items.length !== totalCount ? ` of ${totalCount}` : ""}
            </Badge>
          </div>
          <CardDescription className="text-xs">
            First meaningful activity is due within 24 hours of assignment.
            Missed deadlines raise an overdue flag without revoking ownership.
          </CardDescription>
        </div>

        <div
          className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5"
          role="group"
          aria-label="Filter attention items"
        >
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onFilterChange(option.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                filter === option.value
                  ? "bg-white text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="px-5">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              No items match the current filter
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Adjust your search or severity filter to view all leads needing
              action.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => {
              const isOverdue = item.severity === "overdue";
              const leadLink = buildContextualLink({
                destination: `/partner/leads/${item.lead.id}`,
                returnTo,
                returnLabel: "Back to My Day",
                allowedRole: "partner",
                backKind: "list",
              });

              return (
                <div
                  key={item.id}
                  className={cn(
                    "flex flex-col gap-3 rounded-lg border p-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between",
                    isOverdue
                      ? "border-rose-200 border-l-4 border-l-rose-600 bg-rose-50/40"
                      : "border-border border-l-4 border-l-amber-500 bg-white hover:border-blue-200",
                  )}
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                          isOverdue
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800",
                        )}
                      >
                        {isOverdue ? (
                          <ShieldAlert className="size-3" />
                        ) : (
                          <Clock className="size-3" />
                        )}
                        {item.badgeLabel}
                      </span>

                      <LeadStatusBadge status={item.lead.status} />

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-medium",
                          isOverdue ? "text-rose-700" : "text-amber-700",
                        )}
                      >
                        {isOverdue && <AlertTriangle className="size-3" />}
                        {item.deadlineLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <Link
                        to={leadLink.to}
                        state={leadLink.state}
                        className="text-sm font-semibold text-foreground hover:text-primary hover:underline"
                      >
                        {item.lead.candidateName}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {item.lead.jobTitle} · {item.lead.clientName}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {item.title}:
                      </span>{" "}
                      {item.detail}
                    </p>

                    {item.ownershipRetainedNotice && (
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-800">
                        <Info className="size-3 shrink-0" />
                        <span>{item.ownershipRetainedNotice}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center justify-end">
                    <Button
                      asChild
                      size="sm"
                      variant={isOverdue ? "default" : "outline"}
                      className={cn(
                        isOverdue &&
                          "bg-rose-600 text-white hover:bg-rose-700",
                      )}
                    >
                      <Link to={leadLink.to} state={leadLink.state}>
                        <span>{item.actionLabel}</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

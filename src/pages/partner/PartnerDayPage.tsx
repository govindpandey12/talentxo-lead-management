import {
  ActiveLeadsTable,
  MyDayHeader,
  NeedsAttentionList,
  PrioritySummaryCards,
  RecentActivityFeed,
  TodaysFollowUpsList,
} from "@/features/leads";
import { usePartnerDashboard } from "@/hooks/usePartnerDashboard";
import { useRoleNavigation } from "@/hooks/useRoleNavigation";

export function PartnerDayPage() {
  const { roleConfig } = useRoleNavigation();
  const {
    now,
    metrics,
    allAttentionCount,
    attentionItems,
    activeLeads,
    todaysFollowUps,
    recentActivities,
    searchQuery,
    setSearchQuery,
    attentionFilter,
    setAttentionFilter,
    activeLeadsFilter,
    setActiveLeadsFilter,
  } = usePartnerDashboard();

  return (
    <div className="space-y-6">
      <MyDayHeader
        partnerName={roleConfig.demoUser.name}
        now={now}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <PrioritySummaryCards metrics={metrics} />

      <NeedsAttentionList
        items={attentionItems}
        totalCount={allAttentionCount}
        filter={attentionFilter}
        onFilterChange={setAttentionFilter}
      />

      <ActiveLeadsTable
        leads={activeLeads}
        now={now}
        filter={activeLeadsFilter}
        onFilterChange={setActiveLeadsFilter}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TodaysFollowUpsList followUps={todaysFollowUps} />
        <RecentActivityFeed activities={recentActivities} now={now} />
      </div>
    </div>
  );
}

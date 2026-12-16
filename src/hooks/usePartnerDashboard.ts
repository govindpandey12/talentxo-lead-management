import { useEffect, useMemo, useState } from "react";
import { DEMO_PARTNER_ID } from "@/data/mockWorkspace";
import {
  buildAttentionQueue,
  calculatePartnerMetrics,
  filterAttentionItems,
  filterLeads,
  getPartnerRecentActivities,
  getTodaysFollowUps,
} from "@/services/leadService";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { LeadStatus } from "@/types";

export type ActiveLeadsFilter =
  | "all"
  | "outreach_due"
  | "followups_today"
  | "expiring"
  | LeadStatus;

export type AttentionFilter = "all" | "overdue" | "upcoming";

export function usePartnerDashboard() {
  const leads = useWorkspaceStore((state) => state.leads);
  const applications = useWorkspaceStore((state) => state.applications);
  const activities = useWorkspaceStore((state) => state.activities);
  const ensureFreshDemoSeed = useWorkspaceStore(
    (state) => state.ensureFreshDemoSeed,
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [attentionFilter, setAttentionFilter] =
    useState<AttentionFilter>("all");
  const [activeLeadsFilter, setActiveLeadsFilter] =
    useState<ActiveLeadsFilter>("all");

  useEffect(() => {
    ensureFreshDemoSeed();
  }, [ensureFreshDemoSeed]);

  const now = useMemo(() => new Date(), []);

  const metrics = useMemo(
    () =>
      calculatePartnerMetrics(leads, applications, DEMO_PARTNER_ID, now),
    [leads, applications, now],
  );

  const allAttentionItems = useMemo(
    () => buildAttentionQueue(leads, DEMO_PARTNER_ID, now),
    [leads, now],
  );

  const filteredAttentionItems = useMemo(
    () =>
      filterAttentionItems(allAttentionItems, searchQuery, attentionFilter),
    [allAttentionItems, searchQuery, attentionFilter],
  );

  const filteredActiveLeads = useMemo(
    () =>
      filterLeads(leads, {
        partnerId: DEMO_PARTNER_ID,
        searchQuery,
        filter: activeLeadsFilter,
        now,
      }),
    [leads, searchQuery, activeLeadsFilter, now],
  );

  const todaysFollowUps = useMemo(() => {
    const followUps = getTodaysFollowUps(leads, DEMO_PARTNER_ID, now);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return followUps;
    return followUps.filter(
      (lead) =>
        lead.candidateName.toLowerCase().includes(q) ||
        lead.jobTitle.toLowerCase().includes(q) ||
        lead.clientName.toLowerCase().includes(q),
    );
  }, [leads, searchQuery, now]);

  const recentActivities = useMemo(
    () => getPartnerRecentActivities(activities, DEMO_PARTNER_ID, searchQuery),
    [activities, searchQuery],
  );

  return {
    now,
    metrics,
    allAttentionCount: allAttentionItems.length,
    attentionItems: filteredAttentionItems,
    activeLeads: filteredActiveLeads,
    todaysFollowUps,
    recentActivities,
    searchQuery,
    setSearchQuery,
    attentionFilter,
    setAttentionFilter,
    activeLeadsFilter,
    setActiveLeadsFilter,
  };
}

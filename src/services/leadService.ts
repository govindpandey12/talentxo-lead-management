import { isTerminalApplicationStage } from "@/services/applicationService";
import {
  isLeadActivelyAssignedToPartner,
  isLeadEligibleForAvailablePool,
} from "@/services/leadWorkflowService";
import type {
  ApplicationRecord,
  AttentionItem,
  CandidateProfile,
  Job,
  Lead,
  LeadAssignment,
  LeadStatus,
  LeadSummaryMetrics,
  MatchRelevance,
  PartnerActivity,
} from "@/types";

export const FIRST_OUTREACH_SLA_HOURS = 24;
export const APPROACHING_OUTREACH_THRESHOLD_HOURS = 8;
export const EXPIRING_ASSIGNMENT_THRESHOLD_HOURS = 48;

export const LEAD_STATUS_META: Record<
  LeadStatus,
  { label: string; tone: "blue" | "slate" | "amber" | "emerald" | "rose" }
> = {
  AVAILABLE: { label: "Available", tone: "blue" },
  CLAIMED: { label: "Claimed", tone: "blue" },
  CONTACTED: { label: "Contacted", tone: "slate" },
  INTERESTED: { label: "Interested", tone: "amber" },
  QUALIFIED: { label: "Qualified", tone: "emerald" },
  SUBMITTED: { label: "Submitted", tone: "emerald" },
  CLOSED: { label: "Closed", tone: "rose" },
};

export function addHours(isoDate: string, hours: number): Date {
  return new Date(new Date(isoDate).getTime() + hours * 60 * 60 * 1000);
}

export function getFirstOutreachDeadline(lead: Lead): Date | null {
  if (!lead.assignedAt) return null;
  return addHours(lead.assignedAt, FIRST_OUTREACH_SLA_HOURS);
}

export function isSameLocalCalendarDay(isoDate: string, reference: Date): boolean {
  const date = new Date(isoDate);
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth() &&
    date.getDate() === reference.getDate()
  );
}

export function isFirstOutreachOverdue(lead: Lead, now: Date = new Date()): boolean {
  if (
    !lead.isActive ||
    lead.partnerId === null ||
    lead.assignedAt === null ||
    lead.firstMeaningfulActivityAt !== null ||
    lead.status === "CLOSED"
  ) {
    return false;
  }
  const deadline = getFirstOutreachDeadline(lead);
  return deadline ? now.getTime() > deadline.getTime() : false;
}

export function isFirstOutreachApproaching(
  lead: Lead,
  now: Date = new Date(),
): boolean {
  if (
    !lead.isActive ||
    lead.partnerId === null ||
    lead.assignedAt === null ||
    lead.firstMeaningfulActivityAt !== null ||
    lead.status === "CLOSED"
  ) {
    return false;
  }
  const deadline = getFirstOutreachDeadline(lead);
  if (!deadline) return false;
  const remainingMs = deadline.getTime() - now.getTime();
  const remainingHours = remainingMs / (60 * 60 * 1000);
  return (
    remainingHours > 0 && remainingHours <= APPROACHING_OUTREACH_THRESHOLD_HOURS
  );
}

export function isAssignmentExpiringSoon(
  lead: Lead,
  now: Date = new Date(),
): boolean {
  if (
    !lead.isActive ||
    lead.partnerId === null ||
    lead.assignmentExpiresAt === null ||
    lead.status === "SUBMITTED" ||
    lead.status === "CLOSED"
  ) {
    return false;
  }
  const remainingHours =
    (new Date(lead.assignmentExpiresAt).getTime() - now.getTime()) /
    (60 * 60 * 1000);
  return (
    remainingHours > 0 && remainingHours <= EXPIRING_ASSIGNMENT_THRESHOLD_HOURS
  );
}

export function getTodaysFollowUps(
  leads: Lead[],
  partnerId: string,
  now: Date = new Date(),
): Lead[] {
  return leads
    .filter(
      (lead) =>
        lead.partnerId === partnerId &&
        lead.isActive &&
        lead.nextFollowUpAt !== null &&
        isSameLocalCalendarDay(lead.nextFollowUpAt, now),
    )
    .sort(
      (a, b) =>
        new Date(a.nextFollowUpAt ?? 0).getTime() -
        new Date(b.nextFollowUpAt ?? 0).getTime(),
    );
}

export function calculatePartnerMetrics(
  leads: Lead[],
  applications: ApplicationRecord[],
  partnerId: string,
  now: Date = new Date(),
): LeadSummaryMetrics {
  const partnerLeads = leads.filter(
    (lead) => lead.partnerId === partnerId && lead.isActive,
  );
  const uniqueJobs = new Set(partnerLeads.map((lead) => lead.jobId));

  const firstOutreachPending = partnerLeads.filter(
    (lead) => lead.firstMeaningfulActivityAt === null,
  );
  const firstOutreachOverdueCount = firstOutreachPending.filter((lead) =>
    isFirstOutreachOverdue(lead, now),
  ).length;
  const firstOutreachApproachingCount = firstOutreachPending.filter((lead) =>
    isFirstOutreachApproaching(lead, now),
  ).length;

  const followUpsTodayCount = getTodaysFollowUps(leads, partnerId, now).length;

  const inProgressApps = applications.filter(
    (app) =>
      app.partnerId === partnerId && !isTerminalApplicationStage(app.stage),
  );
  const applicationsInterviewingCount = inProgressApps.filter(
    (app) => app.stage === "INTERVIEW" || app.stage === "OFFER",
  ).length;

  const expiringAssignmentsCount = partnerLeads.filter((lead) =>
    isAssignmentExpiringSoon(lead, now),
  ).length;

  return {
    activeLeadsCount: partnerLeads.length,
    activeJobsCount: uniqueJobs.size,
    firstOutreachDueCount: firstOutreachPending.length,
    firstOutreachOverdueCount,
    firstOutreachApproachingCount,
    followUpsTodayCount,
    applicationsInProgressCount: inProgressApps.length,
    applicationsInterviewingCount,
    expiringAssignmentsCount,
  };
}

export function formatRelativeTime(
  isoDate: string | null,
  now: Date = new Date(),
): string {
  if (!isoDate) {
    return "No activity yet";
  }
  const diffMs = now.getTime() - new Date(isoDate).getTime();
  const absMinutes = Math.round(Math.abs(diffMs) / (60 * 1000));

  if (absMinutes < 60) {
    const mins = Math.max(1, absMinutes);
    return diffMs >= 0 ? `${mins}m ago` : `in ${mins}m`;
  }

  const absHours = Math.round(absMinutes / 60);
  if (absHours < 24) {
    return diffMs >= 0 ? `${absHours}h ago` : `in ${absHours}h`;
  }

  const absDays = Math.round(absHours / 24);
  return diffMs >= 0 ? `${absDays}d ago` : `in ${absDays}d`;
}

export function formatTimeRemaining(
  targetIso: string | null,
  now: Date = new Date(),
): string {
  if (!targetIso) return "—";
  const diffMs = new Date(targetIso).getTime() - now.getTime();
  const absHours = Math.round(Math.abs(diffMs) / (60 * 60 * 1000));

  if (absHours < 24) {
    const hrs = Math.max(1, absHours);
    return diffMs >= 0 ? `${hrs}h left` : `${hrs}h overdue`;
  }

  const days = Math.floor(absHours / 24);
  const remHours = absHours % 24;
  if (diffMs >= 0) {
    return remHours > 0 ? `${days}d ${remHours}h left` : `${days}d left`;
  }
  return `${days}d overdue`;
}

export function formatClockTime(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

export function formatDateTimeLabel(isoDate: string | null): string {
  if (!isoDate) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

export function formatDashboardDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function getGreetingForHour(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function buildAttentionQueue(
  leads: Lead[],
  partnerId: string,
  now: Date = new Date(),
): AttentionItem[] {
  const items: AttentionItem[] = [];

  for (const lead of leads) {
    if (lead.partnerId !== partnerId || !lead.isActive) {
      continue;
    }

    const outreachDeadline = getFirstOutreachDeadline(lead);

    // Business rule: First meaningful activity is due within 24 hours of assignment.
    // Missing it sets an overdue flag & notification without revoking ownership.
    if (isFirstOutreachOverdue(lead, now) && outreachDeadline) {
      items.push({
        id: `${lead.id}-outreach-overdue`,
        lead,
        reason: "first_outreach_overdue",
        severity: "overdue",
        badgeLabel: "24h SLA Overdue",
        title: "First outreach overdue",
        detail:
          "No first meaningful activity logged within 24h of assignment.",
        deadlineAt: outreachDeadline.toISOString(),
        deadlineLabel: formatTimeRemaining(outreachDeadline.toISOString(), now),
        actionLabel: "Send Outreach",
        ownershipRetainedNotice:
          "Overdue flag active · Ownership retained (not auto-revoked)",
      });
      continue;
    }

    if (isFirstOutreachApproaching(lead, now) && outreachDeadline) {
      items.push({
        id: `${lead.id}-outreach-approaching`,
        lead,
        reason: "first_outreach_approaching",
        severity: "upcoming",
        badgeLabel: "24h SLA Approaching",
        title: "First outreach deadline approaching",
        detail: "Initial meaningful outreach required before 24h assignment SLA.",
        deadlineAt: outreachDeadline.toISOString(),
        deadlineLabel: formatTimeRemaining(outreachDeadline.toISOString(), now),
        actionLabel: "Start Outreach",
      });
      continue;
    }

    if (isAssignmentExpiringSoon(lead, now) && lead.assignmentExpiresAt) {
      items.push({
        id: `${lead.id}-assignment-expiring`,
        lead,
        reason: "assignment_expiring",
        severity: "upcoming",
        badgeLabel: "Assignment Expiring",
        title: "Lead assignment expiring soon",
        detail:
          lead.nextFollowUpNote ??
          "Submit candidate or extend active engagement before expiry.",
        deadlineAt: lead.assignmentExpiresAt,
        deadlineLabel: formatTimeRemaining(lead.assignmentExpiresAt, now),
        actionLabel: "Review Lead",
      });
      continue;
    }

    if (
      lead.nextFollowUpAt &&
      (isSameLocalCalendarDay(lead.nextFollowUpAt, now) ||
        new Date(lead.nextFollowUpAt).getTime() < now.getTime()) &&
      (lead.status === "CONTACTED" ||
        lead.status === "INTERESTED" ||
        lead.status === "QUALIFIED")
    ) {
      const isPast = new Date(lead.nextFollowUpAt).getTime() < now.getTime();
      items.push({
        id: `${lead.id}-followup-due`,
        lead,
        reason: "follow_up_due",
        severity: isPast ? "overdue" : "upcoming",
        badgeLabel: isPast ? "Follow-up Due" : "Follow-up Today",
        title: "Candidate awaiting follow-up",
        detail: lead.nextFollowUpNote ?? lead.lastActivitySummary,
        deadlineAt: lead.nextFollowUpAt,
        deadlineLabel: `Today at ${formatClockTime(lead.nextFollowUpAt)}`,
        actionLabel: "Open Lead",
      });
    }
  }

  return items.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === "overdue" ? -1 : 1;
    }
    return new Date(a.deadlineAt).getTime() - new Date(b.deadlineAt).getTime();
  });
}

export function filterLeads(
  leads: Lead[],
  options: {
    partnerId: string;
    searchQuery?: string;
    filter?: string;
    now?: Date;
  },
): Lead[] {
  const {
    partnerId,
    searchQuery = "",
    filter = "all",
    now = new Date(),
  } = options;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return leads.filter((lead) => {
    if (lead.partnerId !== partnerId || !lead.isActive) {
      return false;
    }

    if (filter === "outreach_due" && lead.firstMeaningfulActivityAt !== null) {
      return false;
    }
    if (
      filter === "followups_today" &&
      !(lead.nextFollowUpAt && isSameLocalCalendarDay(lead.nextFollowUpAt, now))
    ) {
      return false;
    }
    if (filter === "expiring" && !isAssignmentExpiringSoon(lead, now)) {
      return false;
    }
    if (filter === "engaged" && lead.status !== "INTERESTED") {
      return false;
    }
    if (
      filter !== "all" &&
      filter !== "active" &&
      filter !== "outreach_due" &&
      filter !== "followups_today" &&
      filter !== "expiring" &&
      filter !== "engaged" &&
      lead.status !== filter
    ) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    return (
      lead.candidateName.toLowerCase().includes(normalizedQuery) ||
      lead.jobTitle.toLowerCase().includes(normalizedQuery) ||
      lead.clientName.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function filterAttentionItems(
  items: AttentionItem[],
  searchQuery: string,
  severityFilter: "all" | "overdue" | "upcoming",
): AttentionItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return items.filter((item) => {
    if (severityFilter !== "all" && item.severity !== severityFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.lead.candidateName.toLowerCase().includes(normalizedQuery) ||
      item.lead.jobTitle.toLowerCase().includes(normalizedQuery) ||
      item.lead.clientName.toLowerCase().includes(normalizedQuery) ||
      item.title.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function getPartnerRecentActivities(
  activities: PartnerActivity[],
  partnerId: string,
  searchQuery: string = "",
): PartnerActivity[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return activities
    .filter((activity) => {
      if (activity.partnerId !== partnerId) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        activity.candidateName.toLowerCase().includes(normalizedQuery) ||
        activity.jobTitle.toLowerCase().includes(normalizedQuery) ||
        activity.summary.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
}

export type LeadsMarketplaceTab = "available" | "my_active";
export type LeadExperienceFilter = "all" | "0-5" | "5-9" | "9-12" | "12+";
export type LeadSortOption = "newest" | "relevant" | "assignment_date";

export interface MarketplaceLeadFilterParams {
  tab: LeadsMarketplaceTab;
  searchQuery: string;
  jobId: string;
  experience: LeadExperienceFilter;
  location: string;
  status: "all" | LeadStatus;
  relevance: "all" | MatchRelevance;
  activeQuickFilter: string;
  sortBy: LeadSortOption;
}

export const DEFAULT_MARKETPLACE_FILTERS: MarketplaceLeadFilterParams = {
  tab: "available",
  searchQuery: "",
  jobId: "all",
  experience: "all",
  location: "all",
  status: "all",
  relevance: "all",
  activeQuickFilter: "all",
  sortBy: "newest",
};

const RELEVANCE_RANK: Record<MatchRelevance, number> = {
  High: 3,
  Strong: 2,
  Moderate: 1,
};

function matchesLeadExperience(
  candidate: CandidateProfile | undefined,
  filter: LeadExperienceFilter,
): boolean {
  if (filter === "all" || !candidate) return true;
  const yrs = candidate.totalExperienceYears;
  if (filter === "0-5") return yrs <= 5;
  if (filter === "5-9") return yrs >= 5 && yrs <= 9;
  if (filter === "9-12") return yrs >= 9 && yrs <= 12;
  return yrs >= 12;
}

export function filterMarketplaceLeads(params: {
  leads: Lead[];
  jobsById: Record<string, Job>;
  candidatesById: Record<string, CandidateProfile>;
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  filters: MarketplaceLeadFilterParams;
  partnerId: string;
  now?: Date;
}): Lead[] {
  const {
    leads,
    jobsById,
    candidatesById,
    assignments,
    applications,
    filters,
    partnerId,
    now = new Date(),
  } = params;
  const normalizedQuery = filters.searchQuery.trim().toLowerCase();

  const filtered = leads.filter((lead) => {
    const candidate = candidatesById[lead.candidateId];
    const job = jobsById[lead.jobId];

    if (filters.tab === "available") {
      if (
        !isLeadEligibleForAvailablePool({
          lead,
          job,
          candidate,
          assignments,
          applications,
          currentPartnerId: partnerId,
        })
      ) {
        return false;
      }
    } else {
      if (
        !isLeadActivelyAssignedToPartner({
          lead,
          assignments,
          partnerId,
        })
      ) {
        return false;
      }
      if (
        filters.activeQuickFilter === "outreach_due" &&
        lead.firstMeaningfulActivityAt !== null
      ) {
        return false;
      }
      if (
        filters.activeQuickFilter === "contacted" &&
        lead.status !== "CONTACTED"
      ) {
        return false;
      }
      if (
        filters.activeQuickFilter === "engaged" &&
        lead.status !== "INTERESTED"
      ) {
        return false;
      }
      if (
        filters.activeQuickFilter === "qualified" &&
        lead.status !== "QUALIFIED"
      ) {
        return false;
      }
      if (
        filters.activeQuickFilter === "expiring" &&
        !isAssignmentExpiringSoon(lead, now)
      ) {
        return false;
      }
      if (
        filters.activeQuickFilter === "followups_today" &&
        !(
          lead.nextFollowUpAt &&
          isSameLocalCalendarDay(lead.nextFollowUpAt, now)
        )
      ) {
        return false;
      }
    }

    if (filters.jobId !== "all" && lead.jobId !== filters.jobId) {
      return false;
    }
    if (!matchesLeadExperience(candidate, filters.experience)) {
      return false;
    }
    if (
      filters.location !== "all" &&
      lead.candidateLocation !== filters.location
    ) {
      return false;
    }
    if (filters.status !== "all" && lead.status !== filters.status) {
      return false;
    }
    if (
      filters.relevance !== "all" &&
      lead.matchRelevance !== filters.relevance
    ) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    return (
      lead.candidateName.toLowerCase().includes(normalizedQuery) ||
      lead.jobTitle.toLowerCase().includes(normalizedQuery) ||
      lead.clientName.toLowerCase().includes(normalizedQuery) ||
      (candidate?.currentCompany.toLowerCase().includes(normalizedQuery) ??
        false) ||
      (candidate?.currentDesignation.toLowerCase().includes(normalizedQuery) ??
        false) ||
      (candidate?.skills.some((s) =>
        s.toLowerCase().includes(normalizedQuery),
      ) ??
        false)
    );
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === "relevant") {
      const rankDiff =
        RELEVANCE_RANK[b.matchRelevance] - RELEVANCE_RANK[a.matchRelevance];
      if (rankDiff !== 0) return rankDiff;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }

    if (filters.sortBy === "assignment_date") {
      const aTime = a.assignedAt ? new Date(a.assignedAt).getTime() : 0;
      const bTime = b.assignedAt ? new Date(b.assignedAt).getTime() : 0;
      if (bTime !== aTime) return bTime - aTime;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    }

    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

export function getUniqueLeadLocations(leads: Lead[]): string[] {
  return Array.from(new Set(leads.map((lead) => lead.candidateLocation))).sort(
    (a, b) => a.localeCompare(b),
  );
}

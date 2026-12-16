import { isLeadEligibleForAvailablePool } from "@/services/leadWorkflowService";
import type {
  ApplicationRecord,
  CandidateProfile,
  EmploymentType,
  Job,
  JobLeadMetrics,
  JobPriority,
  JobStatus,
  Lead,
  LeadAssignment,
} from "@/types";

export type ExperienceFilter = "all" | "0-3" | "3-6" | "6-10" | "10+";
export type JobSortOption = "newest" | "oldest" | "relevant";

export interface JobFilterParams {
  searchQuery: string;
  location: string;
  experience: ExperienceFilter;
  employmentType: "all" | EmploymentType;
  status: "all" | JobStatus;
  sortBy: JobSortOption;
}

export const DEFAULT_JOB_FILTERS: JobFilterParams = {
  searchQuery: "",
  location: "all",
  experience: "all",
  employmentType: "all",
  status: "all",
  sortBy: "newest",
};

export const JOB_STATUS_META: Record<
  JobStatus,
  { label: string; description: string; badgeClass: string }
> = {
  OPEN: {
    label: "Open",
    description: "Eligible for lead discovery and partner submissions.",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  PAUSED: {
    label: "Paused",
    description: "Existing work continues; new lead claims are paused.",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  CLOSED: {
    label: "Closed",
    description: "Requisition closed; no new lead claims or submissions.",
    badgeClass: "border-slate-200 bg-slate-100 text-slate-700",
  },
};

export const JOB_PRIORITY_META: Record<
  JobPriority,
  { label: string; rank: number; badgeClass: string }
> = {
  Urgent: {
    label: "Urgent",
    rank: 3,
    badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
  },
  High: {
    label: "High Priority",
    rank: 2,
    badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
  },
  Standard: {
    label: "Standard",
    rank: 1,
    badgeClass: "border-slate-200 bg-slate-50 text-slate-700",
  },
};

export const EXPERIENCE_FILTER_OPTIONS: {
  value: ExperienceFilter;
  label: string;
}[] = [
  { value: "all", label: "All Experience" },
  { value: "0-3", label: "0–3 yrs" },
  { value: "3-6", label: "3–6 yrs" },
  { value: "6-10", label: "6–10 yrs" },
  { value: "10+", label: "10+ yrs" },
];

export function calculateJobLeadMetrics(params: {
  job: Job;
  leads: Lead[];
  candidatesById: Record<string, CandidateProfile>;
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  currentPartnerId: string;
}): JobLeadMetrics {
  const {
    job,
    leads,
    candidatesById,
    assignments,
    applications,
    currentPartnerId,
  } = params;

  const jobLeads = leads.filter((lead) => lead.jobId === job.id);

  const availableLeadsCount = jobLeads.filter((lead) =>
    isLeadEligibleForAvailablePool({
      lead,
      job,
      candidate: candidatesById[lead.candidateId],
      assignments,
      applications,
      currentPartnerId,
    }),
  ).length;

  const assignedLeads = jobLeads.filter(
    (lead) =>
      lead.isActive && lead.partnerId !== null && lead.status !== "AVAILABLE",
  );

  const activeWorkLeadsCount = assignedLeads.filter(
    (lead) => lead.status !== "SUBMITTED" && lead.status !== "CLOSED",
  ).length;

  const activePartnersCount = new Set(
    assignedLeads
      .map((lead) => lead.partnerId)
      .filter((id): id is string => id !== null),
  ).size;

  const submittedApplicationsCount = applications.filter(
    (app) => app.jobId === job.id,
  ).length;

  return {
    availableLeadsCount,
    assignedLeadsCount: assignedLeads.length,
    activeWorkLeadsCount,
    submittedApplicationsCount,
    activePartnersCount,
  };
}

export function buildJobMetricsMap(params: {
  jobs: Job[];
  leads: Lead[];
  candidatesById: Record<string, CandidateProfile>;
  assignments: LeadAssignment[];
  applications: ApplicationRecord[];
  currentPartnerId: string;
}): Record<string, JobLeadMetrics> {
  const {
    jobs,
    leads,
    candidatesById,
    assignments,
    applications,
    currentPartnerId,
  } = params;
  const map: Record<string, JobLeadMetrics> = {};
  for (const job of jobs) {
    map[job.id] = calculateJobLeadMetrics({
      job,
      leads,
      candidatesById,
      assignments,
      applications,
      currentPartnerId,
    });
  }
  return map;
}

function matchesExperienceFilter(job: Job, filter: ExperienceFilter): boolean {
  if (filter === "all") return true;
  if (filter === "0-3") return job.experienceMinYears <= 3;
  if (filter === "3-6") {
    return job.experienceMaxYears >= 3 && job.experienceMinYears <= 6;
  }
  if (filter === "6-10") {
    return job.experienceMaxYears >= 6 && job.experienceMinYears <= 10;
  }
  return job.experienceMaxYears >= 10;
}

function computeRelevanceScore(
  job: Job,
  metrics: JobLeadMetrics,
  normalizedQuery: string,
): number {
  let score = 0;

  if (job.status === "OPEN") score += 100;
  else if (job.status === "PAUSED") score += 20;

  score += JOB_PRIORITY_META[job.priority].rank * 15;
  score += Math.min(metrics.availableLeadsCount, 10) * 3;

  if (normalizedQuery) {
    if (job.title.toLowerCase().includes(normalizedQuery)) score += 60;
    if (job.companyName.toLowerCase().includes(normalizedQuery)) score += 45;
    if (
      job.requiredSkills.some((skill) =>
        skill.toLowerCase().includes(normalizedQuery),
      )
    ) {
      score += 40;
    }
    if (
      job.preferredSkills.some((skill) =>
        skill.toLowerCase().includes(normalizedQuery),
      )
    ) {
      score += 20;
    }
  }

  return score;
}

export function filterAndSortJobs(
  jobs: Job[],
  metricsByJobId: Record<string, JobLeadMetrics>,
  params: JobFilterParams,
): Job[] {
  const normalizedQuery = params.searchQuery.trim().toLowerCase();

  const filtered = jobs.filter((job) => {
    if (params.location !== "all" && job.location !== params.location) {
      return false;
    }
    if (!matchesExperienceFilter(job, params.experience)) {
      return false;
    }
    if (
      params.employmentType !== "all" &&
      job.employmentType !== params.employmentType
    ) {
      return false;
    }
    if (params.status !== "all" && job.status !== params.status) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const matchesText =
      job.title.toLowerCase().includes(normalizedQuery) ||
      job.companyName.toLowerCase().includes(normalizedQuery) ||
      job.requiredSkills.some((skill) =>
        skill.toLowerCase().includes(normalizedQuery),
      ) ||
      job.preferredSkills.some((skill) =>
        skill.toLowerCase().includes(normalizedQuery),
      );

    return matchesText;
  });

  return [...filtered].sort((a, b) => {
    if (params.sortBy === "newest") {
      return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
    }
    if (params.sortBy === "oldest") {
      return new Date(a.postedAt).getTime() - new Date(b.postedAt).getTime();
    }

    const metricsA = metricsByJobId[a.id] ?? {
      availableLeadsCount: 0,
      assignedLeadsCount: 0,
      activeWorkLeadsCount: 0,
      submittedApplicationsCount: 0,
      activePartnersCount: 0,
    };
    const metricsB = metricsByJobId[b.id] ?? {
      availableLeadsCount: 0,
      assignedLeadsCount: 0,
      activeWorkLeadsCount: 0,
      submittedApplicationsCount: 0,
      activePartnersCount: 0,
    };

    const scoreDiff =
      computeRelevanceScore(b, metricsB, normalizedQuery) -
      computeRelevanceScore(a, metricsA, normalizedQuery);
    if (scoreDiff !== 0) return scoreDiff;

    return new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime();
  });
}

export function getUniqueJobLocations(jobs: Job[]): string[] {
  return Array.from(new Set(jobs.map((job) => job.location))).sort((a, b) =>
    a.localeCompare(b),
  );
}

export function getCompanyInitials(companyName: string): string {
  const parts = companyName.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function formatJobPostedDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(isoDate));
}

export function hasActiveJobFilters(params: JobFilterParams): boolean {
  return (
    params.searchQuery.trim() !== "" ||
    params.location !== "all" ||
    params.experience !== "all" ||
    params.employmentType !== "all" ||
    params.status !== "all" ||
    params.sortBy !== "newest"
  );
}

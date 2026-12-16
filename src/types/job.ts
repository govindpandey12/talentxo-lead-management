export type JobStatus = "OPEN" | "PAUSED" | "CLOSED";

export type WorkMode = "Remote" | "Hybrid" | "Onsite";

export type EmploymentType = "Full-time" | "Contract" | "Advisory";

export type JobPriority = "Urgent" | "High" | "Standard";

export interface JobMatchingGuidance {
  skills: string;
  experience: string;
  industry: string;
  location: string;
}

export interface Job {
  id: string;
  title: string;
  companyName: string;
  companyIndustry: string;
  companySize: string;
  companyBrandAccent: string;
  location: string;
  workMode: WorkMode;
  experienceMinYears: number;
  experienceMaxYears: number;
  experienceLabel: string;
  employmentType: EmploymentType;
  compensationRange?: string;
  postedAt: string;
  status: JobStatus;
  priority: JobPriority;
  positionsCount: number;
  urgencyNote: string;
  overview: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  experienceExpectations: string;
  qualifications?: string;
  hiringNotes: string;
  partnerInstructions: string;
  matchingGuidance: JobMatchingGuidance;
}

export interface JobLeadMetrics {
  availableLeadsCount: number;
  assignedLeadsCount: number;
  activeWorkLeadsCount: number;
  submittedApplicationsCount: number;
  activePartnersCount: number;
}

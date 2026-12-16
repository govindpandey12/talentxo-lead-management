export interface EmploymentHistoryItem {
  id: string;
  role: string;
  company: string;
  duration: string;
  summary: string;
}

export interface CandidatePrivateContact {
  email: string;
  phone: string;
  linkedinUrl: string;
}

export interface CandidateProfile {
  id: string;
  name: string;
  currentDesignation: string;
  currentCompany: string;
  location: string;
  totalExperienceYears: number;
  experienceLabel: string;
  summary: string;
  skills: string[];
  employmentHistory: EmploymentHistoryItem[];
  education?: string;
  noticePeriod?: string;
  compensationExpectation?: string;
  freshnessLabel: string;
  profileUpdatedAt: string;
  requiresReconfirmation: boolean;
  isProfileIncomplete?: boolean;
  completenessNotes?: string;
  doNotContact: boolean;
  privateContact: CandidatePrivateContact;
}

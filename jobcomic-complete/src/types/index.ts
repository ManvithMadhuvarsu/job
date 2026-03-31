// src/types/index.ts

export interface User {
  id: string;
  email: string;
  displayName: string;
  photoURL?: string;
  createdAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
  parsedData?: ParsedResume;
  atsScore?: ATSScore;
  status: 'uploading' | 'parsing' | 'ready' | 'error';
}

export interface ParsedResume {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  summary?: string;
  skills: string[];
  experience: WorkExperience[];
  education: Education[];
  certifications?: string[];
  languages?: string[];
  keywords: string[];
  jobTitles: string[];
  industries: string[];
  experienceYears: number;
}

export interface WorkExperience {
  company: string;
  title: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description: string;
  skills?: string[];
}

export interface Education {
  institution: string;
  degree: string;
  field: string;
  startDate: string;
  endDate?: string;
  gpa?: string;
}

export interface ATSScore {
  overall: number; // 0-100
  breakdown: {
    keywords: number;
    formatting: number;
    skills: number;
    experience: number;
    education: number;
  };
  improvements: ATSImprovement[];
  strengths: string[];
  missingKeywords: string[];
  calculatedAt: string;
}

export interface ATSImprovement {
  category: string;
  priority: 'high' | 'medium' | 'low';
  suggestion: string;
  impact: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  companyLogo?: string;
  location: string;
  workType: 'remote' | 'hybrid' | 'onsite';
  employmentType: 'fulltime' | 'parttime' | 'contract' | 'internship';
  salary?: SalaryRange;
  description: string;
  requirements: string[];
  skills: string[];
  applyUrl: string;
  source: JobSource;
  postedAt: string;
  deadline?: string;
  matchScore?: number; // 0-100, match against user's resume
  isEasyApply?: boolean;
  isSaved?: boolean;
  companySize?: 'startup' | 'small' | 'medium' | 'large' | 'enterprise';
  sector?: 'government' | 'private' | 'ngo' | 'startup';
}

export interface SalaryRange {
  min?: number;
  max?: number;
  currency: string;
  period: 'hourly' | 'monthly' | 'yearly';
}

export type JobSource =
  | 'linkedin'
  | 'indeed'
  | 'glassdoor'
  | 'naukri'
  | 'monster'
  | 'dice'
  | 'ziprecruiter'
  | 'simplyhired'
  | 'angel'
  | 'wellfound'
  | 'remoteok'
  | 'weworkremotely'
  | 'usajobs'
  | 'gov'
  | 'company_career'
  | 'google_jobs'
  | 'other';

export interface JobSearchParams {
  keywords: string[];
  location?: string;
  workType?: ('remote' | 'hybrid' | 'onsite')[];
  employmentType?: ('fulltime' | 'parttime' | 'contract')[];
  datePosted?: '24h' | '3d' | '7d' | '30d';
  sources?: JobSource[];
  salaryMin?: number;
  sector?: ('government' | 'private' | 'ngo')[];
  experienceLevel?: ('entry' | 'mid' | 'senior' | 'executive')[];
  companySize?: ('startup' | 'small' | 'medium' | 'large')[];
}

export interface JobSearchResult {
  jobs: Job[];
  total: number;
  page: number;
  hasMore: boolean;
  searchedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'new_jobs' | 'ats_ready' | 'match_alert' | 'daily_summary';
  data?: Record<string, unknown>;
  read: boolean;
  createdAt: string;
}

export interface UserPreferences {
  jobAlertEnabled: boolean;
  alertFrequency: 'hourly' | 'daily' | 'weekly';
  searchKeywords: string[];
  preferredLocations: string[];
  preferredWorkTypes: ('remote' | 'hybrid' | 'onsite')[];
  minMatchScore: number;
  emailNotifications: boolean;
  pushNotifications: boolean;
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  Onboarding: undefined;
};

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  Resume: undefined;
  Saved: undefined;
  Profile: undefined;
};

export type HomeStackParamList = {
  Dashboard: undefined;
  JobDetail: { job: Job };
  Notifications: undefined;
};

export type ResumeStackParamList = {
  ResumeList: undefined;
  ResumeUpload: undefined;
  ResumeDetail: { resumeId: string };
  ATSScore: { resumeId: string };
  ATSImprovements: { resumeId: string };
};

export type SearchStackParamList = {
  SearchMain: { initialKeywords?: string[] };
  JobDetail: { job: Job };
  Filters: { params: JobSearchParams };
};

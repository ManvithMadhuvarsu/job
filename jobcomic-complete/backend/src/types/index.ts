// src/types/index.ts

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
  overall: number;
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
  matchScore?: number;
  isEasyApply?: boolean;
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
  | 'linkedin' | 'indeed' | 'glassdoor' | 'naukri' | 'monster'
  | 'dice' | 'ziprecruiter' | 'simplyhired' | 'angel' | 'wellfound'
  | 'remoteok' | 'weworkremotely' | 'usajobs' | 'gov'
  | 'company_career' | 'google_jobs' | 'other';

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
  page?: number;
  limit?: number;
}

export interface JobSearchResult {
  jobs: Job[];
  total: number;
  page: number;
  hasMore: boolean;
  searchedAt: string;
  sources: { name: string; count: number }[];
}

export interface ResumeMatchRequest {
  resumeId: string;
  userId: string;
  datePosted?: '24h' | '3d';
}

export interface MatchScoreRequest {
  resumeKeywords: string[];
  jobDescription: string;
  jobSkills: string[];
  jobTitle?: string;
}

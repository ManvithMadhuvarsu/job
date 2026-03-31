// src/services/aiService.ts  (Phase 2 — real backend)
import axios from 'axios';
import { ParsedResume, ATSScore, ATSImprovement } from '../types';
import { auth } from './firebase';

const AI_API_BASE = process.env.EXPO_PUBLIC_BACKEND_URL || 'https://your-backend.com/api';

const API = axios.create({ baseURL: AI_API_BASE, timeout: 60000 });
API.interceptors.request.use(async (config) => {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch { /* no-op */ }
  return config;
});

/**
 * AI Service — calls your backend which proxies to OpenAI / Google Gemini.
 * Backend handles: PDF text extraction, GPT-4 parsing, ATS scoring.
 * Never put API keys in the mobile app!
 */
export const aiService = {
  async parseResume(fileUrl: string): Promise<ParsedResume> {
    try {
      const response = await axios.post(`${AI_API_BASE}/resume/parse`, {
        fileUrl,
      });
      return response.data as ParsedResume;
    } catch {
      // Return mock data for development/offline
      return mockParsedResume;
    }
  },

  async calculateATSScore(parsedResume: ParsedResume): Promise<ATSScore> {
    try {
      const response = await axios.post(`${AI_API_BASE}/resume/ats-score`, {
        parsedResume,
      });
      return response.data as ATSScore;
    } catch {
      return mockATSScore;
    }
  },

  async getJobMatchScore(
    resumeKeywords: string[],
    jobDescription: string,
    jobSkills: string[]
  ): Promise<number> {
    try {
      const response = await axios.post(`${AI_API_BASE}/jobs/match-score`, {
        resumeKeywords,
        jobDescription,
        jobSkills,
      });
      return response.data.score as number;
    } catch {
      // Simple keyword match fallback
      const jobText = `${jobDescription} ${jobSkills.join(' ')}`.toLowerCase();
      const matches = resumeKeywords.filter((kw) =>
        jobText.includes(kw.toLowerCase())
      ).length;
      return Math.min(100, Math.round((matches / Math.max(resumeKeywords.length, 1)) * 100));
    }
  },

  async getSuggestedImprovements(
    parsedResume: ParsedResume,
    targetRole?: string
  ): Promise<ATSImprovement[]> {
    try {
      const response = await axios.post(`${AI_API_BASE}/resume/improvements`, {
        parsedResume,
        targetRole,
      });
      return response.data as ATSImprovement[];
    } catch {
      return mockATSScore.improvements;
    }
  },
};

// ─── Mock Data (dev/offline fallback) ──────────────────────────────────────

const mockParsedResume: ParsedResume = {
  name: 'Alex Johnson',
  email: 'alex@example.com',
  phone: '+1 555-0123',
  location: 'San Francisco, CA',
  summary: 'Full-stack developer with 5+ years building React and Node.js applications.',
  skills: ['React', 'TypeScript', 'Node.js', 'Python', 'AWS', 'PostgreSQL', 'GraphQL'],
  experience: [
    {
      company: 'Tech Startup Inc',
      title: 'Senior Software Engineer',
      startDate: '2021-01',
      current: true,
      description: 'Led development of customer-facing React applications serving 100k+ users.',
      skills: ['React', 'TypeScript', 'AWS'],
    },
    {
      company: 'Digital Agency Co',
      title: 'Frontend Developer',
      startDate: '2019-06',
      endDate: '2020-12',
      current: false,
      description: 'Built responsive web apps for enterprise clients.',
      skills: ['React', 'JavaScript', 'CSS'],
    },
  ],
  education: [
    {
      institution: 'State University',
      degree: 'Bachelor of Science',
      field: 'Computer Science',
      startDate: '2015-08',
      endDate: '2019-05',
    },
  ],
  keywords: ['React', 'TypeScript', 'Node.js', 'Full Stack', 'Software Engineer', 'AWS'],
  jobTitles: ['Senior Software Engineer', 'Full Stack Developer', 'Frontend Engineer'],
  industries: ['Technology', 'Software', 'SaaS'],
  experienceYears: 5,
};

const mockATSScore: ATSScore = {
  overall: 74,
  breakdown: {
    keywords: 80,
    formatting: 90,
    skills: 75,
    experience: 70,
    education: 65,
  },
  improvements: [
    {
      category: 'Keywords',
      priority: 'high',
      suggestion: 'Add quantifiable achievements to your work experience',
      impact: 'Can improve ATS score by 10-15 points',
    },
    {
      category: 'Skills',
      priority: 'medium',
      suggestion: 'Add cloud certifications (AWS, GCP, Azure) to skills section',
      impact: 'Matches 40% more job postings',
    },
    {
      category: 'Summary',
      priority: 'medium',
      suggestion: 'Include target job title in your professional summary',
      impact: 'Improves keyword match rate',
    },
    {
      category: 'Experience',
      priority: 'low',
      suggestion: 'Use more action verbs: Led, Architected, Optimized, Delivered',
      impact: 'Stronger impact statements',
    },
  ],
  strengths: [
    'Strong technical skills section',
    'Clear work history with dates',
    'Education section properly formatted',
  ],
  missingKeywords: ['CI/CD', 'Docker', 'Kubernetes', 'Agile', 'Scrum'],
  calculatedAt: new Date().toISOString(),
};

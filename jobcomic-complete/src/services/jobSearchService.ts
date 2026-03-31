// src/services/jobSearchService.ts  (Phase 2)
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Job, JobSearchParams, JobSearchResult, JobSource } from '../types';
import { auth } from './firebase';

const CACHE_TTL = 30 * 60 * 1000;
const CACHE_MAX_AGE = 2 * 60 * 60 * 1000;

const API = axios.create({ baseURL: process.env.EXPO_PUBLIC_BACKEND_URL, timeout: 40000 });
API.interceptors.request.use(async (config) => {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {}
  return config;
});

interface Cached { data: JobSearchResult; at: number; }

async function readCache(key: string): Promise<{ data: JobSearchResult; stale: boolean } | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const c: Cached = JSON.parse(raw);
    const age = Date.now() - c.at;
    if (age > CACHE_MAX_AGE) return null;
    return { data: c.data, stale: age > CACHE_TTL };
  } catch { return null; }
}

async function writeCache(key: string, data: JobSearchResult): Promise<void> {
  try { await AsyncStorage.setItem(key, JSON.stringify({ data, at: Date.now() })); } catch {}
}

export const jobSearchService = {
  async search(params: JobSearchParams, opts?: { skipCache?: boolean }): Promise<JobSearchResult & { isStale?: boolean }> {
    const key = `jsr_${JSON.stringify(params)}`;
    if (!opts?.skipCache) {
      const c = await readCache(key);
      if (c) {
        if (c.stale) API.post('/jobs/search', params).then((r) => writeCache(key, r.data)).catch(() => {});
        return { ...c.data, isStale: c.stale };
      }
    }
    try {
      const r = await API.post('/jobs/search', params);
      await writeCache(key, r.data);
      return r.data as JobSearchResult;
    } catch {
      const c = await readCache(key);
      if (c) return { ...c.data, isStale: true };
      return { jobs: [], total: 0, page: 1, hasMore: false, searchedAt: new Date().toISOString() };
    }
  },

  async getJobsByResumeKeywords(resumeId: string, userId: string, datePosted: '24h' | '3d' = '24h'): Promise<Job[]> {
    const key = `rmatch_${resumeId}_${datePosted}`;
    const c = await readCache(key);
    if (c && !c.stale) return c.data.jobs;
    try {
      const r = await API.post('/jobs/resume-match', { resumeId, userId, datePosted });
      const jobs: Job[] = r.data.jobs ?? [];
      await writeCache(key, { jobs, total: jobs.length, page: 1, hasMore: false, searchedAt: new Date().toISOString() });
      return jobs;
    } catch { return c?.data.jobs ?? []; }
  },

  async saveJob(userId: string, job: Job): Promise<void> {
    const raw = await AsyncStorage.getItem(`saved_${userId}`) ?? '[]';
    const list: Job[] = JSON.parse(raw);
    if (!list.find((j) => j.id === job.id)) {
      await AsyncStorage.setItem(`saved_${userId}`, JSON.stringify([{ ...job, isSaved: true }, ...list]));
    }
  },

  async unsaveJob(userId: string, jobId: string): Promise<void> {
    const raw = await AsyncStorage.getItem(`saved_${userId}`) ?? '[]';
    const list: Job[] = JSON.parse(raw);
    await AsyncStorage.setItem(`saved_${userId}`, JSON.stringify(list.filter((j) => j.id !== jobId)));
  },

  async getSavedJobs(userId: string): Promise<Job[]> {
    try {
      const raw = await AsyncStorage.getItem(`saved_${userId}`) ?? '[]';
      return JSON.parse(raw) as Job[];
    } catch { return []; }
  },

  getSourceLabel(source: JobSource): string {
    const m: Record<JobSource, string> = {
      linkedin: 'LinkedIn', indeed: 'Indeed', glassdoor: 'Glassdoor',
      naukri: 'Naukri', monster: 'Monster', dice: 'Dice',
      ziprecruiter: 'ZipRecruiter', simplyhired: 'SimplyHired',
      angel: 'AngelList', wellfound: 'Wellfound', remoteok: 'RemoteOK',
      weworkremotely: 'WWR', usajobs: 'USAJobs', gov: 'Government',
      company_career: 'Company Page', google_jobs: 'Google Jobs', other: 'Other',
    };
    return m[source] ?? source;
  },
};

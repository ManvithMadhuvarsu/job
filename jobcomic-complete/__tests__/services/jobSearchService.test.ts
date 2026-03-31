// __tests__/services/jobSearchService.test.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jobSearchService } from '../../src/services/jobSearchService';
import { Job, JobSearchResult } from '../../src/types';
import axios from 'axios';

jest.mock('axios');
const mockAxios = axios as jest.Mocked<typeof axios>;

// axios.create returns an instance — mock that instance
const mockPost = jest.fn();
jest.mock('axios', () => ({
  create: jest.fn(() => ({
    post: mockPost,
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  })),
}));

const mockSearchResult: JobSearchResult = {
  jobs: [
    {
      id: 'job-1',
      title: 'Software Engineer',
      company: 'Tech Co',
      location: 'Remote',
      workType: 'remote',
      employmentType: 'fulltime',
      description: 'Build things',
      requirements: [],
      skills: ['React', 'Node.js'],
      applyUrl: 'https://techco.com/apply',
      source: 'google_jobs',
      postedAt: new Date().toISOString(),
      matchScore: 82,
    },
  ],
  total: 1,
  page: 1,
  hasMore: false,
  searchedAt: new Date().toISOString(),
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe('jobSearchService', () => {
  describe('search', () => {
    it('returns results from API', async () => {
      mockPost.mockResolvedValueOnce({ data: mockSearchResult });
      const result = await jobSearchService.search({ keywords: ['React'] });
      expect(result.jobs).toHaveLength(1);
      expect(result.jobs[0].title).toBe('Software Engineer');
      expect(result.isStale).toBeUndefined();
    });

    it('caches successful results', async () => {
      mockPost.mockResolvedValueOnce({ data: mockSearchResult });
      await jobSearchService.search({ keywords: ['React'] });

      // Second call — should hit cache, not API
      const result = await jobSearchService.search({ keywords: ['React'] });
      expect(mockPost).toHaveBeenCalledTimes(1);
      expect(result.jobs).toHaveLength(1);
    });

    it('returns empty result on network failure with no cache', async () => {
      mockPost.mockRejectedValueOnce(new Error('Network Error'));
      const result = await jobSearchService.search({ keywords: ['Angular'] });
      expect(result.jobs).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('returns stale cache when API fails', async () => {
      // Prime cache
      mockPost.mockResolvedValueOnce({ data: mockSearchResult });
      await jobSearchService.search({ keywords: ['React'] });

      // Force cache to appear stale by manipulating stored timestamp
      const cacheKey = `jsr_${JSON.stringify({ keywords: ['React'] })}`;
      const raw = await AsyncStorage.getItem(cacheKey);
      const parsed = JSON.parse(raw!);
      parsed.at = Date.now() - 35 * 60 * 1000; // 35 min ago → stale
      await AsyncStorage.setItem(cacheKey, JSON.stringify(parsed));

      // API fails
      mockPost.mockRejectedValueOnce(new Error('Network Error'));

      const result = await jobSearchService.search({ keywords: ['React'] });
      expect(result.jobs).toHaveLength(1);
      expect(result.isStale).toBe(true);
    });

    it('skips cache when skipCache option is true', async () => {
      mockPost.mockResolvedValue({ data: mockSearchResult });
      await jobSearchService.search({ keywords: ['React'] });
      await jobSearchService.search({ keywords: ['React'] }, { skipCache: true });
      expect(mockPost).toHaveBeenCalledTimes(2);
    });
  });

  describe('saveJob / getSavedJobs / unsaveJob', () => {
    const userId = 'user-123';
    const job: Job = mockSearchResult.jobs[0];

    it('saves and retrieves a job', async () => {
      await jobSearchService.saveJob(userId, job);
      const saved = await jobSearchService.getSavedJobs(userId);
      expect(saved).toHaveLength(1);
      expect(saved[0].id).toBe('job-1');
      expect(saved[0].isSaved).toBe(true);
    });

    it('does not duplicate saved jobs', async () => {
      await jobSearchService.saveJob(userId, job);
      await jobSearchService.saveJob(userId, job);
      const saved = await jobSearchService.getSavedJobs(userId);
      expect(saved).toHaveLength(1);
    });

    it('unsaves a job', async () => {
      await jobSearchService.saveJob(userId, job);
      await jobSearchService.unsaveJob(userId, 'job-1');
      const saved = await jobSearchService.getSavedJobs(userId);
      expect(saved).toHaveLength(0);
    });

    it('returns empty array when no saved jobs', async () => {
      const saved = await jobSearchService.getSavedJobs('unknown-user');
      expect(saved).toEqual([]);
    });
  });

  describe('getSourceLabel', () => {
    it('returns correct label for known sources', () => {
      expect(jobSearchService.getSourceLabel('linkedin')).toBe('LinkedIn');
      expect(jobSearchService.getSourceLabel('google_jobs')).toBe('Google Jobs');
      expect(jobSearchService.getSourceLabel('usajobs')).toBe('USAJobs');
      expect(jobSearchService.getSourceLabel('remoteok')).toBe('RemoteOK');
      expect(jobSearchService.getSourceLabel('company_career')).toBe('Company Page');
      expect(jobSearchService.getSourceLabel('weworkremotely')).toBe('WWR');
    });

    it('returns source string for unknown sources', () => {
      expect(jobSearchService.getSourceLabel('other')).toBe('Other');
    });
  });
});

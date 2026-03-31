// __tests__/services/jobAggregator.test.ts
import axios from 'axios';
import { jobAggregator } from '../../src/services/jobAggregator';

jest.mock('axios');
const mockAxios = axios as jest.Mocked<typeof axios>;
// Mock the axios instance returned by axios.create
const mockGet = jest.fn();
jest.spyOn(axios, 'get').mockImplementation(mockGet);

const serpGoogleJobsResponse = {
  data: {
    jobs_results: [
      {
        job_id: 'gj-1',
        title: 'React Developer',
        company_name: 'Tech Co',
        location: 'San Francisco, CA',
        description: 'Build React applications with TypeScript',
        detected_extensions: {
          salary: '$120,000–$160,000 a year',
          posted_at: '2 days ago',
          schedule_type: 'Full-time',
        },
        job_highlights: [
          {
            title: 'Qualifications',
            items: ['3+ years React', 'TypeScript', 'CSS'],
          },
        ],
        related_links: [{ link: 'https://techco.com/apply' }],
      },
      {
        job_id: 'gj-2',
        title: 'Vue.js Engineer',
        company_name: 'Another Co',
        location: 'Remote',
        description: 'Vue.js remote position',
        detected_extensions: { posted_at: '1 day ago' },
      },
    ],
  },
};

const remoteOKResponse = {
  data: [
    { id: 1, position: 'Remote React Dev', company: 'Remote Corp', tags: ['react', 'typescript'], date: Math.floor(Date.now() / 1000 - 3600), url: 'https://remoteok.com/l/1', apply_url: 'https://apply.example.com', description: 'Remote React role', salary: '$100,000' },
    { id: 2, position: 'Python Engineer', company: 'Data Co', tags: ['python', 'django'], date: Math.floor(Date.now() / 1000 - 7200), url: 'https://remoteok.com/l/2', description: 'Python Django developer' },
  ],
};

describe('jobAggregator', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SERPAPI_KEY = 'test-serpapi-key';
    process.env.USAJOBS_API_KEY = undefined as any;
  });

  describe('search', () => {
    it('returns combined jobs from all available sources', async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes('serpapi.com') && url.includes('engine=google_jobs') || (typeof url === 'string' && url.includes('serpapi'))) {
          // All serpapi calls
          return Promise.resolve(serpGoogleJobsResponse);
        }
        if (url.includes('remoteok.com')) {
          return Promise.resolve(remoteOKResponse);
        }
        if (url.includes('weworkremotely.com')) {
          return Promise.resolve({ data: '<rss></rss>' }); // empty RSS
        }
        return Promise.resolve({ data: { jobs_results: [] } });
      });

      const result = await jobAggregator.search({
        keywords: ['React', 'TypeScript'],
        workType: ['remote'],
        datePosted: '3d',
      });

      expect(result.jobs.length).toBeGreaterThan(0);
      expect(result.sources.length).toBeGreaterThan(0);
    });

    it('deduplicates jobs with same title and company', async () => {
      // Return the same job from two "sources" by returning same data twice
      let callCount = 0;
      mockGet.mockImplementation(() => {
        callCount++;
        return Promise.resolve({
          data: {
            jobs_results: [
              { job_id: `dup-${callCount}`, title: 'React Developer', company_name: 'Acme', location: 'Remote', description: 'React role', detected_extensions: {} },
            ],
          },
        });
      });

      const result = await jobAggregator.search({ keywords: ['React'] });
      const acmeJobs = result.jobs.filter(
        (j) => j.company === 'Acme' && j.title === 'React Developer'
      );
      expect(acmeJobs.length).toBeLessThanOrEqual(1);
    });

    it('continues when one source fails', async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes('serpapi.com')) {
          return Promise.reject(new Error('SerpAPI error'));
        }
        if (url.includes('remoteok.com')) {
          return Promise.resolve(remoteOKResponse);
        }
        return Promise.resolve({ data: '<rss></rss>' });
      });

      // Should not throw
      const result = await jobAggregator.search({ keywords: ['React'], workType: ['remote'] });
      expect(result).toBeDefined();
      expect(Array.isArray(result.jobs)).toBe(true);
    });

    it('returns empty jobs array when all sources fail', async () => {
      mockGet.mockRejectedValue(new Error('All down'));
      const result = await jobAggregator.search({ keywords: ['React'] });
      expect(result.jobs).toEqual([]);
      expect(result.sources).toEqual([]);
    });

    it('skips USAJobs when sector filter excludes government', async () => {
      mockGet.mockResolvedValue({ data: { jobs_results: [] } });
      process.env.USAJOBS_API_KEY = 'test-key';
      process.env.USAJOBS_USER_AGENT = 'test@test.com';

      await jobAggregator.search({
        keywords: ['Engineer'],
        sector: ['private', 'startup'], // no government
      });

      const calls = mockGet.mock.calls.map((c) => c[0] as string);
      const usajobsCalled = calls.some((url) => url?.includes('usajobs.gov'));
      expect(usajobsCalled).toBe(false);
    });

    it('skips remote portals when workType excludes remote', async () => {
      mockGet.mockResolvedValue({ data: { jobs_results: [] } });

      await jobAggregator.search({
        keywords: ['Engineer'],
        workType: ['onsite'],
      });

      const calls = mockGet.mock.calls.map((c) => c[0] as string);
      const remoteOKCalled = calls.some((url) => url?.includes('remoteok.com'));
      expect(remoteOKCalled).toBe(false);
    });

    it('assigns correct source field to jobs', async () => {
      mockGet.mockImplementation((url: string) => {
        if (url.includes('remoteok.com')) return Promise.resolve(remoteOKResponse);
        return Promise.resolve({ data: { jobs_results: [] } });
      });

      const result = await jobAggregator.search({ keywords: ['React'], workType: ['remote'] });
      const remoteJobs = result.jobs.filter((j) => j.source === 'remoteok');
      expect(remoteJobs.length).toBeGreaterThan(0);
    });
  });
});

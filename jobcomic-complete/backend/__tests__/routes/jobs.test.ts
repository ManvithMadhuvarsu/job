// __tests__/routes/jobs.test.ts
import request from 'supertest';
import { app } from '../../src/app';
import { jobAggregator } from '../../src/services/jobAggregator';
import { aiParser } from '../../src/services/aiParser';

jest.mock('../../src/services/jobAggregator');
jest.mock('../../src/services/aiParser');
jest.mock('../../src/middleware/auth', () => ({
  requireAuth: (_req: any, _res: any, next: any) => next(),
  requireApiKey: (_req: any, _res: any, next: any) => next(),
}));
jest.mock('../../src/utils/firebaseAdmin', () => ({
  getFirebaseAdmin: jest.fn(),
  getFirestore: jest.fn(() => ({
    doc: jest.fn(() => ({
      get: jest.fn().mockResolvedValue({
        data: () => ({ resumeKeywords: ['React', 'TypeScript'], resumeSkills: ['React'] }),
      }),
    })),
    collection: jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      get: jest.fn().mockResolvedValue({ size: 0, docs: [] }),
    })),
  })),
}));

const mockAggregator = jobAggregator as jest.Mocked<typeof jobAggregator>;
const mockAiParserModule = aiParser as jest.Mocked<typeof aiParser>;

const mockJobs = [
  {
    id: 'j1',
    title: 'React Developer',
    company: 'Tech Co',
    location: 'Remote',
    workType: 'remote' as const,
    employmentType: 'fulltime' as const,
    description: 'Build React apps',
    requirements: [],
    skills: ['React', 'TypeScript'],
    applyUrl: 'https://techco.com/apply',
    source: 'google_jobs' as const,
    postedAt: new Date().toISOString(),
    sector: 'private' as const,
  },
  {
    id: 'j2',
    title: 'Node.js Engineer',
    company: 'Backend Ltd',
    location: 'New York',
    workType: 'hybrid' as const,
    employmentType: 'fulltime' as const,
    description: 'Node microservices',
    requirements: [],
    skills: ['Node.js', 'TypeScript'],
    applyUrl: 'https://backend.com/jobs',
    source: 'linkedin' as const,
    postedAt: new Date().toISOString(),
    sector: 'startup' as const,
  },
];

const mockSearchResult = {
  jobs: mockJobs,
  sources: [{ name: 'Google Jobs', count: 2 }],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockAggregator.search = jest.fn().mockResolvedValue(mockSearchResult);
  mockAiParserModule.calculateMatchScore = jest.fn().mockResolvedValue(82);
});

describe('POST /api/jobs/search', () => {
  it('returns 400 when keywords is empty array', async () => {
    const res = await request(app).post('/api/jobs/search').send({ keywords: [] });
    expect(res.status).toBe(400);
  });

  it('returns 400 when keywords is missing', async () => {
    const res = await request(app).post('/api/jobs/search').send({});
    expect(res.status).toBe(400);
  });

  it('returns jobs from aggregator', async () => {
    const res = await request(app)
      .post('/api/jobs/search')
      .send({ keywords: ['React', 'TypeScript'], datePosted: '24h' });

    expect(res.status).toBe(200);
    expect(res.body.jobs).toHaveLength(2);
    expect(res.body.total).toBe(2);
    expect(res.body.sources).toHaveLength(1);
    expect(res.body.searchedAt).toBeDefined();
  });

  it('passes all search params to aggregator', async () => {
    await request(app).post('/api/jobs/search').send({
      keywords: ['Python'],
      location: 'Austin, TX',
      workType: ['remote'],
      datePosted: '3d',
      sector: ['startup'],
    });

    expect(mockAggregator.search).toHaveBeenCalledWith(
      expect.objectContaining({
        keywords: ['Python'],
        location: 'Austin, TX',
        workType: ['remote'],
        datePosted: '3d',
        sector: ['startup'],
      })
    );
  });

  it('paginates results correctly', async () => {
    const manyJobs = Array.from({ length: 80 }, (_, i) => ({ ...mockJobs[0], id: `j${i}` }));
    mockAggregator.search = jest.fn().mockResolvedValue({ jobs: manyJobs, sources: [] });

    const res = await request(app)
      .post('/api/jobs/search')
      .send({ keywords: ['React'], page: 2, limit: 20 });

    expect(res.body.jobs).toHaveLength(20);
    expect(res.body.page).toBe(2);
    expect(res.body.hasMore).toBe(true);
  });

  it('caps limit at 100', async () => {
    const manyJobs = Array.from({ length: 200 }, (_, i) => ({ ...mockJobs[0], id: `j${i}` }));
    mockAggregator.search = jest.fn().mockResolvedValue({ jobs: manyJobs, sources: [] });

    const res = await request(app)
      .post('/api/jobs/search')
      .send({ keywords: ['React'], limit: 500 });

    expect(res.body.jobs).toHaveLength(100);
  });

  it('returns 500 on aggregator failure', async () => {
    mockAggregator.search = jest.fn().mockRejectedValue(new Error('Search service down'));
    const res = await request(app).post('/api/jobs/search').send({ keywords: ['React'] });
    expect(res.status).toBe(500);
  });
});

describe('POST /api/jobs/match-score', () => {
  it('returns 400 when required fields are missing', async () => {
    const res = await request(app).post('/api/jobs/match-score').send({});
    expect(res.status).toBe(400);
  });

  it('returns match score', async () => {
    const res = await request(app).post('/api/jobs/match-score').send({
      resumeKeywords: ['React', 'TypeScript'],
      jobDescription: 'React TypeScript engineer needed',
      jobSkills: ['React', 'TypeScript', 'CSS'],
      jobTitle: 'Frontend Engineer',
    });

    expect(res.status).toBe(200);
    expect(res.body.score).toBe(82);
  });

  it('calls aiParser.calculateMatchScore with correct args', async () => {
    await request(app).post('/api/jobs/match-score').send({
      resumeKeywords: ['React'],
      resumeSkills: ['TypeScript'],
      jobDescription: 'React dev role',
      jobSkills: ['React'],
      jobTitle: 'Developer',
    });

    expect(mockAiParserModule.calculateMatchScore).toHaveBeenCalledWith(
      ['React'], ['TypeScript'], 'React dev role', ['React'], 'Developer'
    );
  });
});

describe('POST /api/jobs/resume-match', () => {
  it('returns 400 when userId is missing', async () => {
    const res = await request(app)
      .post('/api/jobs/resume-match')
      .send({ resumeId: 'r1' });
    expect(res.status).toBe(400);
  });

  it('returns jobs matched to resume keywords', async () => {
    const res = await request(app)
      .post('/api/jobs/resume-match')
      .send({ resumeId: 'r1', userId: 'u1', datePosted: '24h' });

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.jobs)).toBe(true);
    // Jobs should have matchScore added
    res.body.jobs.forEach((j: any) => {
      expect(typeof j.matchScore).toBe('number');
      expect(j.matchScore).toBeGreaterThanOrEqual(40);
      expect(j.matchScore).toBeLessThanOrEqual(98);
    });
  });

  it('returns jobs sorted by matchScore descending', async () => {
    const res = await request(app)
      .post('/api/jobs/resume-match')
      .send({ resumeId: 'r1', userId: 'u1' });

    const scores = res.body.jobs.map((j: any) => j.matchScore);
    const sorted = [...scores].sort((a, b) => b - a);
    expect(scores).toEqual(sorted);
  });
});

describe('GET /health', () => {
  it('returns ok status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.timestamp).toBeDefined();
  });
});

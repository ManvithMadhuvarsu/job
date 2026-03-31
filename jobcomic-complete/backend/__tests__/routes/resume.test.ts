// __tests__/routes/resume.test.ts
import request from 'supertest';
import { app } from '../../src/app';
import { resumeExtractor } from '../../src/services/resumeExtractor';
import { aiParser } from '../../src/services/aiParser';
import * as admin from 'firebase-admin';

jest.mock('../../src/services/resumeExtractor');
jest.mock('../../src/services/aiParser');
jest.mock('../../src/utils/firebaseAdmin', () => ({
  getFirebaseAdmin: jest.fn(),
  getFirestore: jest.fn(() => ({
    doc: jest.fn(() => ({
      update: jest.fn().mockResolvedValue(undefined),
      get: jest.fn().mockResolvedValue({ exists: true, data: () => ({}) }),
    })),
  })),
}));

// Bypass auth middleware for tests
jest.mock('../../src/middleware/auth', () => ({
  requireAuth: (_req: any, _res: any, next: any) => next(),
  requireApiKey: (_req: any, _res: any, next: any) => next(),
}));

const mockExtractor = resumeExtractor as jest.Mocked<typeof resumeExtractor>;
const mockAiParser = aiParser as jest.Mocked<typeof aiParser>;

const mockParsedResume = {
  name: 'Jane Smith',
  email: 'jane@example.com',
  skills: ['React', 'TypeScript'],
  experience: [],
  education: [],
  keywords: ['React', 'TypeScript', 'JavaScript'],
  jobTitles: ['Frontend Developer'],
  industries: ['Technology'],
  experienceYears: 4,
  certifications: [],
  languages: ['English'],
};

const mockATSScore = {
  overall: 74,
  breakdown: { keywords: 80, formatting: 85, skills: 75, experience: 70, education: 65 },
  improvements: [],
  strengths: ['Good skills section'],
  missingKeywords: ['Docker'],
  calculatedAt: new Date().toISOString(),
};

describe('POST /api/resume/parse', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExtractor.extractFromUrl = jest.fn().mockResolvedValue({
      text: 'A '.repeat(100), // meets minimum length check
      format: 'pdf',
      pageCount: 1,
    });
    mockExtractor.cleanText = jest.fn((t) => t);
    mockAiParser.parseResume = jest.fn().mockResolvedValue(mockParsedResume);
    mockAiParser.calculateATSScore = jest.fn().mockResolvedValue(mockATSScore);
  });

  it('returns 400 when fileUrl is missing', async () => {
    const res = await request(app).post('/api/resume/parse').send({});
    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  it('returns 400 when fileUrl is not a valid URL', async () => {
    const res = await request(app)
      .post('/api/resume/parse')
      .send({ fileUrl: 'not-a-url' });
    expect(res.status).toBe(400);
  });

  it('parses resume and returns parsedData + atsScore', async () => {
    const res = await request(app).post('/api/resume/parse').send({
      fileUrl: 'https://storage.example.com/resume.pdf',
      resumeId: 'resume-123',
      userId: 'user-456',
    });

    expect(res.status).toBe(200);
    expect(res.body.parsedData.name).toBe('Jane Smith');
    expect(res.body.atsScore.overall).toBe(74);
    expect(mockExtractor.extractFromUrl).toHaveBeenCalledWith(
      'https://storage.example.com/resume.pdf'
    );
  });

  it('returns 422 when extracted text is too short', async () => {
    mockExtractor.cleanText = jest.fn().mockReturnValue('short'); // < 50 chars
    const res = await request(app).post('/api/resume/parse').send({
      fileUrl: 'https://storage.example.com/resume.pdf',
    });
    expect(res.status).toBe(422);
    expect(res.body.error).toContain('not enough text');
  });

  it('returns 500 when AI parsing fails', async () => {
    mockAiParser.parseResume = jest.fn().mockRejectedValue(new Error('OpenAI error'));
    const res = await request(app).post('/api/resume/parse').send({
      fileUrl: 'https://storage.example.com/resume.pdf',
    });
    expect(res.status).toBe(500);
    expect(res.body.error).toBeDefined();
  });

  it('calls Firestore update when resumeId and userId are provided', async () => {
    const { getFirestore } = require('../../src/utils/firebaseAdmin');
    const mockUpdate = jest.fn().mockResolvedValue(undefined);
    getFirestore.mockReturnValue({
      doc: jest.fn().mockReturnValue({ update: mockUpdate }),
    });

    await request(app).post('/api/resume/parse').send({
      fileUrl: 'https://storage.example.com/resume.pdf',
      resumeId: 'r123',
      userId: 'u456',
    });

    expect(mockUpdate).toHaveBeenCalled();
  });
});

describe('POST /api/resume/ats-score', () => {
  beforeEach(() => {
    mockAiParser.calculateATSScore = jest.fn().mockResolvedValue(mockATSScore);
  });

  it('returns 400 when parsedResume is missing', async () => {
    const res = await request(app).post('/api/resume/ats-score').send({});
    expect(res.status).toBe(400);
  });

  it('returns ATS score for valid parsedResume', async () => {
    const res = await request(app)
      .post('/api/resume/ats-score')
      .send({ parsedResume: mockParsedResume });
    expect(res.status).toBe(200);
    expect(res.body.overall).toBe(74);
  });

  it('passes targetRole to aiParser when provided', async () => {
    await request(app)
      .post('/api/resume/ats-score')
      .send({ parsedResume: mockParsedResume, targetRole: 'Data Engineer' });
    expect(mockAiParser.calculateATSScore).toHaveBeenCalledWith(
      mockParsedResume, 'Data Engineer'
    );
  });
});

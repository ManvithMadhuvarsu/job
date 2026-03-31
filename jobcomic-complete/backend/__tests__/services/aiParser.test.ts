// __tests__/services/aiParser.test.ts
import { aiParser } from '../../src/services/aiParser';
import OpenAI from 'openai';

jest.mock('openai');
const MockOpenAI = OpenAI as jest.MockedClass<typeof OpenAI>;

const mockCreate = jest.fn();
MockOpenAI.prototype.chat = {
  completions: { create: mockCreate },
} as any;

const mockParsedResume = {
  name: 'Jane Smith',
  email: 'jane@example.com',
  phone: '+1-555-0100',
  location: 'Austin, TX',
  summary: 'Experienced software engineer',
  skills: ['React', 'TypeScript', 'Node.js', 'Python', 'AWS'],
  experience: [
    {
      company: 'Tech Corp',
      title: 'Senior Engineer',
      startDate: '2021-01',
      endDate: null,
      current: true,
      description: 'Built scalable microservices',
      skills: ['Node.js', 'AWS'],
    },
    {
      company: 'Startup Inc',
      title: 'Engineer',
      startDate: '2018-06',
      endDate: '2020-12',
      current: false,
      description: 'Developed React applications',
      skills: ['React'],
    },
  ],
  education: [
    {
      institution: 'University of Texas',
      degree: 'Bachelor of Science',
      field: 'Computer Science',
      startDate: '2014-09',
      endDate: '2018-05',
      gpa: '3.7',
    },
  ],
  certifications: ['AWS Certified Developer'],
  languages: ['English', 'Spanish'],
  keywords: ['React', 'TypeScript', 'microservices', 'AWS', 'Node.js'],
  jobTitles: ['Software Engineer', 'Full Stack Developer'],
  industries: ['Technology', 'SaaS'],
  experienceYears: 6,
};

const mockATSScore = {
  overall: 78,
  breakdown: {
    keywords: 85,
    formatting: 90,
    skills: 80,
    experience: 75,
    education: 70,
  },
  improvements: [
    {
      category: 'Keywords',
      priority: 'high' as const,
      suggestion: 'Add more industry-specific keywords',
      impact: 'Could increase ATS score by 10-15 points',
    },
  ],
  strengths: ['Strong technical skills', 'Clear work history'],
  missingKeywords: ['Docker', 'Kubernetes', 'CI/CD'],
  calculatedAt: '2024-01-01T00:00:00.000Z',
};

describe('aiParser', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('parseResume', () => {
    it('calls OpenAI and returns parsed resume', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockParsedResume) } }],
      });

      const result = await aiParser.parseResume('Sample resume text here...');
      expect(result.name).toBe('Jane Smith');
      expect(result.email).toBe('jane@example.com');
      expect(result.skills).toContain('React');
      expect(result.experience).toHaveLength(2);
      expect(result.keywords).toContain('TypeScript');
    });

    it('always returns array fields even if AI omits them', async () => {
      const minimalResume = {
        name: 'John Doe',
        email: 'john@test.com',
        // missing all array fields
      };
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(minimalResume) } }],
      });

      const result = await aiParser.parseResume('minimal resume');
      expect(Array.isArray(result.skills)).toBe(true);
      expect(Array.isArray(result.experience)).toBe(true);
      expect(Array.isArray(result.education)).toBe(true);
      expect(Array.isArray(result.keywords)).toBe(true);
      expect(Array.isArray(result.jobTitles)).toBe(true);
      expect(Array.isArray(result.certifications)).toBe(true);
    });

    it('throws on invalid JSON from OpenAI', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: 'not valid json {{{{' } }],
      });
      await expect(aiParser.parseResume('text')).rejects.toThrow('Resume parsing failed');
    });

    it('throws on OpenAI API error', async () => {
      mockCreate.mockRejectedValueOnce(new Error('Rate limit exceeded'));
      await expect(aiParser.parseResume('text')).rejects.toThrow('Rate limit exceeded');
    });

    it('uses json_object response format', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockParsedResume) } }],
      });
      await aiParser.parseResume('resume text');
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ response_format: { type: 'json_object' } })
      );
    });
  });

  describe('calculateATSScore', () => {
    it('returns ATS score with all required fields', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockATSScore) } }],
      });

      const result = await aiParser.calculateATSScore(mockParsedResume);
      expect(result.overall).toBe(78);
      expect(result.breakdown.keywords).toBe(85);
      expect(result.improvements).toHaveLength(1);
      expect(result.strengths).toHaveLength(2);
      expect(result.missingKeywords).toContain('Docker');
    });

    it('always overwrites calculatedAt with current timestamp', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ ...mockATSScore, calculatedAt: '2000-01-01T00:00:00.000Z' }) } }],
      });

      const before = Date.now();
      const result = await aiParser.calculateATSScore(mockParsedResume);
      const after = Date.now();

      const resultTime = new Date(result.calculatedAt).getTime();
      expect(resultTime).toBeGreaterThanOrEqual(before);
      expect(resultTime).toBeLessThanOrEqual(after);
    });

    it('returns empty arrays when improvements or keywords are missing', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify({ overall: 50, breakdown: { keywords: 50, formatting: 50, skills: 50, experience: 50, education: 50 }, calculatedAt: '' }) } }],
      });

      const result = await aiParser.calculateATSScore(mockParsedResume);
      expect(Array.isArray(result.improvements)).toBe(true);
      expect(Array.isArray(result.strengths)).toBe(true);
      expect(Array.isArray(result.missingKeywords)).toBe(true);
    });

    it('includes target role in prompt when provided', async () => {
      mockCreate.mockResolvedValueOnce({
        choices: [{ message: { content: JSON.stringify(mockATSScore) } }],
      });

      await aiParser.calculateATSScore(mockParsedResume, 'Data Engineer');
      const callArgs = mockCreate.mock.calls[0][0];
      const prompt = callArgs.messages[1].content;
      expect(prompt).toContain('Data Engineer');
    });
  });

  describe('calculateMatchScore', () => {
    it('returns a number between 40 and 98', async () => {
      const score = await aiParser.calculateMatchScore(
        ['React', 'TypeScript', 'Node.js'],
        ['React', 'JavaScript'],
        'We need a React developer with TypeScript experience',
        ['React', 'TypeScript', 'CSS'],
        'Frontend Engineer'
      );
      expect(score).toBeGreaterThanOrEqual(40);
      expect(score).toBeLessThanOrEqual(98);
    });

    it('returns higher score when resume matches job well', async () => {
      const highScore = await aiParser.calculateMatchScore(
        ['React', 'TypeScript', 'GraphQL', 'Node.js', 'AWS'],
        ['React', 'TypeScript', 'GraphQL'],
        'React TypeScript GraphQL Node.js AWS engineer',
        ['React', 'TypeScript', 'GraphQL', 'Node.js', 'AWS'],
        'Senior Frontend Engineer'
      );
      const lowScore = await aiParser.calculateMatchScore(
        ['React', 'TypeScript'],
        ['React'],
        'Java Spring Boot Kubernetes microservices',
        ['Java', 'Spring Boot', 'Kubernetes', 'PostgreSQL'],
        'Java Backend Engineer'
      );
      expect(highScore).toBeGreaterThan(lowScore);
    });

    it('returns integer score', async () => {
      const score = await aiParser.calculateMatchScore(
        ['React'], [], 'React developer needed', ['React'], 'Engineer'
      );
      expect(Number.isInteger(score)).toBe(true);
    });

    it('handles empty job skills gracefully', async () => {
      const score = await aiParser.calculateMatchScore(
        ['React', 'TypeScript'], [], 'Need a developer', [], 'Developer'
      );
      expect(score).toBeGreaterThanOrEqual(40);
    });
  });
});

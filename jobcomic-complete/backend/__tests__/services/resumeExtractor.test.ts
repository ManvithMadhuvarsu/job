// __tests__/services/resumeExtractor.test.ts
import { resumeExtractor } from '../../src/services/resumeExtractor';
import axios from 'axios';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

jest.mock('axios');
jest.mock('pdf-parse');
jest.mock('mammoth');

const mockAxios = axios as jest.Mocked<typeof axios>;
const mockPdfParse = pdfParse as jest.MockedFunction<typeof pdfParse>;
const mockMammoth = mammoth as jest.Mocked<typeof mammoth>;

describe('resumeExtractor', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('extractFromUrl', () => {
    it('extracts text from PDF based on content-type', async () => {
      const pdfBuffer = Buffer.from('fake pdf data');
      mockAxios.get = jest.fn().mockResolvedValue({
        data: pdfBuffer.buffer,
        headers: { 'content-type': 'application/pdf' },
      });
      mockPdfParse.mockResolvedValue({
        text: 'John Doe\nSoftware Engineer\n5 years experience',
        numpages: 2,
        numrender: 2,
        info: {},
        metadata: {},
        version: '1.4',
      } as any);

      const result = await resumeExtractor.extractFromUrl('https://example.com/resume.pdf');
      expect(result.format).toBe('pdf');
      expect(result.text).toContain('John Doe');
      expect(result.pageCount).toBe(2);
    });

    it('extracts text from PDF based on URL extension', async () => {
      const pdfBuffer = Buffer.from('fake pdf data');
      mockAxios.get = jest.fn().mockResolvedValue({
        data: pdfBuffer.buffer,
        headers: { 'content-type': 'application/octet-stream' },
      });
      mockPdfParse.mockResolvedValue({
        text: 'Resume content', numpages: 1, numrender: 1, info: {}, metadata: {}, version: '1.4',
      } as any);

      const result = await resumeExtractor.extractFromUrl('https://storage.example.com/resume.pdf');
      expect(result.format).toBe('pdf');
    });

    it('extracts text from DOCX based on content-type', async () => {
      const docxBuffer = Buffer.from('fake docx data');
      mockAxios.get = jest.fn().mockResolvedValue({
        data: docxBuffer.buffer,
        headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      });
      mockMammoth.extractRawText = jest.fn().mockResolvedValue({
        value: 'Jane Smith\nProduct Manager',
        messages: [],
      });

      const result = await resumeExtractor.extractFromUrl('https://example.com/cv.docx');
      expect(result.format).toBe('docx');
      expect(result.text).toContain('Jane Smith');
    });

    it('falls back to plain text for unknown types', async () => {
      const textData = Buffer.from('Plain text resume content');
      mockAxios.get = jest.fn().mockResolvedValue({
        data: textData.buffer,
        headers: { 'content-type': 'text/plain' },
      });

      const result = await resumeExtractor.extractFromUrl('https://example.com/resume.txt');
      expect(result.format).toBe('txt');
      expect(result.text).toContain('Plain text resume content');
    });

    it('propagates network errors', async () => {
      mockAxios.get = jest.fn().mockRejectedValue(new Error('ECONNREFUSED'));
      await expect(
        resumeExtractor.extractFromUrl('https://example.com/resume.pdf')
      ).rejects.toThrow('ECONNREFUSED');
    });
  });

  describe('cleanText', () => {
    it('normalizes Windows line endings', () => {
      const input = 'line1\r\nline2\r\nline3';
      expect(resumeExtractor.cleanText(input)).toBe('line1\nline2\nline3');
    });

    it('collapses multiple blank lines', () => {
      const input = 'Section 1\n\n\n\n\nSection 2';
      const result = resumeExtractor.cleanText(input);
      expect(result).not.toContain('\n\n\n\n');
      expect(result).toContain('Section 1');
      expect(result).toContain('Section 2');
    });

    it('collapses multiple spaces', () => {
      const input = 'John    Doe    Engineer';
      const result = resumeExtractor.cleanText(input);
      expect(result).not.toMatch(/ {3,}/);
    });

    it('strips non-printable ASCII characters', () => {
      const input = 'Hello\x00\x01\x02World';
      const result = resumeExtractor.cleanText(input);
      expect(result).not.toMatch(/[\x00-\x1F]/);
      expect(result).toContain('Hello');
      expect(result).toContain('World');
    });

    it('preserves normal text content', () => {
      const input = 'Software Engineer with 5 years experience in React and Node.js';
      expect(resumeExtractor.cleanText(input)).toBe(input.trim());
    });

    it('trims leading and trailing whitespace', () => {
      const input = '   \n\n  Resume content here  \n\n  ';
      expect(resumeExtractor.cleanText(input)).toBe('Resume content here');
    });
  });
});

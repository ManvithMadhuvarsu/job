// src/services/resumeExtractor.ts
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';
import axios from 'axios';
import { logger } from '../utils/logger';

export interface ExtractedText {
  text: string;
  pageCount?: number;
  format: 'pdf' | 'docx' | 'doc' | 'txt';
}

export const resumeExtractor = {
  /**
   * Download file from URL and extract plain text.
   * Supports PDF, DOCX, DOC, TXT.
   */
  async extractFromUrl(fileUrl: string): Promise<ExtractedText> {
    logger.debug('Downloading resume', { fileUrl });

    const response = await axios.get<ArrayBuffer>(fileUrl, {
      responseType: 'arraybuffer',
      timeout: 30000,
    });

    const buffer = Buffer.from(response.data);
    const contentType = response.headers['content-type'] ?? '';

    if (contentType.includes('pdf') || fileUrl.toLowerCase().includes('.pdf')) {
      return resumeExtractor.extractPdf(buffer);
    }

    if (
      contentType.includes('wordprocessingml') ||
      fileUrl.toLowerCase().includes('.docx')
    ) {
      return resumeExtractor.extractDocx(buffer);
    }

    if (
      contentType.includes('msword') ||
      fileUrl.toLowerCase().includes('.doc')
    ) {
      // Try mammoth for old .doc format too
      return resumeExtractor.extractDocx(buffer);
    }

    // Fallback: assume plain text
    return {
      text: buffer.toString('utf-8'),
      format: 'txt',
    };
  },

  async extractPdf(buffer: Buffer): Promise<ExtractedText> {
    const data = await pdfParse(buffer, {
      // Preserve layout for better parsing
      normalizeWhitespace: false,
    });

    return {
      text: data.text,
      pageCount: data.numpages,
      format: 'pdf',
    };
  },

  async extractDocx(buffer: Buffer): Promise<ExtractedText> {
    const result = await mammoth.extractRawText({ buffer });
    return {
      text: result.value,
      format: 'docx',
    };
  },

  /**
   * Pre-process extracted text for better AI parsing.
   * Normalizes whitespace, removes noise characters.
   */
  cleanText(raw: string): string {
    return raw
      .replace(/\r\n/g, '\n')
      .replace(/\t/g, ' ')
      .replace(/ {3,}/g, '  ')          // collapse 3+ spaces → 2
      .replace(/\n{4,}/g, '\n\n\n')     // collapse 4+ newlines → 3
      .replace(/[^\x20-\x7E\n]/g, ' ')  // strip non-printable ASCII
      .trim();
  },
};

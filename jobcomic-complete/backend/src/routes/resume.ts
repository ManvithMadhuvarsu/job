// src/routes/resume.ts
import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { resumeExtractor } from '../services/resumeExtractor';
import { aiParser } from '../services/aiParser';
import { getFirestore } from '../utils/firebaseAdmin';
import { logger } from '../utils/logger';
import { ParsedResume } from '../types';

export const resumeRouter = Router();

// ─── POST /resume/parse ──────────────────────────────────────────────────────
// Accepts a Firebase Storage URL, downloads, extracts text, parses with AI.
// Also writes result back to Firestore.

resumeRouter.post(
  '/parse',
  [
    body('fileUrl').isURL().withMessage('fileUrl must be a valid URL'),
    body('resumeId').optional().isString(),
    body('userId').optional().isString(),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { fileUrl, resumeId, userId } = req.body as {
      fileUrl: string;
      resumeId?: string;
      userId?: string;
    };

    try {
      logger.info('Parsing resume', { resumeId, userId });

      // 1. Extract text from PDF/DOCX
      const extracted = await resumeExtractor.extractFromUrl(fileUrl);
      const cleanText = resumeExtractor.cleanText(extracted.text);

      if (cleanText.length < 50) {
        return res.status(422).json({
          error: 'Could not extract enough text from this file. Please ensure it is not a scanned image.',
        });
      }

      // 2. Parse with AI
      const parsedData = await aiParser.parseResume(cleanText);

      // 3. Calculate ATS score
      const atsScore = await aiParser.calculateATSScore(parsedData);

      // 4. Write back to Firestore (if IDs provided)
      if (resumeId && userId) {
        const db = getFirestore();
        await db.doc(`resumes/${resumeId}`).update({
          parsedData,
          atsScore,
          status: 'ready',
          parsedAt: new Date().toISOString(),
        });

        // Save keywords to user doc for job matching
        await db.doc(`users/${userId}`).set(
          {
            resumeKeywords: parsedData.keywords,
            jobTitles: parsedData.jobTitles,
            resumeSkills: parsedData.skills,
            lastResumeId: resumeId,
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );

        logger.info('Resume parsed and saved to Firestore', { resumeId });
      }

      return res.json({ parsedData, atsScore });
    } catch (err: any) {
      logger.error('Resume parsing failed', { error: err.message, resumeId });

      // Mark as error in Firestore
      if (resumeId) {
        try {
          const db = getFirestore();
          await db.doc(`resumes/${resumeId}`).update({ status: 'error' });
        } catch { /* ignore */ }
      }

      return res.status(500).json({ error: err.message || 'Resume parsing failed' });
    }
  }
);

// ─── POST /resume/ats-score ──────────────────────────────────────────────────

resumeRouter.post(
  '/ats-score',
  [body('parsedResume').isObject()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { parsedResume, targetRole } = req.body as {
        parsedResume: ParsedResume;
        targetRole?: string;
      };
      const atsScore = await aiParser.calculateATSScore(parsedResume, targetRole);
      return res.json(atsScore);
    } catch (err: any) {
      logger.error('ATS scoring failed', { error: err.message });
      return res.status(500).json({ error: err.message });
    }
  }
);

// ─── POST /resume/improvements ───────────────────────────────────────────────

resumeRouter.post(
  '/improvements',
  [body('parsedResume').isObject()],
  async (req: Request, res: Response) => {
    try {
      const { parsedResume, targetRole } = req.body as {
        parsedResume: ParsedResume;
        targetRole?: string;
      };
      const atsScore = await aiParser.calculateATSScore(parsedResume, targetRole);
      return res.json(atsScore.improvements);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
);

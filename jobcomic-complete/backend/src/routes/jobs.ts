// src/routes/jobs.ts
import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { jobAggregator } from '../services/jobAggregator';
import { aiParser } from '../services/aiParser';
import { getFirestore } from '../utils/firebaseAdmin';
import { logger } from '../utils/logger';
import { JobSearchParams, MatchScoreRequest, ResumeMatchRequest } from '../types';

export const jobsRouter = Router();

// ─── POST /jobs/search ───────────────────────────────────────────────────────

jobsRouter.post(
  '/search',
  [
    body('keywords').isArray({ min: 1 }).withMessage('keywords must be a non-empty array'),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const params = req.body as JobSearchParams;
    const page = params.page ?? 1;
    const limit = Math.min(params.limit ?? 50, 100);

    try {
      const { jobs, sources } = await jobAggregator.search(params);

      // Paginate
      const start = (page - 1) * limit;
      const paginated = jobs.slice(start, start + limit);

      return res.json({
        jobs: paginated,
        total: jobs.length,
        page,
        hasMore: start + limit < jobs.length,
        searchedAt: new Date().toISOString(),
        sources,
      });
    } catch (err: any) {
      logger.error('Job search failed', { error: err.message, params });
      return res.status(500).json({ error: err.message || 'Job search failed' });
    }
  }
);

// ─── POST /jobs/match-score ──────────────────────────────────────────────────

jobsRouter.post(
  '/match-score',
  [
    body('resumeKeywords').isArray(),
    body('jobDescription').isString(),
    body('jobSkills').isArray(),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { resumeKeywords, resumeSkills = [], jobDescription, jobSkills, jobTitle = '' } =
        req.body as MatchScoreRequest & { resumeSkills?: string[] };

      const score = await aiParser.calculateMatchScore(
        resumeKeywords,
        resumeSkills,
        jobDescription,
        jobSkills,
        jobTitle
      );

      return res.json({ score });
    } catch (err: any) {
      logger.error('Match scoring failed', { error: err.message });
      return res.status(500).json({ error: err.message });
    }
  }
);

// ─── POST /jobs/resume-match ─────────────────────────────────────────────────
// Fetches jobs matched to a specific resume's keywords.
// Called by the mobile app's background fetch task.

jobsRouter.post(
  '/resume-match',
  [
    body('resumeId').isString(),
    body('userId').isString(),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { resumeId, userId, datePosted = '24h' } = req.body as ResumeMatchRequest;

    try {
      const db = getFirestore();

      // Get resume keywords from Firestore
      const userDoc = await db.doc(`users/${userId}`).get();
      const resumeDoc = await db.doc(`resumes/${resumeId}`).get();

      const keywords: string[] =
        userDoc.data()?.resumeKeywords ??
        resumeDoc.data()?.parsedData?.keywords ??
        [];

      const skills: string[] =
        userDoc.data()?.resumeSkills ??
        resumeDoc.data()?.parsedData?.skills ??
        [];

      if (keywords.length === 0) {
        return res.json({ jobs: [], total: 0, page: 1, hasMore: false, searchedAt: new Date().toISOString(), sources: [] });
      }

      // Search with resume keywords
      const { jobs, sources } = await jobAggregator.search({
        keywords: keywords.slice(0, 8),
        datePosted,
        workType: ['remote', 'hybrid', 'onsite'],
      });

      // Score each job against resume
      const scored = jobs.map((job) => ({
        ...job,
        matchScore: (() => {
          const resumeTerms = new Set([...keywords, ...skills].map((k) => k.toLowerCase()));
          const skillMatches = job.skills.filter((s) => resumeTerms.has(s.toLowerCase())).length;
          const keywordMatches = keywords.filter((k) =>
            job.description.toLowerCase().includes(k.toLowerCase()) ||
            job.title.toLowerCase().includes(k.toLowerCase())
          ).length;
          const raw =
            (skillMatches / Math.max(job.skills.length, 1)) * 60 +
            (keywordMatches / Math.max(keywords.length, 1)) * 40;
          return Math.min(98, Math.max(40, Math.round(40 + raw * 0.58)));
        })(),
      }));

      // Sort by match score descending
      scored.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

      logger.info('Resume-matched jobs fetched', {
        userId, resumeId, total: scored.length,
      });

      return res.json({
        jobs: scored,
        total: scored.length,
        page: 1,
        hasMore: false,
        searchedAt: new Date().toISOString(),
        sources,
      });
    } catch (err: any) {
      logger.error('Resume match search failed', { error: err.message, resumeId, userId });
      return res.status(500).json({ error: err.message });
    }
  }
);

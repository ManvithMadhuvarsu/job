// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';
import { getFirebaseAdmin } from '../utils/firebaseAdmin';
import { logger } from '../utils/logger';

export interface AuthRequest extends Request {
  uid?: string;
}

/**
 * Middleware: verifies Firebase ID token from Authorization header.
 * Attaches uid to req for downstream handlers.
 */
export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }

  const token = header.slice(7);

  try {
    getFirebaseAdmin(); // ensure initialized
    const decoded = await admin.auth().verifyIdToken(token);
    req.uid = decoded.uid;
    next();
  } catch (err: any) {
    logger.warn('Auth failed', { error: err.message });
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Middleware: lightweight API key check for internal/cron requests.
 */
export function requireApiKey(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const key = req.headers['x-api-key'];
  if (key !== process.env.API_SECRET) {
    res.status(401).json({ error: 'Invalid API key' });
    return;
  }
  next();
}

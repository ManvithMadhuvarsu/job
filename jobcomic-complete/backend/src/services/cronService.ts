// src/services/cronService.ts
import cron from 'node-cron';
import { getFirestore } from '../utils/firebaseAdmin';
import { jobAggregator } from './jobAggregator';
import { logger } from '../utils/logger';
import * as admin from 'firebase-admin';

/**
 * Hourly cron: for every active user with a resume + push token,
 * fetch new jobs matching their keywords and send a push notification.
 */
async function hourlyJobAlert(): Promise<void> {
  logger.info('Running hourly job alert cron');
  const db = getFirestore();

  try {
    // Get all users who have push notifications enabled
    const usersSnap = await db
      .collection('users')
      .where('pushNotifications', '==', true)
      .where('jobAlertEnabled', '==', true)
      .get();

    logger.info(`Processing ${usersSnap.size} users for job alerts`);

    for (const userDoc of usersSnap.docs) {
      try {
        await processUserAlert(db, userDoc);
      } catch (err: any) {
        logger.error('Failed to process alert for user', {
          userId: userDoc.id,
          error: err.message,
        });
      }
    }
  } catch (err: any) {
    logger.error('Hourly cron failed', { error: err.message });
  }
}

async function processUserAlert(
  db: admin.firestore.Firestore,
  userDoc: admin.firestore.QueryDocumentSnapshot
): Promise<void> {
  const user = userDoc.data();
  const userId = userDoc.id;

  const keywords: string[] = user.resumeKeywords ?? [];
  const pushToken: string | undefined = user.expoPushToken;

  if (keywords.length === 0 || !pushToken) return;

  // Get last alert timestamp
  const lastAlertAt: string | null = user.lastAlertAt ?? null;
  const lastAlertTime = lastAlertAt ? new Date(lastAlertAt).getTime() : 0;

  // Search for new jobs
  const { jobs } = await jobAggregator.search({
    keywords: keywords.slice(0, 6),
    datePosted: '24h',
    workType: user.preferredWorkTypes ?? ['remote', 'hybrid', 'onsite'],
  });

  // Filter: only jobs newer than last alert
  const newJobs = jobs.filter(
    (j) => new Date(j.postedAt).getTime() > lastAlertTime
  );

  if (newJobs.length === 0) {
    logger.debug('No new jobs for user', { userId });
    return;
  }

  // Score jobs
  const skills: string[] = user.resumeSkills ?? [];
  const resumeTerms = new Set([...keywords, ...skills].map((k) => k.toLowerCase()));

  const scored = newJobs
    .map((job) => {
      const skillMatches = job.skills.filter((s) => resumeTerms.has(s.toLowerCase())).length;
      const keywordMatches = keywords.filter((k) =>
        job.title.toLowerCase().includes(k.toLowerCase())
      ).length;
      const raw = (skillMatches / Math.max(job.skills.length, 1)) * 60
                + (keywordMatches / Math.max(keywords.length, 1)) * 40;
      return { ...job, matchScore: Math.min(98, Math.max(40, Math.round(40 + raw * 0.58))) };
    })
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

  const topJob = scored[0];

  // Send Expo push notification
  if (pushToken.startsWith('ExponentPushToken')) {
    await sendExpoPushNotification({
      to: pushToken,
      title: `🎯 ${newJobs.length} New Job Match${newJobs.length > 1 ? 'es' : ''}!`,
      body: topJob
        ? `Top: ${topJob.title} at ${topJob.company} (${topJob.matchScore}% match)`
        : `${newJobs.length} new jobs match your resume`,
      data: { type: 'new_jobs', count: newJobs.length, topJobId: topJob?.id },
    });
  }

  // Update last alert time + cache latest jobs in Firestore
  await userDoc.ref.update({
    lastAlertAt: new Date().toISOString(),
    cachedJobs: scored.slice(0, 20).map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company,
      matchScore: j.matchScore,
      postedAt: j.postedAt,
      applyUrl: j.applyUrl,
      source: j.source,
      workType: j.workType,
    })),
  });

  logger.info('Alert sent', { userId, newJobs: newJobs.length, topJob: topJob?.title });
}

async function sendExpoPushNotification(payload: {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      ...payload,
      sound: 'default',
      priority: 'high',
      channelId: 'job-alerts',
    }),
  });
}

/**
 * Daily 9 AM summary notification
 */
async function dailySummary(): Promise<void> {
  logger.info('Running daily summary cron');
  const db = getFirestore();

  try {
    const usersSnap = await db
      .collection('users')
      .where('pushNotifications', '==', true)
      .get();

    for (const userDoc of usersSnap.docs) {
      const user = userDoc.data();
      const pushToken: string | undefined = user.expoPushToken;
      const cachedJobs: any[] = user.cachedJobs ?? [];
      if (!pushToken || cachedJobs.length === 0) continue;

      const topScore = cachedJobs[0]?.matchScore ?? 0;

      await sendExpoPushNotification({
        to: pushToken,
        title: '📋 Your Daily Job Summary',
        body: `${cachedJobs.length} new jobs found today. Top match: ${topScore}%!`,
        data: { type: 'daily_summary' },
      });
    }
  } catch (err: any) {
    logger.error('Daily summary cron failed', { error: err.message });
  }
}

export function startCronJobs(): void {
  // Every hour
  cron.schedule('0 * * * *', hourlyJobAlert);

  // Daily at 9 AM
  cron.schedule('0 9 * * *', dailySummary);

  logger.info('Cron jobs started: hourly job alerts + daily 9AM summary');
}

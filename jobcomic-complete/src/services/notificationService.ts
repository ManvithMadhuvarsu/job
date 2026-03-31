// src/services/notificationService.ts
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { jobSearchService } from './jobSearchService';

export const BACKGROUND_FETCH_TASK = 'JOBCOMIC_BACKGROUND_FETCH';
export const HOURLY_JOB_ALERT_TASK = 'JOBCOMIC_HOURLY_ALERT';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// ─── Background Task Definition ──────────────────────────────────────────────

TaskManager.defineTask(BACKGROUND_FETCH_TASK, async () => {
  try {
    const userId = await AsyncStorage.getItem('current_user_id');
    const resumeId = await AsyncStorage.getItem('last_resume_id');

    if (!userId || !resumeId) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    const jobs = await jobSearchService.getJobsByResumeKeywords(
      resumeId,
      userId,
      '24h'
    );

    if (jobs.length === 0) {
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }

    // Check how many are new since last check
    const lastCheck = await AsyncStorage.getItem('last_job_check');
    const lastCheckTime = lastCheck ? parseInt(lastCheck) : 0;
    const newJobs = jobs.filter(
      (j) => new Date(j.postedAt).getTime() > lastCheckTime
    );

    if (newJobs.length > 0) {
      await notificationService.sendNewJobsNotification(newJobs.length, jobs[0]?.title);
    }

    await AsyncStorage.setItem('last_job_check', Date.now().toString());
    await AsyncStorage.setItem('latest_jobs', JSON.stringify(jobs.slice(0, 20)));

    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

// ─── Notification Service ────────────────────────────────────────────────────

export const notificationService = {
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('job-alerts', {
        name: 'Job Alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF3D9A',
      });
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  },

  async getPushToken(): Promise<string | null> {
    try {
      const granted = await notificationService.requestPermissions();
      if (!granted) return null;

      const token = await Notifications.getExpoPushTokenAsync({
        projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID,
      });
      return token.data;
    } catch {
      return null;
    }
  },

  async registerBackgroundFetch(): Promise<void> {
    try {
      const status = await BackgroundFetch.getStatusAsync();
      if (
        status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
        status === BackgroundFetch.BackgroundFetchStatus.Denied
      ) {
        console.warn('Background fetch not available');
        return;
      }

      const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
      if (!isRegistered) {
        await BackgroundFetch.registerTaskAsync(BACKGROUND_FETCH_TASK, {
          minimumInterval: 60 * 60, // 1 hour
          stopOnTerminate: false,
          startOnBoot: true,
        });
      }
    } catch (err) {
      console.warn('Background fetch registration failed:', err);
    }
  },

  async unregisterBackgroundFetch(): Promise<void> {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_FETCH_TASK);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_FETCH_TASK);
    }
  },

  async sendNewJobsNotification(count: number, topJobTitle?: string): Promise<void> {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `🎯 ${count} New Job Match${count > 1 ? 'es' : ''}!`,
        body: topJobTitle
          ? `Top match: ${topJobTitle} — Tap to view all matches`
          : `${count} new jobs match your resume. Tap to explore!`,
        data: { type: 'new_jobs', count },
        sound: true,
        badge: count,
      },
      trigger: null, // Send immediately
    });
  },

  async sendDailySummaryNotification(
    totalJobs: number,
    topMatchScore: number
  ): Promise<void> {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '📋 Your Daily Job Summary',
        body: `${totalJobs} new jobs found today. Your top match is ${topMatchScore}%!`,
        data: { type: 'daily_summary' },
        sound: true,
      },
      trigger: {
        hour: 9,
        minute: 0,
        repeats: true,
      },
    });
  },

  async sendATSReadyNotification(resumeName: string, score: number): Promise<void> {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '✅ Resume Analysis Complete!',
        body: `Your ATS score for ${resumeName} is ${score}/100. Tap to see improvements.`,
        data: { type: 'ats_ready', score },
        sound: true,
      },
      trigger: null,
    });
  },

  addNotificationListener(
    handler: (notification: Notifications.Notification) => void
  ) {
    return Notifications.addNotificationReceivedListener(handler);
  },

  addResponseListener(
    handler: (response: Notifications.NotificationResponse) => void
  ) {
    return Notifications.addNotificationResponseReceivedListener(handler);
  },

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  },
};

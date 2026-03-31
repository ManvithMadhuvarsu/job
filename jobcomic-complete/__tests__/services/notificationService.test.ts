// __tests__/services/notificationService.test.ts
import * as Notifications from 'expo-notifications';
import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { notificationService } from '../../src/services/notificationService';

const mockSchedule = Notifications.scheduleNotificationAsync as jest.Mock;
const mockRequest = Notifications.requestPermissionsAsync as jest.Mock;
const mockGetToken = Notifications.getExpoPushTokenAsync as jest.Mock;
const mockRegisterTask = BackgroundFetch.registerTaskAsync as jest.Mock;
const mockIsRegistered = TaskManager.isTaskRegisteredAsync as jest.Mock;

describe('notificationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AsyncStorage.clear();
  });

  describe('requestPermissions', () => {
    it('returns true when permission granted', async () => {
      mockRequest.mockResolvedValueOnce({ status: 'granted' });
      const result = await notificationService.requestPermissions();
      expect(result).toBe(true);
    });

    it('returns false when permission denied', async () => {
      mockRequest.mockResolvedValueOnce({ status: 'denied' });
      const result = await notificationService.requestPermissions();
      expect(result).toBe(false);
    });
  });

  describe('getPushToken', () => {
    it('returns push token when permission granted', async () => {
      mockRequest.mockResolvedValueOnce({ status: 'granted' });
      mockGetToken.mockResolvedValueOnce({ data: 'ExponentPushToken[abc123]' });
      const token = await notificationService.getPushToken();
      expect(token).toBe('ExponentPushToken[abc123]');
    });

    it('returns null when permission denied', async () => {
      mockRequest.mockResolvedValueOnce({ status: 'denied' });
      const token = await notificationService.getPushToken();
      expect(token).toBeNull();
    });

    it('returns null on error', async () => {
      mockRequest.mockRejectedValueOnce(new Error('Permission error'));
      const token = await notificationService.getPushToken();
      expect(token).toBeNull();
    });
  });

  describe('sendNewJobsNotification', () => {
    it('schedules notification with correct content for single job', async () => {
      mockSchedule.mockResolvedValueOnce('notif-id');
      await notificationService.sendNewJobsNotification(1, 'Senior React Developer');

      expect(mockSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: '🎯 1 New Job Match!',
            body: expect.stringContaining('Senior React Developer'),
          }),
        })
      );
    });

    it('uses plural for multiple jobs', async () => {
      mockSchedule.mockResolvedValueOnce('notif-id');
      await notificationService.sendNewJobsNotification(5);

      expect(mockSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: '🎯 5 New Job Matches!',
          }),
        })
      );
    });
  });

  describe('sendATSReadyNotification', () => {
    it('schedules notification with score', async () => {
      mockSchedule.mockResolvedValueOnce('notif-id');
      await notificationService.sendATSReadyNotification('resume.pdf', 78);

      expect(mockSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          content: expect.objectContaining({
            title: '✅ Resume Analysis Complete!',
            body: expect.stringContaining('78/100'),
          }),
        })
      );
    });
  });

  describe('registerBackgroundFetch', () => {
    it('registers task when not already registered', async () => {
      mockIsRegistered.mockResolvedValueOnce(false);
      (BackgroundFetch.getStatusAsync as jest.Mock).mockResolvedValueOnce(1); // available
      await notificationService.registerBackgroundFetch();
      expect(mockRegisterTask).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ minimumInterval: 60 * 60 })
      );
    });

    it('skips registration when task already registered', async () => {
      mockIsRegistered.mockResolvedValueOnce(true);
      (BackgroundFetch.getStatusAsync as jest.Mock).mockResolvedValueOnce(1);
      await notificationService.registerBackgroundFetch();
      expect(mockRegisterTask).not.toHaveBeenCalled();
    });
  });
});

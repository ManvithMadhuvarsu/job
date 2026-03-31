// src/hooks/usePushToken.ts
import { useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { notificationService } from '../services/notificationService';
import { useAuthStore } from '../store/authStore';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * On mount, registers the device for push notifications and saves
 * the Expo push token to Firestore so the backend cron can send alerts.
 */
export function usePushToken() {
  const { user, preferences } = useAuthStore();

  useEffect(() => {
    if (!user || !preferences.pushNotifications) return;

    async function register() {
      try {
        const token = await notificationService.getPushToken();
        if (!token) return;

        // Save token to Firestore so backend cron can send pushes
        await updateDoc(doc(db, 'users', user!.id), {
          expoPushToken: token,
          pushNotifications: true,
          jobAlertEnabled: preferences.jobAlertEnabled,
          preferredWorkTypes: preferences.preferredWorkTypes,
        });

        // Also save locally for background fetch task
        await AsyncStorage.setItem('current_user_id', user!.id);

        // Register background fetch
        await notificationService.registerBackgroundFetch();
      } catch (err) {
        console.warn('Push token registration failed:', err);
      }
    }

    register();
  }, [user?.id, preferences.pushNotifications]);
}

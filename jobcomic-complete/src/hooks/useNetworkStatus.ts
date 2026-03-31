// src/hooks/useNetworkStatus.ts
import { useEffect, useState, useCallback } from 'react';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  connectionType: string | null;
}

const OFFLINE_QUEUE_KEY = 'offline_mutation_queue';

interface QueuedMutation {
  id: string;
  type: 'save_job' | 'unsave_job';
  payload: Record<string, unknown>;
  queuedAt: string;
}

export function useNetworkStatus(): NetworkStatus & { isOffline: boolean } {
  const [status, setStatus] = useState<NetworkStatus>({
    isConnected: true,
    isInternetReachable: true,
    connectionType: null,
  });

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      setStatus({
        isConnected: state.isConnected ?? true,
        isInternetReachable: state.isInternetReachable,
        connectionType: state.type,
      });
    });
    return unsubscribe;
  }, []);

  return {
    ...status,
    isOffline: !status.isConnected || status.isInternetReachable === false,
  };
}

/**
 * Offline mutation queue — stores actions that failed due to no network,
 * replays them when connectivity is restored.
 */
export const offlineQueue = {
  async enqueue(mutation: Omit<QueuedMutation, 'id' | 'queuedAt'>): Promise<void> {
    const existing = await offlineQueue.getAll();
    const newMutation: QueuedMutation = {
      ...mutation,
      id: Math.random().toString(36).slice(2),
      queuedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(
      OFFLINE_QUEUE_KEY,
      JSON.stringify([...existing, newMutation])
    );
  },

  async getAll(): Promise<QueuedMutation[]> {
    try {
      const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
  },

  async replayAll(
    handler: (mutation: QueuedMutation) => Promise<void>
  ): Promise<void> {
    const queue = await offlineQueue.getAll();
    if (queue.length === 0) return;

    for (const mutation of queue) {
      try {
        await handler(mutation);
      } catch {
        // Keep failed mutations in queue
        return;
      }
    }

    await offlineQueue.clear();
  },
};

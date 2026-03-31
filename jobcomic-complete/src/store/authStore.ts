// src/store/authStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserPreferences } from '../types';

interface AuthState {
  user: User | null;
  preferences: UserPreferences;
  isLoading: boolean;
  isInitialized: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setInitialized: () => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  logout: () => void;
}

const defaultPreferences: UserPreferences = {
  jobAlertEnabled: true,
  alertFrequency: 'hourly',
  searchKeywords: [],
  preferredLocations: [],
  preferredWorkTypes: ['remote', 'hybrid'],
  minMatchScore: 60,
  emailNotifications: true,
  pushNotifications: true,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      preferences: defaultPreferences,
      isLoading: false,
      isInitialized: false,

      setUser: (user) => set({ user }),
      setLoading: (isLoading) => set({ isLoading }),
      setInitialized: () => set({ isInitialized: true }),
      updatePreferences: (prefs) =>
        set((state) => ({
          preferences: { ...state.preferences, ...prefs },
        })),
      logout: () =>
        set({
          user: null,
          preferences: defaultPreferences,
        }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

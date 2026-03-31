// src/store/jobStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Job, JobSearchParams, JobSearchResult } from '../types';

interface JobState {
  searchResults: Job[];
  savedJobs: Job[];
  recentSearches: string[];
  activeFilters: Partial<JobSearchParams>;
  isSearching: boolean;
  searchError: string | null;
  totalResults: number;
  hasMore: boolean;
  lastSearchedAt: string | null;

  setSearchResults: (results: JobSearchResult) => void;
  setSavedJobs: (jobs: Job[]) => void;
  toggleSaveJob: (job: Job) => void;
  addRecentSearch: (keyword: string) => void;
  setFilters: (filters: Partial<JobSearchParams>) => void;
  setSearching: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearResults: () => void;
}

export const useJobStore = create<JobState>()(
  persist(
    (set, get) => ({
      searchResults: [],
      savedJobs: [],
      recentSearches: [],
      activeFilters: {},
      isSearching: false,
      searchError: null,
      totalResults: 0,
      hasMore: false,
      lastSearchedAt: null,

      setSearchResults: (result) =>
        set({
          searchResults: result.jobs,
          totalResults: result.total,
          hasMore: result.hasMore,
          lastSearchedAt: result.searchedAt,
          searchError: null,
        }),

      setSavedJobs: (jobs) => set({ savedJobs: jobs }),

      toggleSaveJob: (job) =>
        set((state) => {
          const exists = state.savedJobs.find((j) => j.id === job.id);
          return {
            savedJobs: exists
              ? state.savedJobs.filter((j) => j.id !== job.id)
              : [{ ...job, isSaved: true }, ...state.savedJobs],
          };
        }),

      addRecentSearch: (keyword) =>
        set((state) => ({
          recentSearches: [
            keyword,
            ...state.recentSearches.filter((s) => s !== keyword),
          ].slice(0, 10),
        })),

      setFilters: (filters) => set({ activeFilters: filters }),
      setSearching: (isSearching) => set({ isSearching }),
      setError: (searchError) => set({ searchError }),
      clearResults: () =>
        set({ searchResults: [], totalResults: 0, hasMore: false }),
    }),
    {
      name: 'job-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        savedJobs: state.savedJobs,
        recentSearches: state.recentSearches,
      }),
    }
  )
);

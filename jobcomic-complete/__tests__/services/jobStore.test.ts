// __tests__/services/jobStore.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useJobStore } from '../../src/store/jobStore';
import { Job } from '../../src/types';

const makeJob = (overrides: Partial<Job> = {}): Job => ({
  id: 'job-1',
  title: 'Senior React Developer',
  company: 'Acme Corp',
  location: 'Remote',
  workType: 'remote',
  employmentType: 'fulltime',
  description: 'Build great products',
  requirements: ['5+ years React'],
  skills: ['React', 'TypeScript'],
  applyUrl: 'https://acme.com/jobs/1',
  source: 'google_jobs',
  postedAt: new Date().toISOString(),
  matchScore: 85,
  sector: 'private',
  ...overrides,
});

beforeEach(() => {
  useJobStore.setState({
    searchResults: [],
    savedJobs: [],
    recentSearches: [],
    activeFilters: {},
    isSearching: false,
    searchError: null,
    totalResults: 0,
    hasMore: false,
    lastSearchedAt: null,
  });
});

describe('jobStore', () => {
  describe('setSearchResults', () => {
    it('stores search results and metadata', () => {
      const { result } = renderHook(() => useJobStore());
      const jobs = [makeJob(), makeJob({ id: 'job-2' })];
      act(() => {
        result.current.setSearchResults({
          jobs,
          total: 2,
          page: 1,
          hasMore: false,
          searchedAt: '2024-01-01T00:00:00.000Z',
        });
      });
      expect(result.current.searchResults).toHaveLength(2);
      expect(result.current.totalResults).toBe(2);
      expect(result.current.searchError).toBeNull();
    });

    it('clears previous error when new results arrive', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => { result.current.setError('previous error'); });
      act(() => {
        result.current.setSearchResults({
          jobs: [makeJob()],
          total: 1,
          page: 1,
          hasMore: false,
          searchedAt: new Date().toISOString(),
        });
      });
      expect(result.current.searchError).toBeNull();
    });
  });

  describe('toggleSaveJob', () => {
    it('saves a new job', () => {
      const { result } = renderHook(() => useJobStore());
      const job = makeJob();
      act(() => { result.current.toggleSaveJob(job); });
      expect(result.current.savedJobs).toHaveLength(1);
      expect(result.current.savedJobs[0].id).toBe('job-1');
      expect(result.current.savedJobs[0].isSaved).toBe(true);
    });

    it('unsaves an already-saved job (toggle)', () => {
      const { result } = renderHook(() => useJobStore());
      const job = makeJob();
      act(() => { result.current.toggleSaveJob(job); });
      act(() => { result.current.toggleSaveJob(job); });
      expect(result.current.savedJobs).toHaveLength(0);
    });

    it('does not duplicate saved jobs', () => {
      const { result } = renderHook(() => useJobStore());
      const job = makeJob();
      act(() => { result.current.toggleSaveJob(job); });
      act(() => { result.current.toggleSaveJob(job); }); // removes
      act(() => { result.current.toggleSaveJob(job); }); // re-adds
      expect(result.current.savedJobs).toHaveLength(1);
    });

    it('can save multiple different jobs', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => { result.current.toggleSaveJob(makeJob({ id: 'job-1' })); });
      act(() => { result.current.toggleSaveJob(makeJob({ id: 'job-2' })); });
      act(() => { result.current.toggleSaveJob(makeJob({ id: 'job-3' })); });
      expect(result.current.savedJobs).toHaveLength(3);
    });
  });

  describe('addRecentSearch', () => {
    it('adds searches to front of list', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => { result.current.addRecentSearch('React developer'); });
      act(() => { result.current.addRecentSearch('TypeScript engineer'); });
      expect(result.current.recentSearches[0]).toBe('TypeScript engineer');
      expect(result.current.recentSearches[1]).toBe('React developer');
    });

    it('deduplicates recent searches', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => { result.current.addRecentSearch('React'); });
      act(() => { result.current.addRecentSearch('Vue'); });
      act(() => { result.current.addRecentSearch('React'); }); // duplicate
      expect(result.current.recentSearches).toHaveLength(2);
      expect(result.current.recentSearches[0]).toBe('React'); // moved to front
    });

    it('caps recent searches at 10', () => {
      const { result } = renderHook(() => useJobStore());
      for (let i = 0; i < 15; i++) {
        act(() => { result.current.addRecentSearch(`search ${i}`); });
      }
      expect(result.current.recentSearches).toHaveLength(10);
    });
  });

  describe('clearResults', () => {
    it('clears results and resets counters', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => {
        result.current.setSearchResults({
          jobs: [makeJob()], total: 1, page: 1, hasMore: true,
          searchedAt: new Date().toISOString(),
        });
      });
      act(() => { result.current.clearResults(); });
      expect(result.current.searchResults).toHaveLength(0);
      expect(result.current.totalResults).toBe(0);
      expect(result.current.hasMore).toBe(false);
    });
  });

  describe('setFilters', () => {
    it('stores active filters', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => {
        result.current.setFilters({ keywords: ['React'], datePosted: '24h', workType: ['remote'] });
      });
      expect(result.current.activeFilters).toMatchObject({
        keywords: ['React'],
        datePosted: '24h',
        workType: ['remote'],
      });
    });
  });

  describe('error handling', () => {
    it('sets and clears errors', () => {
      const { result } = renderHook(() => useJobStore());
      act(() => { result.current.setError('Network error'); });
      expect(result.current.searchError).toBe('Network error');
      act(() => { result.current.setError(null); });
      expect(result.current.searchError).toBeNull();
    });
  });
});

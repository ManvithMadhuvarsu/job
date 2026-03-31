// __tests__/screens/SearchScreen.test.tsx
import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { SearchScreen } from '../../src/screens/search/SearchScreen';
import { jobSearchService } from '../../src/services/jobSearchService';
import { useJobStore } from '../../src/store/jobStore';
import { useAuthStore } from '../../src/store/authStore';

jest.mock('../../src/services/jobSearchService');
const mockJobService = jobSearchService as jest.Mocked<typeof jobSearchService>;

jest.mock('../../src/store/jobStore');
const mockUseJobStore = useJobStore as jest.Mock;

jest.mock('../../src/store/authStore');
const mockUseAuthStore = useAuthStore as jest.Mock;

const mockSetSearchResults = jest.fn();
const mockSetSearching = jest.fn();
const mockSetError = jest.fn();
const mockAddRecentSearch = jest.fn();
const mockToggleSaveJob = jest.fn();

const defaultJobStoreState = {
  searchResults: [],
  savedJobs: [],
  recentSearches: ['React developer', 'TypeScript'],
  isSearching: false,
  searchError: null,
  setSearchResults: mockSetSearchResults,
  setSearching: mockSetSearching,
  setError: mockSetError,
  addRecentSearch: mockAddRecentSearch,
  toggleSaveJob: mockToggleSaveJob,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUseJobStore.mockReturnValue(defaultJobStoreState);
  mockUseAuthStore.mockReturnValue({ user: { id: 'uid-1' } });
  mockJobService.getSourceLabel.mockImplementation((s) => s);
});

const mockSearchResult = {
  jobs: [
    {
      id: 'job-1',
      title: 'React Engineer',
      company: 'TechCo',
      location: 'Remote',
      workType: 'remote' as const,
      employmentType: 'fulltime' as const,
      description: 'Build things',
      requirements: [],
      skills: ['React'],
      applyUrl: 'https://techco.com',
      source: 'google_jobs' as const,
      postedAt: new Date().toISOString(),
      matchScore: 88,
    },
  ],
  total: 1,
  page: 1,
  hasMore: false,
  searchedAt: new Date().toISOString(),
};

describe('SearchScreen', () => {
  it('renders search input and location input', () => {
    const { getByLabelText } = render(<SearchScreen />);
    expect(getByLabelText('Search jobs')).toBeTruthy();
    expect(getByLabelText('Location filter')).toBeTruthy();
  });

  it('renders recent searches', () => {
    const { getByLabelText } = render(<SearchScreen />);
    expect(getByLabelText('Search for React developer')).toBeTruthy();
    expect(getByLabelText('Search for TypeScript')).toBeTruthy();
  });

  it('calls jobSearchService.search when search button pressed', async () => {
    mockJobService.search.mockResolvedValueOnce(mockSearchResult);
    const { getByLabelText, getByText } = render(<SearchScreen />);

    fireEvent.changeText(getByLabelText('Search jobs'), 'React developer');
    fireEvent.press(getByText('Search All Portals'));

    await waitFor(() => {
      expect(mockJobService.search).toHaveBeenCalledWith(
        expect.objectContaining({ keywords: ['React', 'developer'] })
      );
    });
  });

  it('adds to recent searches on search', async () => {
    mockJobService.search.mockResolvedValueOnce(mockSearchResult);
    const { getByLabelText, getByText } = render(<SearchScreen />);

    fireEvent.changeText(getByLabelText('Search jobs'), 'Python engineer');
    fireEvent.press(getByText('Search All Portals'));

    await waitFor(() => {
      expect(mockAddRecentSearch).toHaveBeenCalledWith('Python engineer');
    });
  });

  it('shows loading state during search', async () => {
    mockUseJobStore.mockReturnValue({ ...defaultJobStoreState, isSearching: true });
    const { getByText } = render(<SearchScreen />);
    expect(getByText(/Searching LinkedIn/)).toBeTruthy();
  });

  it('renders results when searchResults has data', () => {
    mockUseJobStore.mockReturnValue({
      ...defaultJobStoreState,
      searchResults: mockSearchResult.jobs,
    });
    const { getByLabelText } = render(<SearchScreen />);
    expect(getByLabelText('React Engineer at TechCo')).toBeTruthy();
  });

  it('does not search with empty query', async () => {
    const { getByText } = render(<SearchScreen />);
    fireEvent.press(getByText('Search All Portals'));
    await waitFor(() => {
      expect(mockJobService.search).not.toHaveBeenCalled();
    });
  });

  it('toggles filter panel', () => {
    const { getByLabelText, queryByText, getByText } = render(<SearchScreen />);
    expect(queryByText('📅 Date Posted')).toBeNull();
    fireEvent.press(getByLabelText('Toggle filters'));
    expect(getByText('📅 Date Posted')).toBeTruthy();
  });

  it('clears query with X button', () => {
    const { getByLabelText } = render(<SearchScreen />);
    const input = getByLabelText('Search jobs');
    fireEvent.changeText(input, 'some query');
    fireEvent.press(getByLabelText('Clear search'));
    expect(input.props.value).toBe('');
  });

  it('handles search API failure gracefully', async () => {
    mockJobService.search.mockRejectedValueOnce(new Error('Network failed'));
    const { getByLabelText, getByText } = render(<SearchScreen />);
    fireEvent.changeText(getByLabelText('Search jobs'), 'React');
    fireEvent.press(getByText('Search All Portals'));

    await waitFor(() => {
      expect(mockSetError).toHaveBeenCalledWith('Network failed');
    });
  });
});

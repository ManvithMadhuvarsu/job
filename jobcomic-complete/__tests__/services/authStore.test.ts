// __tests__/services/authStore.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import { useAuthStore } from '../../src/store/authStore';

// Reset store between tests
beforeEach(() => {
  useAuthStore.setState({
    user: null,
    isLoading: false,
    isInitialized: false,
    preferences: {
      jobAlertEnabled: true,
      alertFrequency: 'hourly',
      searchKeywords: [],
      preferredLocations: [],
      preferredWorkTypes: ['remote', 'hybrid'],
      minMatchScore: 60,
      emailNotifications: true,
      pushNotifications: true,
    },
  });
});

const mockUser = {
  id: 'uid-123',
  email: 'test@test.com',
  displayName: 'Test User',
  createdAt: '2024-01-01T00:00:00.000Z',
};

describe('authStore', () => {
  describe('setUser', () => {
    it('sets user correctly', () => {
      const { result } = renderHook(() => useAuthStore());
      act(() => { result.current.setUser(mockUser); });
      expect(result.current.user).toEqual(mockUser);
    });

    it('clears user when set to null', () => {
      const { result } = renderHook(() => useAuthStore());
      act(() => { result.current.setUser(mockUser); });
      act(() => { result.current.setUser(null); });
      expect(result.current.user).toBeNull();
    });
  });

  describe('setLoading', () => {
    it('toggles loading state', () => {
      const { result } = renderHook(() => useAuthStore());
      expect(result.current.isLoading).toBe(false);
      act(() => { result.current.setLoading(true); });
      expect(result.current.isLoading).toBe(true);
      act(() => { result.current.setLoading(false); });
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('setInitialized', () => {
    it('marks store as initialized', () => {
      const { result } = renderHook(() => useAuthStore());
      expect(result.current.isInitialized).toBe(false);
      act(() => { result.current.setInitialized(); });
      expect(result.current.isInitialized).toBe(true);
    });
  });

  describe('updatePreferences', () => {
    it('merges preference updates', () => {
      const { result } = renderHook(() => useAuthStore());
      act(() => { result.current.updatePreferences({ minMatchScore: 80 }); });
      expect(result.current.preferences.minMatchScore).toBe(80);
      // Other prefs unchanged
      expect(result.current.preferences.alertFrequency).toBe('hourly');
    });

    it('updates job alert toggle', () => {
      const { result } = renderHook(() => useAuthStore());
      act(() => { result.current.updatePreferences({ jobAlertEnabled: false }); });
      expect(result.current.preferences.jobAlertEnabled).toBe(false);
    });

    it('updates preferred work types', () => {
      const { result } = renderHook(() => useAuthStore());
      act(() => { result.current.updatePreferences({ preferredWorkTypes: ['remote'] }); });
      expect(result.current.preferences.preferredWorkTypes).toEqual(['remote']);
    });
  });

  describe('logout', () => {
    it('clears user and resets preferences', () => {
      const { result } = renderHook(() => useAuthStore());
      act(() => {
        result.current.setUser(mockUser);
        result.current.updatePreferences({ minMatchScore: 90 });
      });
      act(() => { result.current.logout(); });
      expect(result.current.user).toBeNull();
      expect(result.current.preferences.minMatchScore).toBe(60); // reset to default
    });
  });
});

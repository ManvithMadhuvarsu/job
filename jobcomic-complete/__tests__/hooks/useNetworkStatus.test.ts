// __tests__/hooks/useNetworkStatus.test.ts
import { renderHook, act } from '@testing-library/react-hooks';
import NetInfo from '@react-native-community/netinfo';
import { useNetworkStatus, offlineQueue } from '../../src/hooks/useNetworkStatus';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mockAddEventListener = NetInfo.addEventListener as jest.Mock;

describe('useNetworkStatus', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  it('initializes with connected state', () => {
    mockAddEventListener.mockReturnValueOnce(jest.fn());
    const { result } = renderHook(() => useNetworkStatus());
    expect(result.current.isConnected).toBe(true);
    expect(result.current.isOffline).toBe(false);
  });

  it('updates when network state changes', () => {
    let listener: ((state: any) => void) | null = null;
    mockAddEventListener.mockImplementationOnce((cb) => {
      listener = cb;
      return jest.fn();
    });

    const { result } = renderHook(() => useNetworkStatus());

    act(() => {
      listener?.({ isConnected: false, isInternetReachable: false, type: 'none' });
    });

    expect(result.current.isConnected).toBe(false);
    expect(result.current.isOffline).toBe(true);
  });

  it('cleans up listener on unmount', () => {
    const removeMock = jest.fn();
    mockAddEventListener.mockReturnValueOnce(removeMock);
    const { unmount } = renderHook(() => useNetworkStatus());
    unmount();
    expect(removeMock).toHaveBeenCalled();
  });
});

describe('offlineQueue', () => {
  beforeEach(async () => { await AsyncStorage.clear(); });

  it('enqueues and retrieves mutations', async () => {
    await offlineQueue.enqueue({ type: 'save_job', payload: { jobId: 'job-1' } });
    const queue = await offlineQueue.getAll();
    expect(queue).toHaveLength(1);
    expect(queue[0].type).toBe('save_job');
    expect(queue[0].payload).toEqual({ jobId: 'job-1' });
    expect(queue[0].id).toBeDefined();
    expect(queue[0].queuedAt).toBeDefined();
  });

  it('enqueues multiple mutations in order', async () => {
    await offlineQueue.enqueue({ type: 'save_job', payload: { jobId: 'job-1' } });
    await offlineQueue.enqueue({ type: 'unsave_job', payload: { jobId: 'job-2' } });
    const queue = await offlineQueue.getAll();
    expect(queue).toHaveLength(2);
    expect(queue[0].type).toBe('save_job');
    expect(queue[1].type).toBe('unsave_job');
  });

  it('clears the queue', async () => {
    await offlineQueue.enqueue({ type: 'save_job', payload: {} });
    await offlineQueue.clear();
    const queue = await offlineQueue.getAll();
    expect(queue).toHaveLength(0);
  });

  it('replays all mutations in order', async () => {
    await offlineQueue.enqueue({ type: 'save_job', payload: { jobId: 'job-1' } });
    await offlineQueue.enqueue({ type: 'unsave_job', payload: { jobId: 'job-2' } });

    const handled: string[] = [];
    await offlineQueue.replayAll(async (mutation) => {
      handled.push(mutation.type);
    });

    expect(handled).toEqual(['save_job', 'unsave_job']);

    // Queue should be cleared after replay
    const remaining = await offlineQueue.getAll();
    expect(remaining).toHaveLength(0);
  });

  it('stops replay on failure and keeps queue', async () => {
    await offlineQueue.enqueue({ type: 'save_job', payload: {} });
    await offlineQueue.enqueue({ type: 'unsave_job', payload: {} });

    await offlineQueue.replayAll(async () => {
      throw new Error('Still offline');
    });

    // Queue should NOT be cleared since replay failed
    const remaining = await offlineQueue.getAll();
    expect(remaining).toHaveLength(2);
  });
});

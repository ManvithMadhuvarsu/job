// __tests__/utils/performance.test.ts
import {
  jobCardItemLayout,
  jobKeyExtractor,
  JOB_CARD_HEIGHT,
  JOB_LIST_PERF_PROPS,
  debounce,
  throttle,
  CACHE_CONFIG,
} from '../../src/utils/performance';

jest.useFakeTimers();

describe('jobCardItemLayout', () => {
  it('returns correct layout for index 0', () => {
    const layout = jobCardItemLayout(null, 0);
    expect(layout.length).toBe(JOB_CARD_HEIGHT);
    expect(layout.offset).toBe(0);
    expect(layout.index).toBe(0);
  });

  it('returns correct offset for index 5', () => {
    const SEPARATOR = 12;
    const layout = jobCardItemLayout(null, 5);
    expect(layout.offset).toBe((JOB_CARD_HEIGHT + SEPARATOR) * 5);
  });

  it('all offsets are ascending', () => {
    const layouts = [0, 1, 2, 3, 4].map((i) => jobCardItemLayout(null, i));
    for (let i = 1; i < layouts.length; i++) {
      expect(layouts[i].offset).toBeGreaterThan(layouts[i - 1].offset);
    }
  });

  it('all items have same length', () => {
    [0, 3, 10, 50].forEach((i) => {
      expect(jobCardItemLayout(null, i).length).toBe(JOB_CARD_HEIGHT);
    });
  });
});

describe('jobKeyExtractor', () => {
  it('returns job id', () => {
    expect(jobKeyExtractor({ id: 'abc-123' })).toBe('abc-123');
  });

  it('returns unique keys for unique ids', () => {
    const keys = ['a', 'b', 'c', 'd'].map((id) => jobKeyExtractor({ id }));
    const unique = new Set(keys);
    expect(unique.size).toBe(4);
  });
});

describe('JOB_LIST_PERF_PROPS', () => {
  it('has reasonable windowSize', () => {
    expect(JOB_LIST_PERF_PROPS.windowSize).toBeGreaterThanOrEqual(3);
    expect(JOB_LIST_PERF_PROPS.windowSize).toBeLessThanOrEqual(10);
  });

  it('has removeClippedSubviews enabled', () => {
    expect(JOB_LIST_PERF_PROPS.removeClippedSubviews).toBe(true);
  });

  it('has initialNumToRender set', () => {
    expect(JOB_LIST_PERF_PROPS.initialNumToRender).toBeGreaterThan(0);
  });

  it('has maxToRenderPerBatch set', () => {
    expect(JOB_LIST_PERF_PROPS.maxToRenderPerBatch).toBeGreaterThan(0);
  });
});

describe('debounce', () => {
  it('only calls function once after multiple rapid calls', () => {
    const fn = jest.fn();
    const debounced = debounce(fn, 300);

    debounced('a');
    debounced('b');
    debounced('c');

    expect(fn).not.toHaveBeenCalled();
    jest.advanceTimersByTime(300);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('c');
  });

  it('calls function with latest args', () => {
    const fn = jest.fn();
    const debounced = debounce(fn, 200);

    debounced('first');
    jest.advanceTimersByTime(100);
    debounced('second');
    jest.advanceTimersByTime(200);

    expect(fn).toHaveBeenCalledWith('second');
  });

  it('can fire multiple times if calls are spaced out', () => {
    const fn = jest.fn();
    const debounced = debounce(fn, 100);

    debounced('call1');
    jest.advanceTimersByTime(150);
    debounced('call2');
    jest.advanceTimersByTime(150);

    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('does not fire before delay elapses', () => {
    const fn = jest.fn();
    const debounced = debounce(fn, 500);
    debounced('x');
    jest.advanceTimersByTime(499);
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('throttle', () => {
  it('fires immediately on first call', () => {
    const fn = jest.fn();
    const throttled = throttle(fn, 300);
    throttled('a');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('ignores calls within the limit window', () => {
    const fn = jest.fn();
    const throttled = throttle(fn, 300);

    throttled('a');
    jest.advanceTimersByTime(100);
    throttled('b');
    jest.advanceTimersByTime(100);
    throttled('c');

    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('fires again after limit window has passed', () => {
    const fn = jest.fn();
    const throttled = throttle(fn, 300);

    throttled('first');
    jest.advanceTimersByTime(400);
    throttled('second');

    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('second');
  });
});

describe('CACHE_CONFIG', () => {
  it('job search TTL is less than stale threshold', () => {
    expect(CACHE_CONFIG.JOB_SEARCH_TTL_MS).toBeLessThan(CACHE_CONFIG.JOB_SEARCH_STALE_MS);
  });

  it('all TTL values are positive', () => {
    expect(CACHE_CONFIG.JOB_SEARCH_TTL_MS).toBeGreaterThan(0);
    expect(CACHE_CONFIG.JOB_SEARCH_STALE_MS).toBeGreaterThan(0);
    expect(CACHE_CONFIG.RESUME_DATA_TTL_MS).toBeGreaterThan(0);
  });
});

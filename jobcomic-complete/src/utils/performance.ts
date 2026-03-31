// src/utils/performance.ts
/**
 * Performance optimisation utilities.
 *
 * Key strategies used across the app:
 * 1. FlatList keyExtractor — stable keys prevent unnecessary re-renders
 * 2. getItemLayout — skip dynamic measurement when item height is known
 * 3. windowSize / maxToRenderPerBatch — limit off-screen rendering
 * 4. removeClippedSubviews — unmount off-screen views on Android
 * 5. Memoised selectors in Zustand stores — prevent re-renders on unrelated state change
 * 6. React.memo on JobCard, ATSRing — expensive to re-render
 * 7. useCallback for all event handlers passed as props
 * 8. InteractionManager for heavy work after animations
 */

import { InteractionManager } from 'react-native';

// ─── FlatList optimisation helpers ───────────────────────────────────────────

/** Standard item height for JobCard in the search results list */
export const JOB_CARD_HEIGHT = 168; // px — update if card design changes

/** Standard item height for ATSRing score items in resume list */
export const RESUME_LIST_ITEM_HEIGHT = 104;

/**
 * getItemLayout for fixed-height job lists.
 * Allows FlatList to skip measurement and scroll instantly to any index.
 */
export function jobCardItemLayout(
  _data: any,
  index: number
): { length: number; offset: number; index: number } {
  const SEPARATOR_HEIGHT = 12;
  return {
    length: JOB_CARD_HEIGHT,
    offset: (JOB_CARD_HEIGHT + SEPARATOR_HEIGHT) * index,
    index,
  };
}

/**
 * keyExtractor for job lists.
 * Uses job.id which is stable across re-renders.
 */
export function jobKeyExtractor(item: { id: string }): string {
  return item.id;
}

/**
 * Recommended FlatList props for job search results.
 * Balances smooth scrolling with memory usage.
 */
export const JOB_LIST_PERF_PROPS = {
  keyExtractor: jobKeyExtractor,
  getItemLayout: jobCardItemLayout,
  windowSize: 5,            // render 2 screens above + below visible area
  maxToRenderPerBatch: 8,   // render 8 items per batch
  updateCellsBatchingPeriod: 50,
  initialNumToRender: 6,
  removeClippedSubviews: true,  // Android: unmount off-screen views
} as const;

// ─── InteractionManager helpers ───────────────────────────────────────────────

/**
 * Defers a heavy operation (e.g. Firestore fetch, image decode) until after
 * the current animation/interaction finishes. Prevents janky transitions.
 *
 * Usage:
 *   await afterInteraction();
 *   const data = await fetchHeavyData();
 */
export function afterInteraction(): Promise<void> {
  return new Promise((resolve) => {
    InteractionManager.runAfterInteractions(resolve);
  });
}

// ─── Debounce ─────────────────────────────────────────────────────────────────

/**
 * Returns a debounced version of fn that only fires after `delay` ms of silence.
 * Use for search-as-you-type inputs to avoid hammering the API.
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { fn(...args); }, delay);
  };
}

// ─── Throttle ────────────────────────────────────────────────────────────────

/**
 * Returns a throttled version of fn that fires at most once every `limit` ms.
 * Use for scroll handlers and gesture callbacks.
 */
export function throttle<T extends (...args: any[]) => any>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let lastRun = 0;
  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastRun >= limit) {
      lastRun = now;
      fn(...args);
    }
  };
}

// ─── Cache TTL helpers ────────────────────────────────────────────────────────

export const CACHE_CONFIG = {
  JOB_SEARCH_TTL_MS: 30 * 60 * 1000,        // 30 min
  JOB_SEARCH_STALE_MS: 2 * 60 * 60 * 1000,  // 2 hr
  RESUME_DATA_TTL_MS: 60 * 60 * 1000,        // 1 hr (resumes change rarely)
  SAVED_JOBS_TTL_MS: 0,                       // always persist, no TTL
} as const;

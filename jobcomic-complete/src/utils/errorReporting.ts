// src/utils/errorReporting.ts
/**
 * Error reporting via Sentry.
 * Install: npx expo install @sentry/react-native
 * Then add to app.json plugins: ["@sentry/react-native/expo"]
 */

// Lightweight stub that works without Sentry installed.
// Replace with real Sentry import once @sentry/react-native is installed.

interface SentryLike {
  captureException: (err: Error, ctx?: object) => void;
  captureMessage: (msg: string, level?: string) => void;
  setUser: (user: { id: string; email?: string } | null) => void;
  addBreadcrumb: (crumb: { message: string; category?: string; data?: object }) => void;
}

const stub: SentryLike = {
  captureException: (err, ctx) => {
    if (__DEV__) console.error('[Sentry stub] captureException:', err.message, ctx);
  },
  captureMessage: (msg, level) => {
    if (__DEV__) console.warn('[Sentry stub] captureMessage:', msg, level);
  },
  setUser: (user) => {
    if (__DEV__) console.log('[Sentry stub] setUser:', user?.id);
  },
  addBreadcrumb: (crumb) => {
    if (__DEV__) console.log('[Sentry stub] breadcrumb:', crumb.message);
  },
};

// When you install @sentry/react-native, replace `stub` with:
// import * as Sentry from '@sentry/react-native';
// export const errorReporter = Sentry;
//
// And init in App.tsx:
// Sentry.init({
//   dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
//   environment: process.env.NODE_ENV,
//   tracesSampleRate: 0.2,
//   _experiments: { profilesSampleRate: 0.2 },
// });

export const errorReporter: SentryLike = stub;

/** Capture an unexpected error with optional context */
export function reportError(error: Error, context?: object): void {
  errorReporter.captureException(error, context);
}

/** Log a non-fatal warning message */
export function reportMessage(message: string): void {
  errorReporter.captureMessage(message, 'warning');
}

/** Set the current authenticated user for error context */
export function setErrorUser(userId: string, email?: string): void {
  errorReporter.setUser({ id: userId, email });
}

/** Clear user context on logout */
export function clearErrorUser(): void {
  errorReporter.setUser(null);
}

/** Add a breadcrumb for debugging */
export function addBreadcrumb(message: string, category = 'app', data?: object): void {
  errorReporter.addBreadcrumb({ message, category, data });
}

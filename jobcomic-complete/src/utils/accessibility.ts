// src/utils/accessibility.ts
/**
 * Accessibility utilities for WCAG 2.1 compliance across the app.
 *
 * Guidelines followed:
 * - Every interactive element has accessibilityLabel
 * - Every interactive element has accessibilityRole
 * - Screen readers can navigate the full app
 * - Touch targets are at least 44x44pt (Apple HIG / Google Material)
 * - Color contrast ratio ≥ 4.5:1 for normal text, ≥ 3:1 for large text
 * - Loading and state changes announced via accessibilityLiveRegion
 */

import { Platform, AccessibilityInfo } from 'react-native';

/** Announce a message to screen readers */
export function announceForAccessibility(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}

/** Returns true if screen reader (VoiceOver/TalkBack) is active */
export async function isScreenReaderActive(): Promise<boolean> {
  return AccessibilityInfo.isScreenReaderEnabled();
}

/**
 * Minimum touch target size per platform:
 * - iOS: 44pt (Apple HIG)
 * - Android: 48dp (Material Design)
 */
export const MIN_TOUCH_TARGET = Platform.select({ ios: 44, android: 48, default: 44 });

/**
 * Formats a salary range as a human-readable string for screen readers.
 * "120,000 to 160,000 dollars per year"
 */
export function formatSalaryForA11y(
  min: number,
  max: number,
  currency: string,
  period: string
): string {
  const fmt = (n: number) => n.toLocaleString('en-US');
  if (min === max) return `${fmt(min)} ${currency} per ${period}`;
  return `${fmt(min)} to ${fmt(max)} ${currency} per ${period}`;
}

/**
 * Formats a date as a screen-reader friendly relative string.
 * "Posted 2 hours ago" → "Posted 2 hours ago"
 */
export function formatDateForA11y(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) return 'Posted less than an hour ago';
  if (hours < 24) return `Posted ${hours} hour${hours > 1 ? 's' : ''} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Posted ${days} day${days > 1 ? 's' : ''} ago`;
  const weeks = Math.floor(days / 7);
  return `Posted ${weeks} week${weeks > 1 ? 's' : ''} ago`;
}

/**
 * Returns an accessible hint for an ATS score.
 * "ATS Score 74 out of 100 — Good. Your resume will likely pass automated filters."
 */
export function atsScoreHint(score: number): string {
  if (score >= 80) {
    return `ATS Score ${score} out of 100 — Excellent. Your resume is highly optimized for automated applicant tracking systems.`;
  }
  if (score >= 60) {
    return `ATS Score ${score} out of 100 — Good. Your resume will likely pass automated filters.`;
  }
  if (score >= 40) {
    return `ATS Score ${score} out of 100 — Fair. Consider improving keywords and formatting.`;
  }
  return `ATS Score ${score} out of 100 — Needs work. Significant improvements recommended before applying.`;
}

/**
 * Returns accessible text describing a job match score.
 */
export function matchScoreHint(score: number): string {
  if (score >= 85) return `${score}% match — Excellent fit for your resume`;
  if (score >= 70) return `${score}% match — Good fit for your resume`;
  if (score >= 55) return `${score}% match — Moderate fit for your resume`;
  return `${score}% match — Low fit for your resume`;
}

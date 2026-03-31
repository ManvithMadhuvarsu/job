// __tests__/utils/accessibility.test.ts
import {
  formatSalaryForA11y,
  formatDateForA11y,
  atsScoreHint,
  matchScoreHint,
  MIN_TOUCH_TARGET,
} from '../../src/utils/accessibility';

describe('accessibility utilities', () => {
  describe('MIN_TOUCH_TARGET', () => {
    it('is at least 44 points (iOS/Android HIG minimum)', () => {
      expect(MIN_TOUCH_TARGET).toBeGreaterThanOrEqual(44);
    });
  });

  describe('formatSalaryForA11y', () => {
    it('formats salary range correctly', () => {
      const text = formatSalaryForA11y(120000, 160000, 'USD', 'year');
      expect(text).toContain('120,000');
      expect(text).toContain('160,000');
      expect(text).toContain('USD');
      expect(text).toContain('year');
    });

    it('formats single salary', () => {
      const text = formatSalaryForA11y(80000, 80000, 'USD', 'year');
      expect(text).not.toContain('to');
      expect(text).toContain('80,000');
    });

    it('formats hourly salary', () => {
      const text = formatSalaryForA11y(50, 75, 'USD', 'hour');
      expect(text).toContain('hour');
      expect(text).toContain('50');
      expect(text).toContain('75');
    });
  });

  describe('formatDateForA11y', () => {
    it('returns "less than an hour ago" for very recent dates', () => {
      const recent = new Date(Date.now() - 30 * 60 * 1000).toISOString(); // 30 min ago
      expect(formatDateForA11y(recent)).toContain('less than an hour');
    });

    it('returns hours for same-day posts', () => {
      const hoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
      expect(formatDateForA11y(hoursAgo)).toContain('3 hours ago');
    });

    it('singular for 1 hour', () => {
      const oneHourAgo = new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString();
      const result = formatDateForA11y(oneHourAgo);
      expect(result).toContain('1 hour ago');
      expect(result).not.toContain('1 hours');
    });

    it('returns days for older posts', () => {
      const daysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      expect(formatDateForA11y(daysAgo)).toContain('3 days ago');
    });

    it('returns weeks for very old posts', () => {
      const weeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
      expect(formatDateForA11y(weeksAgo)).toContain('2 weeks ago');
    });

    it('all results start with "Posted"', () => {
      const dates = [
        new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
        new Date(Date.now() - 21 * 24 * 60 * 60 * 1000).toISOString(),
      ];
      dates.forEach((d) => {
        expect(formatDateForA11y(d)).toMatch(/^Posted/);
      });
    });
  });

  describe('atsScoreHint', () => {
    const cases: [number, string][] = [
      [92, 'Excellent'],
      [80, 'Excellent'],
      [75, 'Good'],
      [60, 'Good'],
      [55, 'Fair'],
      [40, 'Fair'],
      [39, 'Needs work'],
      [0, 'Needs work'],
    ];

    test.each(cases)('score %i contains "%s"', (score, expected) => {
      expect(atsScoreHint(score).toLowerCase()).toContain(expected.toLowerCase());
    });

    it('always includes score number and /100', () => {
      [0, 50, 74, 100].forEach((score) => {
        const hint = atsScoreHint(score);
        expect(hint).toContain(String(score));
        expect(hint).toContain('100');
      });
    });
  });

  describe('matchScoreHint', () => {
    it('describes excellent match', () => {
      expect(matchScoreHint(90)).toContain('Excellent');
    });

    it('describes good match', () => {
      expect(matchScoreHint(75)).toContain('Good');
    });

    it('describes moderate match', () => {
      expect(matchScoreHint(60)).toContain('Moderate');
    });

    it('describes low match', () => {
      expect(matchScoreHint(45)).toContain('Low');
    });

    it('always includes score percentage', () => {
      [50, 72, 88, 40].forEach((score) => {
        expect(matchScoreHint(score)).toContain(`${score}%`);
      });
    });
  });
});

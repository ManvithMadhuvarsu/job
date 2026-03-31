// __tests__/utils/theme.test.ts
import { COLORS, FONTS, SPACING, BORDER, SHADOWS } from '../../src/constants/theme';

describe('Theme constants', () => {
  describe('COLORS', () => {
    it('has required primary colors', () => {
      expect(COLORS.teal).toBe('#00B4A2');
      expect(COLORS.pink).toBe('#FF3D9A');
      expect(COLORS.yellow).toBe('#FFE135');
      expect(COLORS.black).toBe('#1A1A1A');
      expect(COLORS.white).toBe('#FFFFFF');
    });

    it('has semantic colors', () => {
      expect(COLORS.success).toBeDefined();
      expect(COLORS.error).toBeDefined();
      expect(COLORS.warning).toBeDefined();
    });

    it('all color values are valid hex strings', () => {
      const hexRegex = /^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/;
      Object.entries(COLORS).forEach(([key, value]) => {
        expect(hexRegex.test(value)).toBe(true);
      });
    });

    it('ATS score colors are distinct', () => {
      expect(COLORS.atsHigh).not.toBe(COLORS.atsMid);
      expect(COLORS.atsMid).not.toBe(COLORS.atsLow);
      expect(COLORS.atsHigh).not.toBe(COLORS.atsLow);
    });
  });

  describe('FONTS', () => {
    it('has all required font weights', () => {
      expect(FONTS.black).toBe('Nunito-Black');
      expect(FONTS.bold).toBe('Nunito-Bold');
      expect(FONTS.medium).toBe('Nunito-Medium');
      expect(FONTS.regular).toBe('Nunito-Regular');
    });
  });

  describe('SPACING', () => {
    it('has ascending spacing values', () => {
      expect(SPACING.xs).toBeLessThan(SPACING.sm);
      expect(SPACING.sm).toBeLessThan(SPACING.md);
      expect(SPACING.md).toBeLessThan(SPACING.lg);
      expect(SPACING.lg).toBeLessThan(SPACING.xl);
    });

    it('all values are positive numbers', () => {
      Object.values(SPACING).forEach((val) => {
        expect(val).toBeGreaterThan(0);
      });
    });
  });

  describe('BORDER', () => {
    it('has radius values', () => {
      expect(BORDER.radius.sm).toBeLessThan(BORDER.radius.md);
      expect(BORDER.radius.md).toBeLessThan(BORDER.radius.lg);
      expect(BORDER.radius.full).toBeGreaterThan(100);
    });

    it('has width values', () => {
      expect(BORDER.width.thin).toBeLessThan(BORDER.width.regular);
      expect(BORDER.width.regular).toBeLessThan(BORDER.width.thick);
    });
  });

  describe('SHADOWS', () => {
    it('comic shadow has correct offset structure', () => {
      expect(SHADOWS.comic.shadowOffset).toEqual({ width: 4, height: 4 });
      expect(SHADOWS.comic.shadowOpacity).toBe(1);
      expect(SHADOWS.comic.shadowRadius).toBe(0);
    });

    it('shadow sizes are ordered correctly', () => {
      expect(SHADOWS.comicSm.shadowOffset.width).toBeLessThan(SHADOWS.comic.shadowOffset.width);
      expect(SHADOWS.comic.shadowOffset.width).toBeLessThan(SHADOWS.comicLg.shadowOffset.width);
    });
  });
});

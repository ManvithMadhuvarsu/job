// src/constants/theme.ts
export const COLORS = {
  // Primary comic palette
  teal: '#00B4A2',
  tealDark: '#008F80',
  tealLight: '#E0F7F5',
  pink: '#FF3D9A',
  pinkLight: '#FFD6EC',
  yellow: '#FFE135',
  yellowDark: '#E6C800',
  yellowLight: '#FFFBCC',

  // Neutrals
  black: '#1A1A1A',
  white: '#FFFFFF',
  offWhite: '#F9F7F2',
  gray100: '#F2F2F2',
  gray200: '#E5E5E5',
  gray300: '#CCCCCC',
  gray400: '#999999',
  gray500: '#666666',
  gray600: '#444444',

  // Semantic
  success: '#22C55E',
  successLight: '#DCFCE7',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  error: '#EF4444',
  errorLight: '#FEE2E2',
  info: '#3B82F6',
  infoLight: '#DBEAFE',

  // ATS Score colors
  atsHigh: '#22C55E',
  atsMid: '#F59E0B',
  atsLow: '#EF4444',

  // Background
  background: '#F9F7F2',
  card: '#FFFFFF',
  border: '#1A1A1A',
};

export const FONTS = {
  black: 'Nunito-Black',
  bold: 'Nunito-Bold',
  semiBold: 'Nunito-SemiBold',
  medium: 'Nunito-Medium',
  regular: 'Nunito-Regular',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER = {
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    full: 999,
  },
  width: {
    thin: 1.5,
    regular: 2.5,
    thick: 3.5,
  },
};

export const SHADOWS = {
  comic: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  comicSm: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  comicLg: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
};

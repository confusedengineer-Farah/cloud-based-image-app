// Theme system - Combines colors, spacing, typography

import { Colors, type ColorScheme, type ColorKey } from '../constants/colors';
import { Spacing, type SpacingKey } from '../constants/spacing';
import { Typography, type TypographyKey } from '../constants/typography';

export type ThemeMode = 'light' | 'dark';

export interface Theme {
  mode: ThemeMode;
  colors: typeof Colors.light;
  spacing: typeof Spacing;
  typography: typeof Typography;
}

// Create theme for a given mode
export const createTheme = (mode: ThemeMode): Theme => ({
  mode,
  colors: Colors[mode],
  spacing: Spacing,
  typography: Typography,
});

// Default themes
export const lightTheme = createTheme('light');
export const darkTheme = createTheme('dark');

// Theme context value
export interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

// Helper to get color with fallback
export const getColor = (theme: Theme, key: ColorKey, fallback?: string): string => {
  return theme.colors[key] ?? fallback ?? '';
};

// Helper to get spacing
export const getSpacing = (key: SpacingKey): number => {
  return Spacing[key] ?? 0;
};

// Helper to get typography style
export const getTypography = (key: TypographyKey) => {
  return Typography.styles[key] ?? Typography.styles.body;
};

// Semantic color getters for common use cases
export const semanticColors = {
  // Backgrounds
  background: (theme: Theme) => theme.colors.background,
  surface: (theme: Theme) => theme.colors.surface,
  surfaceVariant: (theme: Theme) => theme.colors.surfaceVariant,

  // Text
  textPrimary: (theme: Theme) => theme.colors.textPrimary,
  textSecondary: (theme: Theme) => theme.colors.textSecondary,
  textTertiary: (theme: Theme) => theme.colors.textTertiary,
  textInverse: (theme: Theme) => theme.colors.textInverse,

  // Primary
  primary: (theme: Theme) => theme.colors.primary,
  primaryLight: (theme: Theme) => theme.colors.primaryLight,
  primaryDark: (theme: Theme) => theme.colors.primaryDark,

  // Status
  success: (theme: Theme) => theme.colors.success,
  warning: (theme: Theme) => theme.colors.warning,
  error: (theme: Theme) => theme.colors.error,
  info: (theme: Theme) => theme.colors.info,

  // Borders
  border: (theme: Theme) => theme.colors.border,
  borderLight: (theme: Theme) => theme.colors.borderLight,

  // Gallery
  galleryBackground: (theme: Theme) => theme.colors.galleryBackground,
  skeletonBase: (theme: Theme) => theme.colors.skeletonBase,
  skeletonHighlight: (theme: Theme) => theme.colors.skeletonHighlight,

  // Photo viewer
  viewerBackground: (theme: Theme) => theme.colors.viewerBackground,
  viewerUI: (theme: Theme) => theme.colors.viewerUI,

  // Upload
  uploadZoneBorder: (theme: Theme) => theme.colors.uploadZoneBorder,
  uploadZoneBackground: (theme: Theme) => theme.colors.uploadZoneBackground,

  // Tab bar
  tabBarBackground: (theme: Theme) => theme.colors.tabBarBackground,
  tabBarBorder: (theme: Theme) => theme.colors.tabBarBorder,

  // Overlay
  overlay: (theme: Theme) => theme.colors.overlay,
  overlayLight: (theme: Theme) => theme.colors.overlayLight,

  // Shadows
  shadow: (theme: Theme) => theme.colors.shadow,
  shadowMedium: (theme: Theme) => theme.colors.shadowMedium,
  shadowStrong: (theme: Theme) => theme.colors.shadowStrong,
} as const;

// Shadow styles generator
export const createShadow = (
  theme: Theme,
  level: 'small' | 'medium' | 'large' = 'medium'
) => {
  const shadows = {
    small: {
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 2,
      elevation: 2,
    },
    medium: {
      shadowColor: theme.colors.shadowMedium,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 8,
      elevation: 4,
    },
    large: {
      shadowColor: theme.colors.shadowStrong,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 1,
      shadowRadius: 16,
      elevation: 8,
    },
  };
  return shadows[level];
};

// Border radius helper
export const borderRadius = {
  xs: Spacing.radiusXs,
  sm: Spacing.radiusSm,
  md: Spacing.radiusMd,
  lg: Spacing.radiusLg,
  xl: Spacing.radiusXl,
  full: Spacing.radiusFull,
} as const;

export type BorderRadiusKey = keyof typeof borderRadius;
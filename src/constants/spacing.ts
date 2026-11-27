// Spacing system - 4px base unit

export const Spacing = {
  // Base units
  xs: 4,    // 4px
  sm: 8,    // 8px
  md: 16,   // 16px
  lg: 24,   // 24px
  xl: 32,   // 32px
  xxl: 48,  // 48px
  xxxl: 64, // 64px

  // Semantic spacing
  screenPadding: 16,
  screenPaddingHorizontal: 16,
  screenPaddingVertical: 24,

  // Component spacing
  cardPadding: 16,
  cardGap: 12,
  buttonPaddingVertical: 14,
  buttonPaddingHorizontal: 24,
  inputPaddingVertical: 14,
  inputPaddingHorizontal: 16,

  // Gallery
  galleryColumnGap: 2,
  galleryRowGap: 2,
  galleryPadding: 2,

  // Photo viewer
  viewerToolbarHeight: 56,
  viewerBottomBarHeight: 80,

  // Tab bar
  tabBarHeight: 84,
  tabBarItemGap: 4,

  // Header
  headerHeight: 56,
  headerPaddingHorizontal: 16,

  // Border radius
  radiusXs: 4,
  radiusSm: 8,
  radiusMd: 12,
  radiusLg: 16,
  radiusXl: 24,
  radiusFull: 9999,
} as const;

// Shadow offsets (separate to avoid type conflicts)
export const ShadowOffsets = {
  small: { width: 0, height: 2 },
  medium: { width: 0, height: 4 },
  large: { width: 0, height: 8 },
} as const;

export type SpacingKey = keyof typeof Spacing;
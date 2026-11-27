// Color palette for the private photo sharing app
// Minimal, elegant, memory-focused design

export const Colors = {
  // Light theme
  light: {
    // Primary - Warm, memory-focused accent
    primary: '#C47A5C',        // Terracotta - warm, nostalgic
    primaryLight: '#E8A88B',
    primaryDark: '#A05E42',

    // Neutral grays
    background: '#FAF9F7',     // Warm off-white
    surface: '#FFFFFF',        // Pure white for cards
    surfaceVariant: '#F5F3F0', // Subtle warm gray

    // Text
    textPrimary: '#1A1A1A',    // Near black
    textSecondary: '#5A5653',  // Warm gray
    textTertiary: '#9A9693',   // Lighter gray
    textInverse: '#FFFFFF',

    // Borders & Dividers
    border: '#E8E5E1',
    borderLight: '#F0EDE9',

    // Status
    success: '#6B8E5C',        // Muted green
    warning: '#C49A3A',        // Warm amber
    error: '#B85C5C',          // Muted red
    info: '#5C8EB8',           // Muted blue

    // Overlay
    overlay: 'rgba(26, 26, 26, 0.5)',
    overlayLight: 'rgba(26, 26, 26, 0.3)',

    // Shadow
    shadow: 'rgba(26, 26, 26, 0.08)',
    shadowMedium: 'rgba(26, 26, 26, 0.12)',
    shadowStrong: 'rgba(26, 26, 26, 0.16)',

    // Tab bar
    tabBarBackground: '#FAF9F7',
    tabBarBorder: '#E8E5E1',

    // Gallery
    galleryBackground: '#FAF9F7',
    skeletonBase: '#E8E5E1',
    skeletonHighlight: '#F0EDE9',

    // Photo viewer
    viewerBackground: '#000000',
    viewerUI: 'rgba(255, 255, 255, 0.9)',

    // Upload
    uploadZoneBorder: '#C47A5C',
    uploadZoneBackground: '#FFF8F5',
  },

  // Dark theme
  dark: {
    primary: '#E8A88B',
    primaryLight: '#F0C4A8',
    primaryDark: '#C47A5C',

    background: '#1A1816',       // Warm near-black
    surface: '#242220',          // Warm dark gray
    surfaceVariant: '#2E2B29',   // Slightly lighter

    textPrimary: '#F5F3F0',
    textSecondary: '#B8B3AE',
    textTertiary: '#8A8580',
    textInverse: '#1A1A1A',

    border: '#3E3A37',
    borderLight: '#4E4945',

    success: '#8FC97A',
    warning: '#E8C46A',
    error: '#E88A8A',
    info: '#8AB8E8',

    overlay: 'rgba(0, 0, 0, 0.7)',
    overlayLight: 'rgba(0, 0, 0, 0.5)',

    shadow: 'rgba(0, 0, 0, 0.3)',
    shadowMedium: 'rgba(0, 0, 0, 0.4)',
    shadowStrong: 'rgba(0, 0, 0, 0.5)',

    tabBarBackground: '#1A1816',
    tabBarBorder: '#3E3A37',

    galleryBackground: '#1A1816',
    skeletonBase: '#3E3A37',
    skeletonHighlight: '#4E4945',

    viewerBackground: '#000000',
    viewerUI: 'rgba(255, 255, 255, 0.95)',

    uploadZoneBorder: '#E8A88B',
    uploadZoneBackground: '#2E2622',
  },
} as const;

export type ColorScheme = keyof typeof Colors;
export type ColorKey = keyof typeof Colors.light;
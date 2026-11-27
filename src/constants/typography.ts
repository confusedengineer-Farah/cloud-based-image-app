// Typography system - Clean, readable, memory-focused

export const Typography = {
  // Font families
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
    mono: 'monospace',
  },

  // Font sizes
  fontSize: {
    xs: 11,     // Captions, labels
    sm: 13,     // Small text, metadata
    md: 15,     // Body text
    lg: 17,     // Large body, important text
    xl: 20,     // Headlines, titles
    xxl: 24,    // Section headers
    xxxl: 32,   // Screen titles
    display: 40, // Hero text
  },

  // Line heights (multiplier of font size)
  lineHeight: {
    tight: 1.2,    // Headlines
    normal: 1.5,   // Body text
    relaxed: 1.6,  // Long-form reading
    loose: 1.8,    // Spacious
  },

  // Letter spacing
  letterSpacing: {
    tight: -0.5,   // Large headlines
    normal: 0,     // Default
    wide: 0.5,     // Small caps, labels
    wider: 1,      // All caps
  },

  // Font weights (using numeric for React Native)
  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },

  // Text styles - Composed styles for common use cases
  styles: {
    // Headlines
    display: {
      fontSize: 40,
      lineHeight: 48,
      fontWeight: '700' as const,
      letterSpacing: -0.5,
    },
    h1: {
      fontSize: 32,
      lineHeight: 40,
      fontWeight: '700' as const,
      letterSpacing: -0.5,
    },
    h2: {
      fontSize: 24,
      lineHeight: 32,
      fontWeight: '600' as const,
      letterSpacing: -0.25,
    },
    h3: {
      fontSize: 20,
      lineHeight: 28,
      fontWeight: '600' as const,
      letterSpacing: 0,
    },
    h4: {
      fontSize: 17,
      lineHeight: 24,
      fontWeight: '600' as const,
      letterSpacing: 0,
    },

    // Body text
    bodyLarge: {
      fontSize: 17,
      lineHeight: 26,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },
    body: {
      fontSize: 15,
      lineHeight: 23,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },
    bodySmall: {
      fontSize: 13,
      lineHeight: 20,
      fontWeight: '400' as const,
      letterSpacing: 0,
    },

    // UI text
    labelLarge: {
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '600' as const,
      letterSpacing: 0.5,
      textTransform: 'uppercase' as const,
    },
    label: {
      fontSize: 11,
      lineHeight: 16,
      fontWeight: '600' as const,
      letterSpacing: 0.5,
      textTransform: 'uppercase' as const,
    },
    button: {
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '600' as const,
      letterSpacing: 0.25,
    },
    caption: {
      fontSize: 11,
      lineHeight: 16,
      fontWeight: '400' as const,
      letterSpacing: 0.25,
    },
    overline: {
      fontSize: 10,
      lineHeight: 16,
      fontWeight: '500' as const,
      letterSpacing: 1.5,
      textTransform: 'uppercase' as const,
    },

    // Monospace (for metadata)
    mono: {
      fontSize: 13,
      lineHeight: 20,
      fontFamily: 'monospace',
      fontWeight: '400' as const,
    },
    monoSmall: {
      fontSize: 11,
      lineHeight: 16,
      fontFamily: 'monospace',
      fontWeight: '400' as const,
    },
  },
} as const;

export type TypographyKey = keyof typeof Typography.styles;
// Avatar Component - User avatar with fallback initials

import React from 'react';
import { View, Text, StyleSheet, Image, ViewStyle, ImageStyle, TextStyle } from 'react-native';
import { useThemeValue, semanticColors, borderRadius } from '../../theme';

interface AvatarProps {
  source?: { uri: string } | number;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  style?: ViewStyle;
  testID?: string;
}

const sizeMap = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
} as const;

const fontSizeMap: Record<string, number> = {
  '24': 10,
  '32': 12,
  '40': 14,
  '48': 16,
  '64': 20,
};

export const Avatar: React.FC<AvatarProps> = ({
  source,
  name,
  size = 'md',
  style,
  testID,
}) => {
  const theme = useThemeValue();
  const colors = semanticColors;

  const dimension = typeof size === 'number' ? size : sizeMap[size];
  const fontSize = fontSizeMap[dimension.toString()] ?? 14;

  const getInitials = (fullName: string): string => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const initials = name ? getInitials(name) : '?';
  const hasImage = !!source;

  // Generate consistent background color from name
  const getColorFromName = (str: string): string => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = hash % 360;
    return `hsl(${hue}, 55%, 50%)`;
  };

  const bgColor = name ? getColorFromName(name) : colors.primary(theme);

  return (
    <View
      style={[
        styles.container,
        { width: dimension, height: dimension, borderRadius: dimension / 2 },
        style,
      ]}
      testID={testID}
    >
      {hasImage ? (
        <Image
          source={source}
          style={[
            styles.image,
            { width: dimension, height: dimension, borderRadius: dimension / 2 },
          ]}
          resizeMode="cover"
        />
      ) : (
        <View
          style={[
            styles.initialsContainer,
            { width: dimension, height: dimension, borderRadius: dimension / 2, backgroundColor: bgColor },
          ]}
        >
          <Text
            style={[
              styles.initialsText,
              { fontSize, color: colors.textInverse(theme) },
            ]}
          >
            {initials}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initialsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
  },
  initialsText: {
    fontWeight: '600',
    lineHeight: 20,
  },
});

export default Avatar;
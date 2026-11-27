// Loading Skeleton - Animated placeholder for content loading

import React from 'react';
import { View, StyleSheet, ViewStyle, Animated, Easing } from 'react-native';
import { useThemeValue, semanticColors } from '../../theme';

interface LoadingSkeletonProps {
  style?: ViewStyle;
  width?: number | string;
  height?: number;
  borderRadius?: number;
  animationDuration?: number;
}

export const LoadingSkeleton: React.FC<LoadingSkeletonProps> = ({
  style,
  width = '100%',
  height = 16,
  borderRadius,
  animationDuration = 1200,
}) => {
  const theme = useThemeValue();
  const colors = semanticColors;

  const shimmerAnimation = React.useRef(
    new Animated.Value(-1)
  ).current;

  React.useEffect(() => {
    shimmerAnimation.setValue(-1);
    Animated.loop(
      Animated.timing(shimmerAnimation, {
        toValue: 2,
        duration: animationDuration,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, [shimmerAnimation, animationDuration]);

  const shimmerStyle = {
    transform: [
      {
        translateX: shimmerAnimation.interpolate({
          inputRange: [-1, 0, 1, 2],
          outputRange: ['-150%', '-75%', '0%', '150%'],
        }),
      },
    ],
  };

  const resolvedBorderRadius = borderRadius ?? (height / 2);

  return (
    <View
      style={[
        styles.container,
        { width, height, borderRadius: resolvedBorderRadius },
        style,
      ]}
    >
      <View style={styles.base} />
      <Animated.View style={[styles.shimmer, shimmerStyle]} />
    </View>
  );
};

// Predefined skeleton components for common patterns

interface SkeletonBoxProps {
  width?: number | string;
  height: number;
  style?: ViewStyle;
  borderRadius?: number;
}

export const SkeletonBox: React.FC<SkeletonBoxProps> = ({
  width = '100%',
  height,
  style,
  borderRadius,
}) => (
  <LoadingSkeleton width={width} height={height} borderRadius={borderRadius} style={style} />
);

interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number;
  width?: number | string;
  style?: ViewStyle;
}

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 1,
  lineHeight = 20,
  width = '100%',
  style,
}) => (
  <View style={[styles.textContainer, { gap: lineHeight / 2 }, style]}>
    {Array.from({ length: lines }).map((_, i) => (
      <LoadingSkeleton
        key={i}
        width={width === '100%' ? '100%' : width}
        height={lineHeight * 0.6}
        borderRadius={4}
      />
    ))}
  </View>
);

interface SkeletonAvatarProps {
  size?: number;
  style?: ViewStyle;
}

export const SkeletonAvatar: React.FC<SkeletonAvatarProps> = ({
  size = 40,
  style,
}) => (
  <LoadingSkeleton
    width={size}
    height={size}
    borderRadius={size / 2}
    style={style}
  />
);

interface SkeletonCardProps {
  width?: number | string;
  imageHeight?: number;
  textLines?: number;
  style?: ViewStyle;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  width = '100%',
  imageHeight = 200,
  textLines = 2,
  style,
}) => (
  <View style={[styles.card, { width }, style]}>
    <LoadingSkeleton width="100%" height={imageHeight} borderRadius={0} />
    <View style={styles.cardContent}>
      <LoadingSkeleton width="60%" height={16} borderRadius={4} />
      <SkeletonText lines={textLines} />
    </View>
  </View>
);

interface SkeletonGalleryItemProps {
  width: number;
  height: number;
  style?: ViewStyle;
}

export const SkeletonGalleryItem: React.FC<SkeletonGalleryItemProps> = ({
  width,
  height,
  style,
}) => (
  <View style={[styles.galleryItem, { width, height }, style]}>
    <LoadingSkeleton width={width} height={height} borderRadius={8} />
  </View>
);

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  base: {
    ...StyleSheet.absoluteFillObject,
  },
  shimmer: {
    ...StyleSheet.absoluteFillObject,
  },
  textContainer: {
    gap: 4,
  },
  card: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  cardContent: {
    padding: 12,
    gap: 8,
  },
  galleryItem: {
    borderRadius: 8,
    overflow: 'hidden',
  },
});
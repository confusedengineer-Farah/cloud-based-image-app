// Empty State Component - Friendly empty states with illustrations

import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle, TextStyle, ImageStyle } from 'react-native';
import { useThemeValue, semanticColors, Spacing, Typography } from '../../theme';

interface EmptyStateProps {
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  illustration?: React.ReactNode;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  messageStyle?: TextStyle;
  testID?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  actionLabel,
  onAction,
  illustration,
  style,
  titleStyle,
  messageStyle,
  testID,
}) => {
  const theme = useThemeValue();
  const colors = semanticColors;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.galleryBackground(theme) },
        style,
      ]}
      testID={testID}
    >
      <View style={styles.illustrationWrapper}>
        {illustration || <DefaultIllustration />}
      </View>
      <Text
        style={[
          styles.title,
          { color: colors.textPrimary(theme) },
          titleStyle,
        ]}
      >
        {title}
      </Text>
      {message && (
        <Text
          style={[
            styles.message,
            { color: colors.textSecondary(theme) },
            messageStyle,
          ]}
        >
          {message}
        </Text>
      )}
      {actionLabel && onAction && (
        <Text
          style={[
            styles.action,
            { color: colors.primary(theme) },
          ]}
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          {actionLabel}
        </Text>
      )}
    </View>
  );
};

// Default illustration using simple shapes
const DefaultIllustration: React.FC = () => {
  const theme = useThemeValue();
  const colors = semanticColors;

  return (
    <View style={styles.defaultIllustration}>
      <View
        style={[
          styles.illustrationCircle,
          { backgroundColor: colors.primaryLight(theme) + '33' },
        ]}
      >
        <View
          style={[
            styles.illustrationInnerCircle,
            { backgroundColor: colors.primary(theme) },
          ]}
        />
      </View>
    </View>
  );
};

// Predefined empty states for common scenarios

export const EmptyGallery: React.FC<{ onUpload?: () => void }> = ({ onUpload }) => (
  <EmptyState
    title="No memories yet"
    message="Your photo gallery is empty. Start by uploading your first photo."
    actionLabel={onUpload ? "Upload Photos" : undefined}
    onAction={onUpload}
    testID="empty-gallery"
  />
);

export const EmptyAlbums: React.FC<{ onCreate?: () => void }> = ({ onCreate }) => (
  <EmptyState
    title="No albums yet"
    message="Create albums to organize your memories by events, trips, or occasions."
    actionLabel={onCreate ? "Create Album" : undefined}
    onAction={onCreate}
    testID="empty-albums"
  />
);

export const EmptySearch: React.FC<{ query?: string }> = ({ query }) => (
  <EmptyState
    title={query ? `No results for "${query}"` : "No results found"}
    message={query ? "Try a different search term or browse all photos." : "Try adjusting your filters or search terms."}
    testID="empty-search"
  />
);

export const EmptyAlbum: React.FC<{ onAddPhotos?: () => void; albumName?: string }> = ({
  onAddPhotos,
  albumName,
}) => (
  <EmptyState
    title={albumName ? `"${albumName}" is empty` : "Album is empty"}
    message="Add photos to this album from your gallery."
    actionLabel={onAddPhotos ? "Add Photos" : undefined}
    onAction={onAddPhotos}
    testID="empty-album"
  />
);

export const NoInternet: React.FC<{ onRetry?: () => void }> = ({ onRetry }) => (
  <EmptyState
    title="No internet connection"
    message="Please check your connection and try again."
    actionLabel={onRetry ? "Try Again" : undefined}
    onAction={onRetry}
    illustration={
      <View style={styles.offlineIcon}>
        <Text style={styles.offlineText}>📡</Text>
      </View>
    }
    testID="no-internet"
  />
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  illustrationWrapper: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  defaultIllustration: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationInnerCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  offlineIcon: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 50,
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  offlineText: {
    fontSize: 48,
  },
  title: {
    ...Typography.styles.h2,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  message: {
    ...Typography.styles.body,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 22,
  },
  action: {
    ...Typography.styles.button,
    marginTop: Spacing.sm,
    textDecorationLine: 'underline',
  },
});

export default EmptyState;
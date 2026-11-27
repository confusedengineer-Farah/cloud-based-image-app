// Memories (Gallery) Screen - Main photo gallery

import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  SafeAreaView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography, borderRadius, createShadow } from '../../src/theme';
import { LoadingSkeleton, SkeletonGalleryItem } from '../../src/components/common/LoadingSkeleton';
import { EmptyGallery } from '../../src/components/common/EmptyState';
import { Button } from '../../src/components/common/Button';
import { usePhotos } from '../../src/features/photos/usePhotos';

export default function GalleryScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;

  const {
    photos,
    loading,
    refreshing,
    error,
    loadMore,
    hasMore,
    refresh,
    sortOrder,
    setSortOrder,
  } = usePhotos();

  const [showSortModal, setShowSortModal] = useState(false);

  const renderItem = useCallback(({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.galleryItem}
      onPress={() => router.push(`/photos/${item.photoId}`)}
      activeOpacity={0.9}
    >
      {item.thumbnailUrl ? (
        <Image
          source={{ uri: item.thumbnailUrl }}
          style={styles.galleryImage}
          resizeMode="cover"
        />
      ) : (
        <View style={[
          styles.galleryPlaceholder,
          { backgroundColor: colors.skeletonBase(theme) },
        ]}>
          <LoadingSkeleton width="100%" height="100%" borderRadius={borderRadius.md} />
        </View>
      )}
      {item.processingStatus !== 'READY' && (
        <View style={styles.processingBadge}>
          <Text style={styles.processingText}>Processing...</Text>
        </View>
      )}
    </TouchableOpacity>
  ), [router, theme, colors]);

  const renderFooter = useCallback(() => {
    if (loading || !hasMore) return null;
    return (
      <View style={styles.loadMoreContainer}>
        <Button
          title="Load More"
          variant="ghost"
          size="sm"
          onPress={loadMore}
          disabled={loading}
          testID="gallery-load-more"
        />
      </View>
    );
  }, [loading, hasMore, loadMore]);

  const handleRefresh = useCallback(async () => {
    await refresh();
  }, [refresh]);

  if (error && photos.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.galleryBackground(theme) }]}>
        <View style={styles.errorContainer}>
          <Text style={[{ color: colors.error(theme) }, styles.errorText]}>Failed to load photos</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.errorSubtext]}>{error}</Text>
          <Button
            title="Try Again"
            variant="primary"
            onPress={handleRefresh}
            testID="gallery-retry"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.galleryBackground(theme) }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[
          styles.headerTitle,
          { color: colors.textPrimary(theme) },
        ]}>
          Memories
        </Text>
        <TouchableOpacity
          onPress={() => setShowSortModal(true)}
          style={styles.sortButton}
          hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
        >
          <Text style={[
            styles.sortButtonText,
            { color: colors.primary(theme) },
          ]}>
            {sortOrder === 'newest' ? 'Newest ▼' : 'Oldest ▼'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Gallery Grid */}
      <FlatList
        data={photos}
        renderItem={renderItem}
        keyExtractor={(item) => item.photoId}
        numColumns={3}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.contentContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary(theme)]}
            progressBackgroundColor={colors.surface(theme)}
          />
        }
        ListFooterComponent={renderFooter}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={10}
        removeClippedSubviews={true}
        showsVerticalScrollIndicator={false}
        testID="gallery-flatlist"
      />

      {photos.length === 0 && !loading && !error && (
        <EmptyGallery onUpload={() => router.push('/(tabs)/upload')} />
      )}

      {/* Sort Modal */}
      {showSortModal && (
        <View style={styles.modalOverlay} onPress={() => setShowSortModal(false)}>
          <View style={[
            styles.modalContent,
            { backgroundColor: colors.surface(theme) },
          ]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[
              styles.modalTitle,
              { color: colors.textPrimary(theme) },
            ]}>
              Sort By
            </Text>
            {['newest', 'oldest'].map((order) => (
              <TouchableOpacity
                key={order}
                style={styles.modalOption}
                onPress={() => {
                  setSortOrder(order as 'newest' | 'oldest');
                  setShowSortModal(false);
                }}
              >
                <Text style={[
                  styles.modalOptionText,
                  { color: sortOrder === order ? colors.primary(theme) : colors.textPrimary(theme) },
                ]}>
                  {order === 'newest' ? 'Newest First' : 'Oldest First'}
                </Text>
                {sortOrder === order && (
                  <Text style={[{ color: colors.primary(theme) }, styles.checkmark]}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screenPaddingHorizontal,
    paddingVertical: Spacing.md,
    borderBottomWidth: 0.5,
  },
  headerTitle: {
    ...Typography.styles.h2,
  },
  sortButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  sortButtonText: {
    ...Typography.styles.label,
  },
  columnWrapper: {
    paddingHorizontal: Spacing.galleryPadding,
    gap: Spacing.galleryColumnGap,
  },
  contentContainer: {
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.galleryPadding,
  },
  galleryItem: {
    aspectRatio: 1,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  galleryPlaceholder: {
    width: '100%',
    height: '100%',
  },
  processingBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
  },
  processingText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
  loadMoreContainer: {
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  errorText: {
    ...Typography.styles.h3,
    textAlign: 'center',
  },
  errorSubtext: {
    ...Typography.styles.body,
    textAlign: 'center',
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: Spacing.lg,
    paddingBottom: Spacing.xl + 20, // Safe area
    gap: Spacing.xs,
  },
  modalTitle: {
    ...Typography.styles.h4,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  modalOptionText: {
    ...Typography.styles.bodyLarge,
  },
  checkmark: {
    fontSize: 16,
    fontWeight: '600',
  },
});
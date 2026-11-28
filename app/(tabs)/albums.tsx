// Albums Screen - List of albums

import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { EmptyAlbums } from '@/components/common/EmptyState';
import Button from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import Input from '@/components/common/Input';
import { useAlbums, Album } from '@/features/albums/useAlbums';
import { useGroup } from '@/features/groups/useGroup';
import { useToast } from '@/components/common/Toast';

export default function AlbumsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { showToast } = useToast();

  const { group, loading: groupLoading } = useGroup();
  const {
    albums,
    loading,
    refreshing,
    error,
    hasMore,
    refresh,
    loadMore,
    createAlbum,
    deleteAlbum,
  } = useAlbums({ groupId: group?.groupId });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [newAlbumDescription, setNewAlbumDescription] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [deletingAlbumId, setDeletingAlbumId] = useState<string | null>(null);

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) {
      Alert.alert('Missing Name', 'Please enter an album name');
      return;
    }

    setCreateLoading(true);
    try {
      await createAlbum(newAlbumName.trim(), newAlbumDescription.trim());
      setNewAlbumName('');
      setNewAlbumDescription('');
      setShowCreateModal(false);
      showToast('Album created!', 'success');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create album');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteAlbum = async (album: Album) => {
    Alert.alert(
      'Delete Album',
      `Delete "${album.name}"? This cannot be undone. Photos in the album will remain in your gallery.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingAlbumId(album.albumId);
            try {
              await deleteAlbum(album.albumId);
              showToast('Album deleted', 'success');
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete album');
            } finally {
              setDeletingAlbumId(null);
            }
          },
        },
      ]
    );
  };

  const handleRefresh = useCallback(async () => {
    await refresh();
  }, [refresh]);

  const handleLoadMore = useCallback(async () => {
    if (!loading && hasMore) {
      await loadMore();
    }
  }, [loading, hasMore, loadMore]);

  if (groupLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.galleryBackground(theme) }]}>
        <View style={styles.emptyContainer}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.emptyTitle]}>No Group</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.emptyMessage]}>
            Join or create a group to start organizing your photos into albums.
          </Text>
          <Button title="Create Group" variant="primary" onPress={() => router.push('/settings/create-group')} />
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
          Albums
        </Text>
        <TouchableOpacity
          onPress={() => setShowCreateModal(true)}
          style={styles.createButton}
          hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
        >
          <Text style={[
            styles.createButtonText,
            { color: colors.primary(theme) },
          ]}>
            Create
          </Text>
        </TouchableOpacity>
      </View>

      {/* Albums Grid */}
      <FlatList
        data={albums}
        renderItem={renderItem}
        keyExtractor={(item) => item.albumId}
        numColumns={2}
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
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={10}
        removeClippedSubviews={true}
        showsVerticalScrollIndicator={false}
        testID="albums-flatlist"
      />

      {albums.length === 0 && !loading && !error && (
        <EmptyAlbums onCreate={() => setShowCreateModal(true)} />
      )}

      {error && albums.length === 0 && (
        <View style={styles.errorContainer}>
          <Text style={[{ color: colors.error(theme) }, styles.errorText]}>Failed to load albums</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.errorSubtext]}>{error}</Text>
          <Button title="Try Again" variant="primary" onPress={handleRefresh} />
        </View>
      )}

      {/* Create Album Modal */}
      <Modal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Album"
        size="md"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Give your album a name and optional description.
          </Text>
          <Input
            label="Album Name"
            placeholder="e.g., College Trip 2024"
            value={newAlbumName}
            onChangeText={setNewAlbumName}
            autoCapitalize="words"
            maxLength={100}
            testID="create-album-name"
            autoFocus
          />
          <Input
            label="Description (optional)"
            placeholder="Memories from our trip..."
            value={newAlbumDescription}
            onChangeText={setNewAlbumDescription}
            autoCapitalize="sentences"
            maxLength={500}
            multiline
            numberOfLines={3}
            testID="create-album-description"
          />
          <View style={styles.modalActions}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowCreateModal(false)} />
            <Button
              title="Create Album"
              variant="primary"
              loading={createLoading}
              onPress={handleCreateAlbum}
              disabled={!newAlbumName.trim() || createLoading}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const renderItem = ({ item }: { item: Album }) => (
  <TouchableOpacity
    style={styles.albumCard}
    onPress={() => console.log('Open album:', item.albumId)}
    activeOpacity={0.9}
  >
    {item.coverPhotoUrl ? (
      <Image source={{ uri: item.coverPhotoUrl }} style={styles.albumCover} resizeMode="cover" />
    ) : (
      <View style={[styles.albumCover, styles.albumPlaceholder]}>
        <Text style={styles.albumIcon}>📁</Text>
      </View>
    )}
    <View style={styles.albumInfo}>
      <Text style={styles.albumName} numberOfLines={1}>{item.name}</Text>
      <Text style={styles.albumMeta}>{item.photoCount} photos</Text>
    </View>
  </TouchableOpacity>
);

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
  createButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  createButtonText: {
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
  albumCard: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  albumCover: {
    width: '100%',
    aspectRatio: 1,
  },
  albumPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumIcon: {
    fontSize: 40,
  },
  albumInfo: {
    padding: Spacing.md,
    gap: 4,
  },
  albumName: {
    ...Typography.styles.body,
    fontWeight: '600',
  },
  albumMeta: {
    ...Typography.styles.caption,
  },
  modalContent: {
    gap: Spacing.md,
  },
  modalText: {
    ...Typography.styles.bodySmall,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  emptyTitle: {
    ...Typography.styles.h2,
    textAlign: 'center',
  },
  emptyMessage: {
    ...Typography.styles.body,
    textAlign: 'center',
    maxWidth: 280,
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
});
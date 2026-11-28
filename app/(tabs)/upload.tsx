// Upload Screen - Photo upload with album selection

import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useUpload, UploadProgress } from '@/features/photos';
import { useAlbums } from '@/features/albums';
import { useGroup } from '@/features/groups/useGroup';
import { Button, Modal, Input, useToast } from '@/components/common';

interface UploadPhotoItemProps {
  item: UploadProgress;
  onRetry?: () => void;
  onRemove?: () => void;
}

const UploadPhotoItem: React.FC<UploadPhotoItemProps> = ({ item, onRetry, onRemove }) => {
  const theme = useThemeValue();
  const colors = semanticColors;

  const getStatusColor = () => {
    switch (item.status) {
      case 'uploading':
      case 'processing':
      case 'pending':
        return colors.primary(theme);
      case 'complete':
        return colors.success(theme);
      case 'error':
        return colors.error(theme);
      default:
        return colors.textTertiary(theme);
    }
  };

  const getStatusText = () => {
    switch (item.status) {
      case 'pending':
        return 'Waiting...';
      case 'uploading':
        return `${item.progress}%`;
      case 'processing':
        return 'Processing...';
      case 'complete':
        return 'Done';
      case 'error':
        return item.error || 'Failed';
      default:
        return 'Unknown';
    }
  };

  return (
    <View style={styles.uploadItem}>
      <View style={styles.uploadThumbnail}>
        {item.status === 'complete' ? (
          <Text style={styles.successIcon}>✅</Text>
        ) : item.status === 'error' ? (
          <Text style={styles.errorIcon}>❌</Text>
        ) : (
          <View style={styles.spinnerContainer}>
            <Text style={styles.spinnerText}>⏳</Text>
          </View>
        )}
        <View
          style={[
            styles.progressRing,
            { borderTopColor: getStatusColor() },
          ]}
        />
      </View>
      <View style={styles.uploadInfo}>
        <Text style={[{ color: colors.textPrimary(theme) }, styles.fileName]}>{item.fileName}</Text>
        <View style={styles.progressBarContainer}>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: getStatusColor(), width: `${item.progress}%` },
            ]}
          />
        </View>
        <Text style={[{ color: getStatusColor() }, styles.statusText]}>{getStatusText()}</Text>
      </View>
      {item.status === 'error' && onRetry && (
        <TouchableOpacity onPress={onRetry} style={styles.retryButton}>
          <Text style={[{ color: colors.primary(theme) }, styles.retryText]}>Retry</Text>
        </TouchableOpacity>
      )}
      {onRemove && (
        <TouchableOpacity onPress={onRemove} style={styles.removeButton} hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}>
          <Text style={[{ color: colors.textTertiary(theme) }]}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default function UploadScreen() {
  const router = useRouter();
  const { albumId } = useLocalSearchParams<{ albumId?: string }>();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { showToast } = useToast();

  const { group } = useGroup();
  const { albums, loading: albumsLoading } = useAlbums({ groupId: group?.groupId });
  const {
    uploadProgress,
    setUploadProgress,
    isUploading,
    pickAndUpload,
    uploadPhotos,
    clearProgress,
  } = useUpload(group?.groupId);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(albumId || null);
  const [showAlbumPicker, setShowAlbumPicker] = useState(false);
  const [showCreateAlbumModal, setShowCreateAlbumModal] = useState(false);
  const [newAlbumName, setNewAlbumName] = useState('');
  const [newAlbumDescription, setNewAlbumDescription] = useState('');
  const [createAlbumLoading, setCreateAlbumLoading] = useState(false);

  // Sync with URL param
  useEffect(() => {
    if (albumId) {
      setSelectedAlbumId(albumId);
    }
  }, [albumId]);

  const handlePickPhotos = useCallback(async () => {
    if (!group) {
      showToast('Please create or join a group first', 'error');
      return;
    }
    await pickAndUpload(selectedAlbumId || undefined);
  }, [group, pickAndUpload, selectedAlbumId, showToast]);

  const handleCreateAlbum = async () => {
    if (!newAlbumName.trim()) {
      Alert.alert('Missing Name', 'Please enter an album name');
      return;
    }

    setCreateAlbumLoading(true);
    try {
      const { createAlbum } = useAlbums({ groupId: group?.groupId });
      const album = await createAlbum(newAlbumName.trim(), newAlbumDescription.trim());
      setSelectedAlbumId(album.albumId);
      setNewAlbumName('');
      setNewAlbumDescription('');
      setShowCreateAlbumModal(false);
      showToast('Album created!', 'success');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create album');
    } finally {
      setCreateAlbumLoading(false);
    }
  };

  const handleUploadComplete = useCallback(() => {
    // Called when all uploads complete
    if (uploadProgress.length > 0 && uploadProgress.every(p => p.status === 'complete')) {
      showToast(`${uploadProgress.length} photo(s) uploaded!`, 'success');
      clearProgress();
      router.back();
    }
  }, [uploadProgress, showToast, clearProgress, router]);

  // Check for completion
  useEffect(() => {
    handleUploadComplete();
  }, [handleUploadComplete]);

  const pendingUploads = uploadProgress.filter(p => p.status !== 'complete' && p.status !== 'error');
  const completedUploads = uploadProgress.filter(p => p.status === 'complete');
  const errorUploads = uploadProgress.filter(p => p.status === 'error');

  if (!group) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
        <View style={styles.emptyUploadState}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.emptyUploadTitle]}>No Group</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.emptyUploadMessage]}>
            You need to be in a group to upload photos. Create or join a group first.
          </Text>
          <Button title="Create Group" variant="primary" onPress={() => router.push('/settings/create-group')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
        keyboardVerticalOffset={0}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
              hitSlop={{ top: 20, left: 20, right: 20, bottom: 20 }}
              accessibilityLabel="Go back"
            >
              <Text style={[{ color: colors.textPrimary(theme) }, styles.backButtonText]}>←</Text>
            </TouchableOpacity>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.headerTitle]}>Upload Photos</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Album Selector */}
          <View style={styles.section}>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Album</Text>
            <TouchableOpacity
              style={[
                styles.albumSelector,
                { backgroundColor: colors.surface(theme), borderColor: colors.border(theme) },
              ]}
              onPress={() => setShowAlbumPicker(true)}
              activeOpacity={0.8}
            >
              <View style={styles.albumSelectorContent}>
                {selectedAlbumId ? (
                  <>
                    {(() => {
                      const album = albums.find(a => a.albumId === selectedAlbumId);
                      return (
                        <Text style={[{ color: colors.textPrimary(theme) }, styles.albumSelectorText]}>
                          {album?.name || 'Unknown Album'}
                        </Text>
                      );
                    })()}
                    <Text style={[{ color: colors.textTertiary(theme) }, styles.albumSelectorSubtext]}>
                      {albums.find(a => a.albumId === selectedAlbumId)?.photoCount || 0} photos
                    </Text>
                  </>
                ) : (
                  <Text style={[{ color: colors.textTertiary(theme) }, styles.albumSelectorText]}>
                    No album selected (will upload to gallery only)
                  </Text>
                )}
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.chevron]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Upload Button */}
          <View style={styles.section}>
            <Button
              title={isUploading ? 'Uploading...' : 'Select Photos'}
              variant="primary"
              size="lg"
              fullWidth
              loading={isUploading}
              onPress={handlePickPhotos}
              disabled={isUploading}
              leftIcon="📷"
              testID="upload-select-photos"
            />
            <Text style={[{ color: colors.textTertiary(theme) }, styles.hintText]}>
              Select up to 20 photos at once
            </Text>
          </View>

          {/* Upload Progress */}
          {uploadProgress.length > 0 && (
            <View style={styles.section}>
              <View style={styles.progressHeader}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>Upload Progress</Text>
                {completedUploads.length > 0 && (
                  <Text style={[{ color: colors.success(theme) }, styles.progressSummary]}>
                    {completedUploads.length} done
                  </Text>
                )}
              </View>

              <FlatList
                data={uploadProgress}
                renderItem={({ item }) => (
                  <UploadPhotoItem
                    item={item}
                    onRetry={() => {
                      // Re-upload would need the original asset - for now just show toast
                      showToast('Please select the photo again to retry', 'info');
                    }}
                    onRemove={() => {
                      // Remove from progress list
                      setUploadProgress(prev => prev.filter(p => p.photoId !== item.photoId));
                    }}
                  />
                )}
                keyExtractor={item => item.photoId}
                ListHeaderComponent={
                  pendingUploads.length > 0 ? (
                    <View style={styles.uploadingBanner}>
                      <Text style={styles.uploadingBannerText}>
                        {isUploading ? 'Uploading...' : 'Pending uploads'}
                      </Text>
                    </View>
                  ) : undefined
                }
                showsVerticalScrollIndicator={false}
              />

              {errorUploads.length > 0 && (
                <View style={styles.errorBanner}>
                  <Text style={[{ color: colors.error(theme) }, styles.errorBannerText]}>
                    {errorUploads.length} upload(s) failed. Tap Retry or select photos again.
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Empty State */}
          {uploadProgress.length === 0 && !isUploading && (
            <View style={styles.emptyUploadState}>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.emptyUploadIcon]}>📤</Text>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.emptyUploadTitle]}>No uploads yet</Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.emptyUploadMessage]}>
                Tap "Select Photos" to start uploading memories to {selectedAlbumId ? 'this album' : 'your gallery'}
              </Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Album Picker Modal */}
      <Modal
        visible={showAlbumPicker}
        onClose={() => setShowAlbumPicker(false)}
        title="Select Album"
        size="md"
      >
        <View style={styles.modalContent}>
          {albumsLoading ? (
            <View style={styles.loadingCenter}>
              <Text style={[{ color: colors.textSecondary(theme) }]}>Loading albums...</Text>
            </View>
          ) : albums.length === 0 ? (
            <View style={styles.modalEmpty}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.modalEmptyText]}>
                No albums yet. Create one to organize your photos.
              </Text>
              <Button
                title="Create Album"
                variant="primary"
                fullWidth
                onPress={() => {
                  setShowAlbumPicker(false);
                  setShowCreateAlbumModal(true);
                }}
              />
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.albumOption,
                  { backgroundColor: selectedAlbumId === null ? colors.primaryLight(theme) : colors.surface(theme) },
                  { borderColor: selectedAlbumId === null ? colors.primary(theme) : colors.border(theme) },
                ]}
                onPress={() => {
                  setSelectedAlbumId(null);
                  setShowAlbumPicker(false);
                }}
              >
                <View style={styles.albumOptionContent}>
                  <Text style={[{ color: selectedAlbumId === null ? colors.primary(theme) : colors.textPrimary(theme) }, styles.albumOptionName]}>
                    No Album (Gallery Only)
                  </Text>
                  <Text style={[{ color: colors.textTertiary(theme) }, styles.albumOptionMeta]}>
                    Photos appear in main gallery only
                  </Text>
                </View>
                {selectedAlbumId === null && (
                  <Text style={[{ color: colors.primary(theme) }, styles.checkmark]}>✓</Text>
                )}
              </TouchableOpacity>
              {albums.map(album => (
                <TouchableOpacity
                  key={album.albumId}
                  style={[
                    styles.albumOption,
                    { backgroundColor: selectedAlbumId === album.albumId ? colors.primaryLight(theme) : colors.surface(theme) },
                    { borderColor: selectedAlbumId === album.albumId ? colors.primary(theme) : colors.border(theme) },
                  ]}
                  onPress={() => {
                    setSelectedAlbumId(album.albumId);
                    setShowAlbumPicker(false);
                  }}
                >
                  <View style={styles.albumOptionContent}>
                    <Text style={[{ color: selectedAlbumId === album.albumId ? colors.primary(theme) : colors.textPrimary(theme) }, styles.albumOptionName]}>
                      {album.name}
                    </Text>
                    <Text style={[{ color: colors.textTertiary(theme) }, styles.albumOptionMeta]}>
                      {album.photoCount} photos
                    </Text>
                  </View>
                  {selectedAlbumId === album.albumId && (
                    <Text style={[{ color: colors.primary(theme) }, styles.checkmark]}>✓</Text>
                  )}
                </TouchableOpacity>
              ))}
              <View style={styles.modalDivider} />
              <TouchableOpacity
                style={styles.createAlbumOption}
                onPress={() => {
                  setShowAlbumPicker(false);
                  setShowCreateAlbumModal(true);
                }}
              >
                <Text style={[{ color: colors.primary(theme) }, styles.createAlbumOptionText]}>+ Create New Album</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </Modal>

      {/* Create Album Modal */}
      <Modal
        visible={showCreateAlbumModal}
        onClose={() => setShowCreateAlbumModal(false)}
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
            <Button title="Cancel" variant="ghost" onPress={() => setShowCreateAlbumModal(false)} />
            <Button
              title="Create Album"
              variant="primary"
              loading={createAlbumLoading}
              onPress={handleCreateAlbum}
              disabled={!newAlbumName.trim() || createAlbumLoading}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardAvoiding: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.screenPaddingHorizontal,
    paddingVertical: Spacing.md,
    justifyContent: 'space-between',
    gap: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  backButton: {
    padding: Spacing.xs,
  },
  backButtonText: {
    fontSize: 24,
    lineHeight: 24,
  },
  headerTitle: {
    ...Typography.styles.h2,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44, // Match back button width
  },
  section: {
    gap: Spacing.md,
  },
  sectionLabel: {
    ...Typography.styles.overline,
    marginLeft: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.styles.h4,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressSummary: {
    ...Typography.styles.caption,
    fontWeight: '600',
  },
  albumSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    minHeight: 64,
  },
  albumSelectorContent: {
    flex: 1,
    gap: 2,
  },
  albumSelectorText: {
    ...Typography.styles.body,
  },
  albumSelectorSubtext: {
    ...Typography.styles.caption,
  },
  chevron: {
    fontSize: 20,
    fontWeight: '300',
  },
  hintText: {
    ...Typography.styles.caption,
    textAlign: 'center',
  },
  uploadItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: Spacing.sm,
  },
  uploadThumbnail: {
    width: 48,
    height: 48,
    borderRadius: 10,
    position: 'relative',
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIcon: {
    fontSize: 24,
  },
  errorIcon: {
    fontSize: 24,
  },
  spinnerContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinnerText: {
    fontSize: 20,
  },
  progressRing: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: '#007AFF',
    borderRadius: 14,
  },
  uploadInfo: {
    flex: 1,
    gap: 4,
  },
  fileName: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: '#E5E5E5',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
  statusText: {
    ...Typography.styles.caption,
    fontWeight: '500',
  },
  retryButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  retryText: {
    ...Typography.styles.button,
  },
  removeButton: {
    padding: Spacing.xs,
  },
  uploadingBanner: {
    padding: Spacing.md,
    backgroundColor: '#E8F4FF',
    borderRadius: 8,
    marginBottom: Spacing.sm,
  },
  uploadingBannerText: {
    ...Typography.styles.bodySmall,
    color: '#0066CC',
    textAlign: 'center',
    fontWeight: '500',
  },
  errorBanner: {
    padding: Spacing.md,
    backgroundColor: '#FFF0F0',
    borderRadius: 8,
    marginTop: Spacing.sm,
  },
  errorBannerText: {
    ...Typography.styles.bodySmall,
    textAlign: 'center',
    fontWeight: '500',
  },
  emptyUploadState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  emptyUploadIcon: {
    fontSize: 64,
  },
  emptyUploadTitle: {
    ...Typography.styles.h3,
    textAlign: 'center',
  },
  emptyUploadMessage: {
    ...Typography.styles.body,
    textAlign: 'center',
    maxWidth: 280,
  },
  modalContent: {
    gap: Spacing.md,
    maxHeight: '70%',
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalEmpty: {
    alignItems: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  modalEmptyText: {
    ...Typography.styles.body,
    textAlign: 'center',
    maxWidth: 280,
  },
  albumOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  albumOptionContent: {
    flex: 1,
    gap: 2,
  },
  albumOptionName: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  albumOptionMeta: {
    ...Typography.styles.caption,
  },
  checkmark: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#E5E5E5',
    marginVertical: Spacing.sm,
  },
  createAlbumOption: {
    padding: Spacing.md,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  createAlbumOptionText: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
});


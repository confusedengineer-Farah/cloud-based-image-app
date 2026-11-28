// Photo Detail Screen - Full-screen photo viewer

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Image,
  Dimensions,
  Animated,
  Easing,
  Platform,
  Alert,
  PanResponder,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { usePhotos } from '@/features/photos/usePhotos';
import { useGroup } from '@/features/groups/useGroup';
import { useAuth } from '@/features/authentication/authService';
import { CloudflareAPI } from '@/services/cloudflare/apiClient';
import Button from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import Avatar from '@/components/common/Avatar';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Photo {
  photoId: string;
  uploaderUid: string;
  uploaderName: string;
  thumbnailUrl: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  createdAt: string;
  processingStatus: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
  albumRefs: string[];
  downloadUrl?: string;
}

export default function PhotoDetailScreen() {
  const router = useRouter();
  const { photoId } = useLocalSearchParams<{ photoId: string }>();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { showToast } = useToast();
  const { user, getIdToken } = useAuth();
  const { group } = useGroup();
  const { photos, refresh } = usePhotos({ groupId: group?.groupId });

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUI, setShowUI] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const zoomAnim = useRef(new Animated.Value(1)).current;
  const panAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  // Find photo in gallery photos
  useEffect(() => {
    if (photoId && photos.length > 0) {
      const found = photos.find(p => p.photoId === photoId);
      if (found) {
        setPhoto(found);
        setLoading(false);
      }
    }
  }, [photoId, photos]);

  // Fetch photo details if not in gallery
  useEffect(() => {
    if (photoId && (!photo || photo.processingStatus !== 'READY')) {
      fetchPhotoDetails();
    }
  }, [photoId, photo]);

  const fetchPhotoDetails = async () => {
    if (!group?.groupId || !photoId) return;

    try {
      setLoading(true);
      const token = await getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await CloudflareAPI.getPhoto(token, group.groupId, photoId);
      setPhoto(prev => prev ? { ...prev, ...response } : response as Photo);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load photo');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!photo || !group?.groupId) return;

    setDownloading(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await CloudflareAPI.getDownloadUrl(token, group.groupId, photo.photoId);

      // Open download URL in browser
      const { Linking } = require('react-native');
      await Linking.openURL(response.downloadUrl);

      showToast('Download started', 'success');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to download');
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = async () => {
    if (!photo || !group?.groupId) return;

    try {
      const token = await getIdToken();
      if (!token) throw new Error('Not authenticated');

      await CloudflareAPI.deletePhoto(token, group.groupId, photo.photoId);
      showToast('Photo deleted', 'success');
      router.back();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete photo');
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const handleShare = async () => {
    if (!photo) return;

    try {
      const { Share } = require('react-native');
      await Share.share({
        message: `Check out this photo from Memories!`,
        url: photo.downloadUrl || photo.thumbnailUrl,
      });
    } catch (err) {
      showToast('Share failed', 'error');
    }
    setShowShareModal(false);
  };

  const toggleUI = useCallback(() => {
    setShowUI(prev => !prev);
  }, []);

  // Double tap to zoom
  const handleDoubleTap = useCallback(() => {
    if (zoom > 1) {
      Animated.spring(zoomAnim, {
        toValue: 1,
        useNativeDriver: true,
      }).start(() => {
        Animated.spring(panAnim, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: true,
        }).start();
        setPan({ x: 0, y: 0 });
      });
      setZoom(1);
    } else {
      Animated.spring(zoomAnim, {
        toValue: 3,
        useNativeDriver: true,
      }).start();
      setZoom(3);
    }
  }, [zoom]);

  // Handle double tap on image for zoom
  const imagePressCount = useRef(0);
  const imagePressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleImagePress = useCallback(() => {
    imagePressCount.current += 1;
    if (imagePressCount.current === 1) {
      imagePressTimer.current = setTimeout(() => {
        imagePressCount.current = 0;
      }, 300);
    } else if (imagePressCount.current === 2) {
      clearTimeout(imagePressTimer.current);
      imagePressCount.current = 0;
      handleDoubleTap();
    }
  }, [handleDoubleTap]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Loading photo...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && !photo) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
        <View style={styles.errorContainer}>
          <Text style={[{ color: colors.error(theme) }, styles.errorText]}>Failed to load photo</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.errorSubtext]}>{error}</Text>
          <Button title="Try Again" variant="primary" onPress={fetchPhotoDetails} />
          <Button title="Back" variant="ghost" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  if (!photo) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Photo not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = photo.uploaderUid === user?.uid;
  const canDelete = isOwner || user?.uid === group?.adminUid;

  const imageStyle = {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    transform: [
      { scale: zoomAnim },
      { translateX: panAnim.x },
      { translateY: panAnim.y },
    ],
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Photo View */}
      <TouchableOpacity
        onPress={toggleUI}
        style={styles.photoContainer}
        activeOpacity={1}
      >
        {photo.processingStatus === 'READY' && photo.downloadUrl ? (
          <Image
            source={{ uri: photo.downloadUrl }}
            style={imageStyle}
            resizeMode="contain"
          />
        ) : photo.processingStatus === 'READY' && photo.thumbnailUrl ? (
          <Image
            source={{ uri: photo.thumbnailUrl }}
            style={imageStyle}
            resizeMode="contain"
          />
        ) : (
          <View style={[
            styles.photoPlaceholder,
            { backgroundColor: colors.skeletonBase(theme) },
          ]}>
            <Text style={styles.placeholderText}>Processing...</Text>
          </View>
        )}

        {/* Top Bar */}
        {showUI && (
          <View style={styles.topBar}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.navButton}
              hitSlop={{ top: 20, left: 20, right: 20, bottom: 20 }}
            >
              <Text style={[{ color: colors.textInverse(theme) }, styles.navButtonText]}>←</Text>
            </TouchableOpacity>
            <View style={styles.topSpacer} />
            {canDelete && (
              <TouchableOpacity
                onPress={() => setShowDeleteConfirm(true)}
                style={styles.navButton}
                hitSlop={{ top: 20, left: 20, right: 20, bottom: 20 }}
              >
                <Text style={[{ color: colors.error(theme) }, styles.navButtonText]}>🗑️</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Bottom Bar */}
        {showUI && (
          <View style={styles.bottomBar}>
            <View style={styles.photoInfo}>
              <View style={styles.uploaderInfo}>
                <Avatar
                  name={photo.uploaderName || 'Unknown'}
                  size="sm"
                />
                <Text style={[{ color: colors.textInverse(theme) }, styles.uploaderName]}>
                  {photo.uploaderName || 'Unknown'}
                </Text>
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.photoDate]}>
                {new Date(photo.createdAt).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.actionButtons}>
              <TouchableOpacity
                onPress={() => setShowShareModal(true)}
                style={styles.actionButton}
                hitSlop={{ top: 15, left: 15, right: 15, bottom: 15 }}
              >
                <Text style={styles.actionButtonIcon}>📤</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDownload}
                style={styles.actionButton}
                hitSlop={{ top: 15, left: 15, right: 15, bottom: 15 }}
                disabled={downloading}
              >
                <Text style={styles.actionButtonIcon}>{downloading ? '⏳' : '⬇️'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowInfoModal(true)}
                style={styles.actionButton}
                hitSlop={{ top: 15, left: 15, right: 15, bottom: 15 }}
              >
                <Text style={styles.actionButtonIcon}>ℹ️</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Zoom Indicator */}
        {showUI && zoom > 1 && (
          <View style={styles.zoomIndicator}>
            <Text style={[{ color: colors.textInverse(theme) }, styles.zoomText]}>
              {Math.round(zoom * 100)}%
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Delete Confirmation Modal */}
      <Modal
        visible={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Photo"
        size="sm"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            This will permanently delete this photo from the group. This action cannot be undone.
          </Text>
          <View style={styles.modalActions}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowDeleteConfirm(false)} />
            <Button title="Delete" variant="danger" onPress={handleDelete} />
          </View>
        </View>
      </Modal>

      {/* Share Modal */}
      <Modal
        visible={showShareModal}
        onClose={() => setShowShareModal(false)}
        title="Share Photo"
        size="sm"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Share this photo with friends outside the group.
          </Text>
          <View style={styles.shareOptions}>
            <TouchableOpacity
              style={styles.shareOption}
              onPress={() => {
                handleShare();
              }}
            >
              <Text style={styles.shareOptionIcon}>📱</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.shareOptionText]}>Share via...</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.shareOption}
              onPress={() => {
                // Copy link
                setShowShareModal(false);
                showToast('Link copied to clipboard', 'success');
              }}
            >
              <Text style={styles.shareOptionIcon}>🔗</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.shareOptionText]}>Copy Link</Text>
            </TouchableOpacity>
          </View>
          <Button title="Cancel" variant="ghost" onPress={() => setShowShareModal(false)} fullWidth />
        </View>
      </Modal>

      {/* Info Modal */}
      <Modal
        visible={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        title="Photo Info"
        size="md"
      >
        <View style={styles.modalContent}>
          <View style={styles.infoRow}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>File Name</Text>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{photo.originalFileName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Dimensions</Text>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{photo.width} × {photo.height}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>File Size</Text>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{formatBytes(photo.fileSizeBytes)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Type</Text>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{photo.mimeType}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Uploaded</Text>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{new Date(photo.createdAt).toLocaleString()}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Status</Text>
            <Text style={[{ color: photo.processingStatus === 'READY' ? colors.success(theme) : colors.warning(theme) }, styles.infoValue]}>
              {photo.processingStatus}
            </Text>
          </View>
          {photo.albumRefs.length > 0 && (
            <View style={styles.infoRow}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Albums</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{photo.albumRefs.length} album(s)</Text>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  photoContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholder: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: '#888',
    fontSize: 16,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md + 44, // Status bar
    paddingBottom: Spacing.md,
    zIndex: 10,
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonText: {
    fontSize: 20,
    lineHeight: 20,
  },
  topSpacer: {
    flex: 1,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md + 34, // Home indicator
    paddingTop: Spacing.lg,
    zIndex: 10,
  },
  photoInfo: {
    flex: 1,
    gap: 2,
  },
  uploaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  uploaderName: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  photoDate: {
    ...Typography.styles.caption,
    marginLeft: 44, // Align with name
  },
  actionButtons: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  actionButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonIcon: {
    fontSize: 22,
  },
  zoomIndicator: {
    position: 'absolute',
    top: Spacing.lg + 44 + Spacing.md,
    right: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
  },
  zoomText: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: 'tabular-nums',
  },
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  shareOptions: {
    gap: Spacing.sm,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: '#F5F3F0',
    borderRadius: 12,
  },
  shareOptionIcon: {
    fontSize: 24,
  },
  shareOptionText: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  infoLabel: {
    ...Typography.styles.body,
  },
  infoValue: {
    ...Typography.styles.body,
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
});
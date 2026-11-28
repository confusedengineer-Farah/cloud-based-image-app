// Upload Hook - Handle photo upload with presigned URLs

import { useState, useCallback } from 'react';
import { useAuth } from '../authentication/authService';
import { CloudflareAPI } from '../../services/cloudflare/apiClient';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

export interface UploadProgress {
  photoId: string;
  fileName: string;
  progress: number; // 0-100
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  error?: string;
}

interface UseUploadReturn {
  uploadPhotos: (assets: ImagePicker.ImagePickerAsset[], albumId?: string) => Promise<void>;
  uploadProgress: UploadProgress[];
  setUploadProgress: React.Dispatch<React.SetStateAction<UploadProgress[]>>;
  clearProgress: () => void;
  isUploading: boolean;
  pickAndUpload: (albumId?: string) => Promise<void>;
}

export const useUpload = (groupId?: string): UseUploadReturn => {
  const { getIdToken } = useAuth();
  const [uploadProgress, setUploadProgress] = useState<UploadProgress[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const clearProgress = useCallback(() => {
    setUploadProgress([]);
  }, []);

  const updateProgress = useCallback((photoId: string, updates: Partial<UploadProgress>) => {
    setUploadProgress(prev => prev.map(p => p.photoId === photoId ? { ...p, ...updates } : p));
  }, []);

  const uploadPhoto = useCallback(async (
    asset: ImagePicker.ImagePickerAsset,
    albumId?: string
  ): Promise<{ success: boolean; photoId?: string }> => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    const fileName = asset.fileName || `photo_${Date.now()}.jpg`;
    const mimeType = asset.mimeType || 'image/jpeg';
    const fileSize = asset.fileSize || 0;

    const photoId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    // Initialize progress
    setUploadProgress(prev => [...prev, {
      photoId,
      fileName,
      progress: 0,
      status: 'pending',
    }]);

    try {
      // Step 1: Get presigned upload URL
      updateProgress(photoId, { status: 'uploading', progress: 10 });

      const { uploadUrl, photoId: serverPhotoId, objectKey, expiresAt } = await CloudflareAPI.getUploadUrl(
        token,
        groupId,
        fileName,
        mimeType,
        fileSize,
        albumId
      );

      // Step 2: Upload to R2 via presigned URL
      updateProgress(photoId, { progress: 30 });

      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': mimeType,
        },
        body: Platform.OS === 'web'
          ? await fetch(asset.uri).then(r => r.blob())
          : { uri: asset.uri, name: fileName, type: mimeType } as any,
      });

      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.statusText}`);
      }

      updateProgress(photoId, { progress: 70, photoId: serverPhotoId });

      // Step 3: Complete upload - notify backend
      updateProgress(photoId, { status: 'processing', progress: 80 });

      await CloudflareAPI.completeUpload(token, groupId, {
        photoId: serverPhotoId,
        objectKey,
        fileName,
        mimeType,
        fileSize,
        width: asset.width,
        height: asset.height,
        albumId,
      });

      updateProgress(photoId, { status: 'complete', progress: 100 });

      return { success: true, photoId: serverPhotoId };
    } catch (err: any) {
      updateProgress(photoId, { status: 'error', error: err.message });
      return { success: false };
    }
  }, [groupId, getIdToken, updateProgress]);

  const uploadPhotos = useCallback(async (assets: ImagePicker.ImagePickerAsset[], albumId?: string) => {
    setIsUploading(true);
    try {
      // Upload sequentially to avoid overwhelming the server
      for (const asset of assets) {
        await uploadPhoto(asset, albumId);
      }
    } finally {
      setIsUploading(false);
    }
  }, [uploadPhoto]);

  const pickAndUpload = useCallback(async (albumId?: string) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.9,
      selectionLimit: 20,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      await uploadPhotos(result.assets, albumId);
    }
  }, [uploadPhotos]);

  return {
    uploadPhotos,
    uploadProgress,
    setUploadProgress,
    clearProgress,
    isUploading,
    pickAndUpload,
  };
};
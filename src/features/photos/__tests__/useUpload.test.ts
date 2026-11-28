// Upload Hook Tests

import { renderHook, act, waitFor } from '@testing-library/react';
import { useUpload } from '../useUpload';
import { useAuth } from '../../authentication/authService';
import { CloudflareAPI } from '../../services/cloudflare/apiClient';

// Mock dependencies
jest.mock('../../authentication/authService', () => ({
  useAuth: () => ({
    getIdToken: jest.fn(() => Promise.resolve('test-token')),
  }),
}));

jest.mock('../../services/cloudflare/apiClient', () => ({
  CloudflareAPI: {
    getUploadUrl: jest.fn(() => Promise.resolve({
      uploadUrl: 'https://example.com/upload',
      photoId: 'photo-123',
      objectKey: 'key-123',
      expiresAt: new Date().toISOString(),
    })),
    completeUpload: jest.fn(() => Promise.resolve({ photoId: 'photo-123', status: 'complete' })),
  },
}));

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(() => Promise.resolve({
    canceled: false,
    assets: [
      { uri: 'file://photo.jpg', fileName: 'photo.jpg', mimeType: 'image/jpeg', fileSize: 1024, width: 800, height: 600 },
    ],
  })),
  MediaTypeOptions: { Images: 'Images' },
}));

jest.mock('react-native', () => ({
  ...jest.requireActual('react-native'),
  Platform: { OS: 'ios' },
}));

describe('useUpload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns upload functions', () => {
    const { result } = renderHook(() => useUpload('group-123'));
    expect(typeof result.current.uploadPhotos).toBe('function');
    expect(typeof result.current.pickAndUpload).toBe('function');
    expect(typeof result.current.clearProgress).toBe('function');
    expect(Array.isArray(result.current.uploadProgress)).toBe(true);
    expect(typeof result.current.isUploading).toBe('boolean');
  });

  it('uploads photos with progress tracking', async () => {
    const { result } = renderHook(() => useUpload('group-123'));
    const assets = [
      { uri: 'file://photo1.jpg', fileName: 'photo1.jpg', mimeType: 'image/jpeg', fileSize: 1024, width: 800, height: 600 },
      { uri: 'file://photo2.jpg', fileName: 'photo2.jpg', mimeType: 'image/jpeg', fileSize: 2048, width: 1200, height: 800 },
    ];

    await act(async () => {
      await result.current.uploadPhotos(assets, 'album-123');
    });

    expect(CloudflareAPI.getUploadUrl).toHaveBeenCalledTimes(2);
    expect(CloudflareAPI.completeUpload).toHaveBeenCalledTimes(2);
    expect(result.current.uploadProgress).toHaveLength(2);
    expect(result.current.uploadProgress.every(p => p.status === 'complete')).toBe(true);
  });

  it('clears progress', async () => {
    const { result } = renderHook(() => useUpload('group-123'));
    const assets = [{ uri: 'file://photo.jpg', fileName: 'photo.jpg', mimeType: 'image/jpeg', fileSize: 1024, width: 800, height: 600 }];

    await act(async () => {
      await result.current.uploadPhotos(assets);
    });

    expect(result.current.uploadProgress.length).toBeGreaterThan(0);

    act(() => {
      result.current.clearProgress();
    });

    expect(result.current.uploadProgress).toHaveLength(0);
  });

  it('handles upload errors', async () => {
    CloudflareAPI.getUploadUrl.mockRejectedValueOnce(new Error('Network error'));
    const { result } = renderHook(() => useUpload('group-123'));
    const assets = [{ uri: 'file://photo.jpg', fileName: 'photo.jpg', mimeType: 'image/jpeg', fileSize: 1024, width: 800, height: 600 }];

    await act(async () => {
      await result.current.uploadPhotos(assets);
    });

    expect(result.current.uploadProgress[0].status).toBe('error');
    expect(result.current.uploadProgress[0].error).toBe('Network error');
  });

  it('throws when no group ID', async () => {
    const { result } = renderHook(() => useUpload());
    const assets = [{ uri: 'file://photo.jpg', fileName: 'photo.jpg', mimeType: 'image/jpeg', fileSize: 1024, width: 800, height: 600 }];

    await expect(act(async () => {
      await result.current.uploadPhotos(assets);
    })).rejects.toThrow('No group ID');
  });

  it('throws when not authenticated', async () => {
    require('../../authentication/authService').useAuth.mockReturnValue({
      getIdToken: jest.fn(() => Promise.resolve(null)),
    });

    const { result } = renderHook(() => useUpload('group-123'));
    const assets = [{ uri: 'file://photo.jpg', fileName: 'photo.jpg', mimeType: 'image/jpeg', fileSize: 1024, width: 800, height: 600 }];

    await expect(act(async () => {
      await result.current.uploadPhotos(assets);
    })).rejects.toThrow('Not authenticated');
  });
});
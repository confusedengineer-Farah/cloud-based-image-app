// Albums Hook Tests

import { renderHook, act, waitFor } from '@testing-library/react';
import { useAlbums } from '../useAlbums';
import { useAuth } from '../authentication/authService';
import { CloudflareAPI } from '../../services/cloudflare/apiClient';

// Mock dependencies
jest.mock('../authentication/authService', () => ({
  useAuth: () => ({
    getIdToken: jest.fn(() => Promise.resolve('test-token')),
  }),
}));

jest.mock('../../services/cloudflare/apiClient', () => ({
  CloudflareAPI: {
    getAlbums: jest.fn(() => Promise.resolve({ albums: [] })),
    createAlbum: jest.fn(() => Promise.resolve({ albumId: 'album-123', name: 'Test Album' })),
    updateAlbum: jest.fn(() => Promise.resolve({ albumId: 'album-123' })),
    deleteAlbum: jest.fn(() => Promise.resolve()),
    addPhotoToAlbum: jest.fn(() => Promise.resolve({ success: true })),
    removePhotoFromAlbum: jest.fn(() => Promise.resolve()),
    getAlbum: jest.fn(() => Promise.resolve({ albumId: 'album-123', name: 'Test Album', photos: [] })),
  },
}));

describe('useAlbums', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns album functions', () => {
    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));
    expect(Array.isArray(result.current.albums)).toBe(true);
    expect(typeof result.current.loading).toBe('boolean');
    expect(typeof result.current.refreshing).toBe('boolean');
    expect(typeof result.current.error).toBe('string');
    expect(typeof result.current.refresh).toBe('function');
    expect(typeof result.current.loadMore).toBe('function');
    expect(typeof result.current.createAlbum).toBe('function');
    expect(typeof result.current.updateAlbum).toBe('function');
    expect(typeof result.current.deleteAlbum).toBe('function');
    expect(typeof result.current.addPhotoToAlbum).toBe('function');
    expect(typeof result.current.removePhotoFromAlbum).toBe('function');
    expect(typeof result.current.getAlbumPhotos).toBe('function');
  });

  it('loads albums on mount', async () => {
    CloudflareAPI.getAlbums.mockResolvedValue({
      albums: [
        { albumId: 'album-1', name: 'Album 1', photoCount: 5 },
        { albumId: 'album-2', name: 'Album 2', photoCount: 3 },
      ],
    });

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.albums).toHaveLength(2);
    expect(result.current.albums[0].name).toBe('Album 1');
    expect(result.current.albums[1].name).toBe('Album 2');
  });

  it('creates album', async () => {
    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await act(async () => {
      await result.current.createAlbum('New Album', 'Description');
    });

    expect(CloudflareAPI.createAlbum).toHaveBeenCalledWith('test-token', 'group-123', 'New Album', 'Description', undefined);
    expect(result.current.albums).toHaveLength(1);
    expect(result.current.albums[0].name).toBe('New Album');
  });

  it('updates album', async () => {
    CloudflareAPI.getAlbums.mockResolvedValue({
      albums: [{ albumId: 'album-123', name: 'Original', photoCount: 0 }],
    });

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.updateAlbum('album-123', { name: 'Updated', description: 'New description' });
    });

    expect(CloudflareAPI.updateAlbum).toHaveBeenCalledWith('test-token', 'group-123', 'album-123', { name: 'Updated', description: 'New description' });
    expect(result.current.albums[0].name).toBe('Updated');
  });

  it('deletes album', async () => {
    CloudflareAPI.getAlbums.mockResolvedValue({
      albums: [
        { albumId: 'album-1', name: 'Album 1' },
        { albumId: 'album-2', name: 'Album 2' },
      ],
    });

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.deleteAlbum('album-1');
    });

    expect(CloudflareAPI.deleteAlbum).toHaveBeenCalledWith('test-token', 'group-123', 'album-1');
    expect(result.current.albums).toHaveLength(1);
    expect(result.current.albums[0].albumId).toBe('album-2');
  });

  it('adds photo to album', async () => {
    CloudflareAPI.getAlbums.mockResolvedValue({
      albums: [{ albumId: 'album-123', name: 'Album', photoCount: 0 }],
    });

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.addPhotoToAlbum('album-123', 'photo-123');
    });

    expect(CloudflareAPI.addPhotoToAlbum).toHaveBeenCalledWith('test-token', 'group-123', 'album-123', 'photo-123');
    expect(result.current.albums[0].photoCount).toBe(1);
  });

  it('removes photo from album', async () => {
    CloudflareAPI.getAlbums.mockResolvedValue({
      albums: [{ albumId: 'album-123', name: 'Album', photoCount: 5 }],
    });

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.removePhotoFromAlbum('album-123', 'photo-123');
    });

    expect(CloudflareAPI.removePhotoFromAlbum).toHaveBeenCalledWith('test-token', 'group-123', 'album-123', 'photo-123');
    expect(result.current.albums[0].photoCount).toBe(4);
  });

  it('gets album photos', async () => {
    CloudflareAPI.getAlbum.mockResolvedValue({
      photos: [
        { photoId: 'photo-1', thumbnailUrl: 'url-1', width: 800, height: 600, addedAt: new Date().toISOString(), addedBy: 'user-1' },
      ],
    });

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    const albumPhotos = await act(async () => {
      return await result.current.getAlbumPhotos('album-123');
    });

    expect(CloudflareAPI.getAlbum).toHaveBeenCalledWith('test-token', 'group-123', 'album-123');
    expect(albumPhotos.photos).toHaveLength(1);
    expect(albumPhotos.photos[0].photoId).toBe('photo-1');
  });

  it('handles errors gracefully', async () => {
    CloudflareAPI.getAlbums.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useAlbums({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Network error');
  });
});
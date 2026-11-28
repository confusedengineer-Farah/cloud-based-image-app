// Photos Hook Tests

import { renderHook, act, waitFor } from '@testing-library/react';
import { usePhotos } from '../usePhotos';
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
    get: jest.fn(() => Promise.resolve({
      photos: [
        { photoId: 'photo-1', thumbnailUrl: 'url-1', width: 800, height: 600, createdAt: new Date().toISOString(), processingStatus: 'READY', albumRefs: [] },
        { photoId: 'photo-2', thumbnailUrl: 'url-2', width: 1200, height: 800, createdAt: new Date().toISOString(), processingStatus: 'READY', albumRefs: [] },
      ],
      nextCursor: 'cursor-123',
      hasMore: true,
    })),
  },
}));

describe('usePhotos', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns photo functions', () => {
    const { result } = renderHook(() => usePhotos({ groupId: 'group-123' }));
    expect(Array.isArray(result.current.photos)).toBe(true);
    expect(typeof result.current.loading).toBe('boolean');
    expect(typeof result.current.refreshing).toBe('boolean');
    expect(typeof result.current.error).toBe('string');
    expect(typeof result.current.hasMore).toBe('boolean');
    expect(typeof result.current.sortOrder).toBe('string');
    expect(typeof result.current.setSortOrder).toBe('function');
    expect(typeof result.current.refresh).toBe('function');
    expect(typeof result.current.loadMore).toBe('function');
  });

  it('loads photos on mount', async () => {
    const { result } = renderHook(() => usePhotos({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.photos).toHaveLength(2);
    expect(result.current.photos[0].photoId).toBe('photo-1');
    expect(result.current.photos[1].photoId).toBe('photo-2');
    expect(result.current.hasMore).toBe(true);
    expect(result.current.nextCursor).toBe('cursor-123');
  });

  it('refreshes photos', async () => {
    const { result } = renderHook(() => usePhotos({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const initialLength = result.current.photos.length;

    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.refreshing).toBe(false);
    });

    expect(CloudflareAPI.get).toHaveBeenCalledTimes(2); // Initial + refresh
  });

  it('loads more photos', async () => {
    CloudflareAPI.get.mockResolvedValueOnce({
      photos: [
        { photoId: 'photo-3', thumbnailUrl: 'url-3', width: 800, height: 600, createdAt: new Date().toISOString(), processingStatus: 'READY', albumRefs: [] },
      ],
      nextCursor: 'cursor-456',
      hasMore: true,
    });

    const { result } = renderHook(() => usePhotos({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const initialLength = result.current.photos.length;

    await act(async () => {
      await result.current.loadMore();
    });

    expect(result.current.photos.length).toBeGreaterThan(initialLength);
    expect(result.current.nextCursor).toBe('cursor-456');
  });

  it('changes sort order and refetches', async () => {
    const { result } = renderHook(() => usePhotos({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.sortOrder).toBe('newest');

    act(() => {
      result.current.setSortOrder('oldest');
    });

    await waitFor(() => {
      expect(result.current.sortOrder).toBe('oldest');
    });

    expect(CloudflareAPI.get).toHaveBeenCalledWith(
      expect.stringContaining('/groups/group-123/photos'),
      'test-token',
      expect.objectContaining({ sort: 'oldest' })
    );
  });

  it('handles errors', async () => {
    CloudflareAPI.get.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => usePhotos({ groupId: 'group-123' }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.error).toBe('Network error');
  });

  it('returns empty array when no groupId', async () => {
    const { result } = renderHook(() => usePhotos({ groupId: undefined }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.photos).toHaveLength(0);
  });
});
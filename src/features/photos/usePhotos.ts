// Photos Hook - Gallery data fetching and management

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../authentication/authService';
import { CloudflareAPI } from '../../services/cloudflare/apiClient';

export interface Photo {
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
}

interface UsePhotosOptions {
  groupId?: string;
  limit?: number;
}

interface UsePhotosReturn {
  photos: Photo[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  hasMore: boolean;
  sortOrder: 'newest' | 'oldest';
  setSortOrder: (order: 'newest' | 'oldest') => void;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const usePhotos = (options: UsePhotosOptions = {}): UsePhotosReturn => {
  const { groupId, limit = 20 } = options;
  const { getIdToken } = useAuth();

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const fetchPhotos = useCallback(async (isRefresh = false, loadMoreCursor?: string) => {
    if (!groupId) {
      setPhotos([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error('Not authenticated');
      }

      const params = new URLSearchParams({
        limit: limit.toString(),
        sort: sortOrder,
      });

      if (loadMoreCursor) {
        params.set('cursor', loadMoreCursor);
      }

      const response = await CloudflareAPI.get<{
        photos: Photo[];
        nextCursor: string | null;
        hasMore: boolean;
      }>(`/groups/${groupId}/photos`, token, params);

      if (isRefresh) {
        setPhotos(response.photos);
      } else {
        setPhotos(prev => [...prev, ...response.photos]);
      }

      setCursor(response.nextCursor);
      setHasMore(response.hasMore);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load photos');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getIdToken, groupId, limit, sortOrder]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setCursor(null);
    await fetchPhotos(true);
  }, [fetchPhotos]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || cursor === null) return;
    await fetchPhotos(false, cursor);
  }, [fetchPhotos, hasMore, loading, cursor]);

  // Load initial photos
  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);

  // Refetch when sort order changes
  useEffect(() => {
    setPhotos([]);
    setCursor(null);
    setHasMore(true);
    fetchPhotos(true);
  }, [sortOrder, fetchPhotos]);

  // Refetch when groupId changes
  useEffect(() => {
    setPhotos([]);
    setCursor(null);
    setHasMore(true);
    fetchPhotos(true);
  }, [groupId, fetchPhotos]);

  return {
    photos,
    loading,
    refreshing,
    error,
    hasMore,
    sortOrder,
    setSortOrder,
    loadMore,
    refresh,
  };
};
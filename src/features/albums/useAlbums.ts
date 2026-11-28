// Albums Hook - Album data fetching and management

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../authentication/authService';
import { CloudflareAPI } from '../../services/cloudflare/apiClient';

export interface Album {
  albumId: string;
  name: string;
  description: string;
  coverPhotoId: string | null;
  coverPhotoUrl?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  photoCount: number;
}

export interface AlbumPhoto {
  photoId: string;
  thumbnailUrl: string;
  width: number;
  height: number;
  addedAt: string;
  addedBy: string;
}

interface UseAlbumsOptions {
  groupId?: string;
  limit?: number;
}

interface UseAlbumsReturn {
  albums: Album[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  hasMore: boolean;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
  createAlbum: (name: string, description?: string, coverPhotoId?: string) => Promise<Album>;
  updateAlbum: (albumId: string, data: { name?: string; description?: string; coverPhotoId?: string }) => Promise<void>;
  deleteAlbum: (albumId: string) => Promise<void>;
  addPhotoToAlbum: (albumId: string, photoId: string) => Promise<void>;
  removePhotoFromAlbum: (albumId: string, photoId: string) => Promise<void>;
  getAlbumPhotos: (albumId: string, options?: { limit?: number; cursor?: string }) => Promise<{ photos: AlbumPhoto[]; nextCursor: string | null; hasMore: boolean }>;
}

export const useAlbums = (options: UseAlbumsOptions = {}): UseAlbumsReturn => {
  const { groupId, limit = 20 } = options;
  const { getIdToken } = useAuth();

  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);

  const fetchAlbums = useCallback(async (isRefresh = false, loadMoreCursor?: string) => {
    if (!groupId) return;

    try {
      const token = await getIdToken();
      if (!token) throw new Error('Not authenticated');

      // Cloudflare API doesn't support pagination yet, so we fetch all
      const response = await CloudflareAPI.getAlbums(token, groupId);

      const albumsData = (response.albums || []).map((a: any) => ({
        albumId: a.albumId,
        name: a.name,
        description: a.description || '',
        coverPhotoId: a.coverPhotoId,
        coverPhotoUrl: a.coverPhotoUrl,
        createdBy: a.createdBy,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
        photoCount: a.photoCount || 0,
      }));

      if (isRefresh) {
        setAlbums(albumsData);
      } else {
        setAlbums(prev => [...prev, ...albumsData]);
      }

      setHasMore(false); // No pagination for now
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load albums');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getIdToken, groupId]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setCursor(null);
    await fetchAlbums(true);
  }, [fetchAlbums]);

  const loadMore = useCallback(async () => {
    // Not implemented yet - no pagination
  }, []);

  const createAlbum = useCallback(async (name: string, description?: string, coverPhotoId?: string) => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    const response = await CloudflareAPI.createAlbum(token, groupId, name, description, coverPhotoId);

    const newAlbum: Album = {
      albumId: response.albumId,
      name: response.name,
      description: description || '',
      coverPhotoId: coverPhotoId || null,
      createdBy: 'current_user', // Will be filled by backend
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      photoCount: 0,
    };

    setAlbums(prev => [newAlbum, ...prev]);
    return newAlbum;
  }, [groupId, getIdToken]);

  const updateAlbum = useCallback(async (albumId: string, data: { name?: string; description?: string; coverPhotoId?: string }) => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    await CloudflareAPI.updateAlbum(token, groupId, albumId, data);

    setAlbums(prev => prev.map(a => a.albumId === albumId ? { ...a, ...data, updatedAt: new Date().toISOString() } : a));
  }, [groupId, getIdToken]);

  const deleteAlbum = useCallback(async (albumId: string) => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    await CloudflareAPI.deleteAlbum(token, groupId, albumId);
    setAlbums(prev => prev.filter(a => a.albumId !== albumId));
  }, [groupId, getIdToken]);

  const addPhotoToAlbum = useCallback(async (albumId: string, photoId: string) => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    await CloudflareAPI.addPhotoToAlbum(token, groupId, albumId, photoId);

    // Update photo count
    setAlbums(prev => prev.map(a => a.albumId === albumId ? { ...a, photoCount: a.photoCount + 1 } : a));
  }, [groupId, getIdToken]);

  const removePhotoFromAlbum = useCallback(async (albumId: string, photoId: string) => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    await CloudflareAPI.removePhotoFromAlbum(token, groupId, albumId, photoId);

    setAlbums(prev => prev.map(a => a.albumId === albumId ? { ...a, photoCount: Math.max(0, a.photoCount - 1) } : a));
  }, [groupId, getIdToken]);

  const getAlbumPhotos = useCallback(async (albumId: string, options: { limit?: number; cursor?: string } = {}) => {
    if (!groupId) throw new Error('No group ID');

    const token = await getIdToken();
    if (!token) throw new Error('Not authenticated');

    const response = await CloudflareAPI.getAlbum(token, groupId, albumId);

    const photos: AlbumPhoto[] = (response.photos || []).map((p: any) => ({
      photoId: p.photoId,
      thumbnailUrl: p.thumbnailUrl,
      width: p.width,
      height: p.height,
      addedAt: p.addedAt,
      addedBy: p.addedBy,
    }));

    return { photos, nextCursor: null, hasMore: false };
  }, [groupId, getIdToken]);

  useEffect(() => {
    fetchAlbums();
  }, [fetchAlbums]);

  return {
    albums,
    loading,
    refreshing,
    error,
    hasMore,
    loadMore,
    refresh,
    createAlbum,
    updateAlbum,
    deleteAlbum,
    addPhotoToAlbum,
    removePhotoFromAlbum,
    getAlbumPhotos,
  };
};
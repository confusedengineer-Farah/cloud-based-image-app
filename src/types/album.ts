// Album Types

export interface Album {
  albumId: string;
  name: string;
  description: string;
  coverPhotoId: string | null;
  createdBy: string;
  createdAt: Date | string;
  updatedAt: Date | string;
  photoCount: number;
}

export interface AlbumWithPhotos extends Album {
  photos: AlbumPhoto[];
}

export interface AlbumPhoto {
  photoId: string;
  addedAt: Date | string;
  addedBy: string;
  thumbnailUrl: string;
  width: number;
  height: number;
}

export interface CreateAlbumRequest {
  name: string;
  description?: string;
  coverPhotoId?: string;
}

export interface CreateAlbumResponse {
  albumId: string;
  name: string;
}

export interface UpdateAlbumRequest {
  name?: string;
  description?: string;
  coverPhotoId?: string;
}

export interface AddPhotoToAlbumRequest {
  photoId: string;
}

export interface AlbumListResponse {
  albums: Album[];
}

export interface AlbumDetailResponse {
  albumId: string;
  name: string;
  description: string;
  coverPhotoId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  photoCount: number;
  photos: AlbumPhoto[];
}

export const MAX_ALBUM_NAME_LENGTH = 100;
export const MAX_ALBUM_DESCRIPTION_LENGTH = 500;
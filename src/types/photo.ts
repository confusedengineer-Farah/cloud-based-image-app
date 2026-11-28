// Photo Types

export type ProcessingStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

export interface Photo {
  photoId: string;
  uploaderUid: string;
  uploaderName?: string;
  originalObjectKey: string;
  thumbnailObjectKey: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  createdAt: Date | string;
  processingStatus: ProcessingStatus;
  albumRefs: string[];
  deletedAt?: Date | string | null;
  processingError?: string | null;
}

export interface PhotoUploadRequest {
  fileName: string;
  mimeType: string;
  fileSize: number;
  albumId?: string;
}

export interface PhotoUploadResponse {
  uploadUrl: string;
  photoId: string;
  objectKey: string;
  expiresAt: string;
}

export interface CompleteUploadRequest {
  photoId: string;
  objectKey: string;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  albumId?: string;
}

export interface CompleteUploadResponse {
  photoId: string;
  status: ProcessingStatus;
}

export interface PhotoListResponse {
  photos: Photo[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PhotoMetadataResponse {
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
  processingStatus: ProcessingStatus;
  albumRefs: string[];
}

export interface DownloadUrlResponse {
  downloadUrl: string;
  expiresAt: string;
}

export interface PhotoWithUploader extends Photo {
  uploaderName: string;
  uploaderPhotoURL?: string;
  thumbnailUrl: string;
  downloadUrl?: string;
}

// Supported MIME types
export const SUPPORTED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
] as const;

export type SupportedMimeType = (typeof SUPPORTED_MIME_TYPES)[number];

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const MAX_BATCH_SIZE = 50;
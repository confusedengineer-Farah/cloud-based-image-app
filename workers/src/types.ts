// Type Definitions for Cloudflare Workers

import type { R2Bucket } from '@cloudflare/workers-types';
import type { Firestore } from 'firebase-admin/firestore';
import type { Auth } from 'firebase-admin/auth';

// Environment bindings
export interface Env {
  R2_BUCKET: R2Bucket;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
  R2_ACCOUNT_ID: string;
  R2_ACCESS_KEY_ID: string;
  R2_SECRET_ACCESS_KEY: string;
  R2_BUCKET_NAME: string;
  ENVIRONMENT: 'development' | 'production' | 'staging';
}

// API Response types (matching mobile app expectations)
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    timestamp: string;
    requestId: string;
  };
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

// User types
export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  createdAt: Date;
  lastLoginAt: Date;
  groupId: string | null;
}

export interface AuthUser {
  uid: string;
  email: string;
  displayName?: string;
  emailVerified: boolean;
  authTime: number;
}

// Group types
export interface Group {
  groupId: string;
  groupName: string;
  adminUid: string;
  memberCount: number;
  photoCount: number;
  storageUsageBytes: number;
  createdAt: Date;
  settings: GroupSettings;
}

export interface GroupSettings {
  maxMembers: number;
  allowMemberInvites: boolean;
  allowMemberAlbums: boolean;
}

export interface GroupWithRole extends Group {
  userRole: 'ADMIN' | 'MEMBER';
}

// Membership types
export type UserRole = 'ADMIN' | 'MEMBER';
export type MembershipStatus = 'ACTIVE' | 'PENDING' | 'REMOVED';

export interface Member {
  uid: string;
  role: UserRole;
  joinedAt: Date;
  status: MembershipStatus;
  invitedBy?: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
}

// Invitation types
export type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';

export interface Invitation {
  invitationId: string;
  email: string;
  tokenHash: string;
  invitedBy: string;
  role: UserRole;
  createdAt: Date;
  expiresAt: Date;
  status: InvitationStatus;
  acceptedAt: Date | null;
  acceptedByUid: string | null;
}

export interface InvitationWithToken extends Invitation {
  token: string; // Plain token (only returned on creation)
}

// Photo types
export type ProcessingStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

export interface Photo {
  photoId: string;
  uploaderUid: string;
  originalObjectKey: string;
  thumbnailObjectKey: string | null;
  originalFileName: string;
  mimeType: string;
  width: number;
  height: number;
  fileSizeBytes: number;
  createdAt: Date;
  processingStatus: ProcessingStatus;
  albumRefs: string[];
  deletedAt: Date | null;
  processingError: string | null;
}

// Album types
export interface Album {
  albumId: string;
  name: string;
  description: string;
  coverPhotoId: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  photoCount: number;
}

export interface AlbumPhoto {
  photoId: string;
  addedAt: Date;
  addedBy: string;
  thumbnailUrl: string;
  width: number;
  height: number;
}

// Thumbnail job types
export type JobStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface ThumbnailJob {
  jobId: string;
  groupId: string;
  photoId: string;
  originalKey: string;
  status: JobStatus;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  retryCount: number;
}

// Storage types
export interface StorageUsage {
  totalBytes: number;
  photoCount: number;
  memberCount: number;
  avgBytesPerMember: number;
}

export interface OverallStorageStats {
  totalBytes: number;
  totalPhotos: number;
  totalMembers: number;
  groupsManaged: number;
  avgBytesPerPhoto: number;
}

// Request/Response types for API client
export interface CreateGroupRequest {
  groupName: string;
}

export interface CreateGroupResponse {
  groupId: string;
  groupName: string;
}

export interface CreateInvitationRequest {
  email: string;
}

export interface CreateInvitationResponse {
  invitationId: string;
  token: string;
  expiresAt: string;
}

export interface AcceptInvitationResponse {
  groupId: string;
  role: UserRole;
}

export interface GetUploadUrlRequest {
  fileName: string;
  mimeType: string;
  fileSize: number;
  albumId?: string;
}

export interface GetUploadUrlResponse {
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
  status: 'PENDING' | 'PROCESSING';
}

export interface PhotoListResponse extends PaginatedResponse<Photo> {}

export interface GetDownloadUrlResponse {
  downloadUrl: string;
  expiresAt: string;
  fileName: string;
  fileSize: number;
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

export interface AlbumDetailResponse {
  album: Album;
  photos: AlbumPhoto[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface UpdateAlbumRequest {
  name?: string;
  description?: string;
  coverPhotoId?: string | null;
}

export interface AddPhotoToAlbumRequest {
  photoId: string;
}

// Hono context extensions
declare module 'hono' {
  interface ContextVariableMap {
    user: AuthUser;
    firebaseToken: string;
    membership: {
      groupId: string;
      uid: string;
      role: UserRole;
      status: MembershipStatus;
      joinedAt: Date;
      invitedBy?: string;
    };
    group: Group;
    validated: any;
    requestId: string;
    requirePhotoOwnership: boolean;
    photoId: string;
  }
}
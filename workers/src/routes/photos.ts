// Photos Routes - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { membershipMiddleware, getGroup, getMembership } from '../middleware/membership';
import { sendSuccess, sendError, sendPaginated, asyncHandler } from '../utils/response';
import { AuthorizationError, NotFoundError, ValidationError } from '../utils/errors';
import { generatePresignedPutUrl, generatePresignedGetUrl, verifyObjectExists } from '../r2/presignedUrls';
import { R2Paths } from '../r2/client';
import {
  getUploadUrlSchema,
  completeUploadSchema,
  listPhotosSchema,
  getPhotoSchema,
  getDownloadUrlSchema,
  deletePhotoSchema,
} from '../utils/validation';

type PhotosRoutesEnv = {
  Variables: {
    user: any;
    membership: any;
    group: any;
  };
};

const photosRoutes = new Hono<PhotosRoutesEnv>();

// Validation helper
function validateParams<T>(schema: z.ZodSchema<T>, params: Record<string, string>): T {
  const result = schema.safeParse(params);
  if (!result.success) {
    throw new ValidationError('Invalid parameters', { issues: result.error.issues });
  }
  return result.data;
}

function validateBody<T>(schema: z.ZodSchema<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ValidationError('Invalid request body', { issues: result.error.issues });
  }
  return result.data;
}

function validateQuery<T>(schema: z.ZodSchema<T>, query: Record<string, string>): T {
  const result = schema.safeParse(query);
  if (!result.success) {
    throw new ValidationError('Invalid query parameters', { issues: result.error.issues });
  }
  return result.data;
}

// POST /groups/:groupId/photos/upload-url - Get presigned PUT URL for direct upload
photosRoutes.post(
  '/groups/:groupId/photos/upload-url',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(getUploadUrlSchema.shape.param, c.req.param());
    const { fileName, mimeType, fileSize, albumId } = validateBody(getUploadUrlSchema.shape.body, await c.req.json());
    const uid = getCurrentUid(c);

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
    if (!allowedTypes.includes(mimeType)) {
      throw new ValidationError('Invalid file type. Allowed: JPEG, PNG, WebP, HEIC');
    }

    // Validate file size (50MB max)
    if (fileSize > 50 * 1024 * 1024) {
      throw new ValidationError('File size exceeds 50MB limit');
    }

    const db = getAdminDb();
    const photoId = crypto.randomUUID();
    const extension = R2Paths.getExtension(mimeType);
    const objectKey = R2Paths.original(groupId, photoId, extension);

    // Generate presigned PUT URL (5 min expiry)
    const { url: uploadUrl, expiresAt } = await generatePresignedPutUrl(objectKey, {
      expiresIn: 300,
      contentType: mimeType,
      contentLength: fileSize,
      metadata: {
        photoId,
        groupId,
        uploaderUid: uid,
        originalFileName: fileName,
        albumId: albumId || '',
      },
    });

    // Create photo document with PENDING status
    await db.collection('groups').doc(groupId).collection('photos').doc(photoId).set({
      photoId,
      uploaderUid: uid,
      originalObjectKey: objectKey,
      thumbnailObjectKey: null,
      originalFileName: fileName,
      mimeType,
      width: 0,
      height: 0,
      fileSizeBytes: fileSize,
      createdAt: new Date(),
      processingStatus: 'PENDING',
      albumRefs: albumId ? [albumId] : [],
      deletedAt: null,
      processingError: null,
    });

    // If albumId provided, add photo reference to album
    if (albumId) {
      const batch = db.batch();
      const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
      const photoRefRef = albumRef.collection('photoRefs').doc(photoId);

      batch.set(photoRefRef, {
        photoId,
        addedAt: new Date(),
        addedBy: uid,
      });
      batch.update(albumRef, { photoCount: { increment: 1 } });

      await batch.commit();
    }

    return sendSuccess(c, {
      uploadUrl,
      photoId,
      objectKey,
      expiresAt: expiresAt.toISOString(),
    });
  })
);

// POST /groups/:groupId/photos/complete - Confirm upload complete and trigger processing
photosRoutes.post(
  '/groups/:groupId/photos/complete',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(completeUploadSchema.shape.param, c.req.param());
    const { photoId, objectKey, originalFileName, mimeType, width, height, fileSizeBytes, albumId } = validateBody(completeUploadSchema.shape.body, await c.req.json());
    const uid = getCurrentUid(c);

    const db = getAdminDb();

    // Verify photo document exists and belongs to user
    const photoRef = db.collection('groups').doc(groupId).collection('photos').doc(photoId);
    const photoDoc = await photoRef.get();

    if (!photoDoc.exists) {
      throw new NotFoundError('Photo', photoId);
    }

    const photoData = photoDoc.data()!;

    if (photoData.uploaderUid !== uid) {
      throw new AuthorizationError('You can only complete your own uploads');
    }

    if (photoData.processingStatus !== 'PENDING') {
      throw new ValidationError(`Photo is already ${photoData.processingStatus.toLowerCase()}`);
    }

    // Verify object exists in R2 and matches expected size
    const verification = await verifyObjectExists(objectKey);
    if (!verification.exists) {
      throw new ValidationError('Uploaded object not found in storage');
    }

    if (verification.contentLength && verification.contentLength !== fileSizeBytes) {
      throw new ValidationError('File size mismatch');
    }

    // Update photo document
    const now = new Date();
    await photoRef.update({
      originalObjectKey: objectKey,
      originalFileName,
      mimeType,
      width,
      height,
      fileSizeBytes,
      processingStatus: 'PROCESSING',
      updatedAt: now,
    });

    // Increment group counters
    const groupRef = db.collection('groups').doc(groupId);
    await groupRef.update({
      photoCount: { increment: 1 },
      storageUsageBytes: { increment: fileSizeBytes },
    });

    return sendSuccess(c, {
      photoId,
      status: 'PROCESSING',
      message: 'Upload confirmed. Thumbnail generation started.',
    });
  })
);

// GET /groups/:groupId/photos - List photos (paginated)
photosRoutes.get(
  '/groups/:groupId/photos',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(listPhotosSchema.shape.param, c.req.param());
    const queryObj = c.req.query() as Record<string, string>;
    const { limit = 20, cursor, sort, status } = validateQuery(listPhotosSchema.shape.query, queryObj);

    const db = getAdminDb();
    const photosCollection = db.collection('groups').doc(groupId).collection('photos');

    let query = photosCollection.orderBy('createdAt', sort === 'newest' ? 'desc' : 'asc');

    if (status) {
      query = query.where('processingStatus', '==', status);
    }

    // Exclude deleted photos by default
    query = query.where('deletedAt', '==', null);

    if (cursor) {
      const cursorDoc = await photosCollection.doc(cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    query = query.limit(limit + 1); // Fetch one extra to check hasMore
    const snap = await query.get();

    const photos = snap.docs.slice(0, limit).map((doc) => {
      const data = doc.data();
      return {
        photoId: data.photoId,
        uploaderUid: data.uploaderUid,
        originalObjectKey: data.originalObjectKey,
        thumbnailObjectKey: data.thumbnailObjectKey,
        originalFileName: data.originalFileName,
        mimeType: data.mimeType,
        width: data.width,
        height: data.height,
        fileSizeBytes: data.fileSizeBytes,
        createdAt: data.createdAt?.toDate?.() || data.createdAt,
        processingStatus: data.processingStatus,
        albumRefs: data.albumRefs || [],
        deletedAt: data.deletedAt?.toDate?.() || data.deletedAt,
        processingError: data.processingError,
      };
    });

    const hasMore = snap.docs.length > limit;
    const nextCursor = hasMore ? snap.docs[limit - 1].id : null;

    return sendPaginated(c, photos, nextCursor, hasMore);
  })
);

// GET /groups/:groupId/photos/:photoId - Get photo metadata
photosRoutes.get(
  '/groups/:groupId/photos/:photoId',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, photoId } = validateParams(getPhotoSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const photoRef = db.collection('groups').doc(groupId).collection('photos').doc(photoId);
    const photoDoc = await photoRef.get();

    if (!photoDoc.exists) {
      throw new NotFoundError('Photo', photoId);
    }

    const data = photoDoc.data()!;

    // Don't return deleted photos
    if (data.deletedAt) {
      throw new NotFoundError('Photo', photoId);
    }

    return sendSuccess(c, {
      photoId: data.photoId,
      uploaderUid: data.uploaderUid,
      originalObjectKey: data.originalObjectKey,
      thumbnailObjectKey: data.thumbnailObjectKey,
      originalFileName: data.originalFileName,
      mimeType: data.mimeType,
      width: data.width,
      height: data.height,
      fileSizeBytes: data.fileSizeBytes,
      createdAt: data.createdAt?.toDate?.() || data.createdAt,
      processingStatus: data.processingStatus,
      albumRefs: data.albumRefs || [],
      deletedAt: data.deletedAt?.toDate?.() || data.deletedAt,
      processingError: data.processingError,
    });
  })
);

// POST /groups/:groupId/photos/:photoId/download-url - Get presigned GET URL for download
photosRoutes.post(
  '/groups/:groupId/photos/:photoId/download-url',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, photoId } = validateParams(getDownloadUrlSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const photoRef = db.collection('groups').doc(groupId).collection('photos').doc(photoId);
    const photoDoc = await photoRef.get();

    if (!photoDoc.exists) {
      throw new NotFoundError('Photo', photoId);
    }

    const data = photoDoc.data()!;

    if (data.deletedAt) {
      throw new NotFoundError('Photo', photoId);
    }

    if (data.processingStatus !== 'READY') {
      throw new ValidationError('Photo is not ready for download');
    }

    // Generate presigned GET URL (10 min expiry)
    const { url: downloadUrl, expiresAt } = await generatePresignedGetUrl(data.originalObjectKey, {
      expiresIn: 600,
      responseContentDisposition: `attachment; filename="${data.originalFileName}"`,
    });

    return sendSuccess(c, {
      downloadUrl,
      expiresAt: expiresAt.toISOString(),
      fileName: data.originalFileName,
      fileSize: data.fileSizeBytes,
    });
  })
);

// DELETE /groups/:groupId/photos/:photoId - Delete photo (admin only)
photosRoutes.delete(
  '/groups/:groupId/photos/:photoId',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, photoId } = validateParams(deletePhotoSchema.shape.param, c.req.param());
    const membership = getMembership(c);

    if (membership.role !== 'ADMIN') {
      throw new AuthorizationError('Admin privileges required to delete photos');
    }

    const db = getAdminDb();

    // Get photo data first
    const photoRef = db.collection('groups').doc(groupId).collection('photos').doc(photoId);
    const photoDoc = await photoRef.get();

    if (!photoDoc.exists) {
      throw new NotFoundError('Photo', photoId);
    }

    const photoData = photoDoc.data()!;

    // Soft delete in Firestore
    const batch = db.batch();
    const now = new Date();

    batch.update(photoRef, {
      deletedAt: now,
      processingStatus: 'FAILED', // Prevent further processing
    });

    // Decrement group counters
    const groupRef = db.collection('groups').doc(groupId);
    batch.update(groupRef, {
      photoCount: { increment: -1 },
      storageUsageBytes: { increment: -photoData.fileSizeBytes },
    });

    // Remove from all albums
    const albumRefs = photoData.albumRefs || [];
    for (const albumId of albumRefs) {
      const albumPhotoRef = db
        .collection('groups')
        .doc(groupId)
        .collection('albums')
        .doc(albumId)
        .collection('photoRefs')
        .doc(photoId);

      batch.delete(albumPhotoRef);

      const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
      batch.update(albumRef, { photoCount: { increment: -1 } });
    }

    await batch.commit();

    // Delete from R2 (async, non-blocking)
    const { deletePhotoObjects } = await import('../r2/client');
    deletePhotoObjects(c.env, groupId, photoId).catch((err) => {
      console.error('[Photos] R2 cleanup failed:', err);
    });

    return sendSuccess(c, { message: 'Photo deleted successfully' });
  })
);

export { photosRoutes };
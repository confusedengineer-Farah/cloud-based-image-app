// Albums Routes - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { membershipMiddleware, adminMiddleware, getGroup, getMembership } from '../middleware/membership';
import { sendSuccess, sendError, sendPaginated, asyncHandler } from '../utils/response';
import { AuthorizationError, NotFoundError, ConflictError, ValidationError } from '../utils/errors';
import { createAlbumSchema, listAlbumsSchema, getAlbumSchema, updateAlbumSchema, deleteAlbumSchema, addPhotoToAlbumSchema, removePhotoFromAlbumSchema } from '../utils/validation';

type AlbumRoutesEnv = {
  Variables: {
    user: any;
    membership: any;
    group: any;
  };
};

const albumsRoutes = new Hono<AlbumRoutesEnv>();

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

// POST /groups/:groupId/albums - Create album
albumsRoutes.post(
  '/groups/:groupId/albums',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(createAlbumSchema.shape.param, c.req.param());
    const { name, description, coverPhotoId } = validateBody(createAlbumSchema.shape.body, await c.req.json());
    const uid = getCurrentUid(c);

    const db = getAdminDb();
    const group = getGroup(c);

    // Check if member can create albums
    if (!group.settings.allowMemberAlbums && getMembership(c).role !== 'ADMIN') {
      throw new AuthorizationError('Album creation not allowed for members');
    }

    // Validate cover photo if provided
    if (coverPhotoId) {
      const photoDoc = await db.collection('groups').doc(groupId).collection('photos').doc(coverPhotoId).get();
      if (!photoDoc.exists || photoDoc.data()?.deletedAt) {
        throw new NotFoundError('Cover photo', coverPhotoId);
      }
    }

    const albumId = crypto.randomUUID();
    const now = new Date();

    const batch = db.batch();

    const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
    batch.set(albumRef, {
      albumId,
      name,
      description: description || '',
      coverPhotoId: coverPhotoId || null,
      createdBy: uid,
      createdAt: now,
      updatedAt: now,
      photoCount: 0,
    });

    await batch.commit();

    return sendSuccess(c, { albumId, name }, 201);
  })
);

// GET /groups/:groupId/albums - List albums
albumsRoutes.get(
  '/groups/:groupId/albums',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(listAlbumsSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const snap = await db
      .collection('groups')
      .doc(groupId)
      .collection('albums')
      .orderBy('createdAt', 'desc')
      .get();

    const albums = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        albumId: data.albumId,
        name: data.name,
        description: data.description,
        coverPhotoId: data.coverPhotoId,
        createdBy: data.createdBy,
        createdAt: data.createdAt?.toDate?.() || data.createdAt,
        updatedAt: data.updatedAt?.toDate?.() || data.updatedAt,
        photoCount: data.photoCount || 0,
      };
    });

    // Enrich with creator info
    const creatorRefs = albums.map((a) => db.collection('users').doc(a.createdBy));
    const creatorSnaps = await db.getAll(...creatorRefs);

    const enrichedAlbums = albums.map((album, index) => {
      const creatorData = creatorSnaps[index]?.data();
      return {
        ...album,
        creatorName: creatorData?.displayName || 'Unknown',
      };
    });

    return sendSuccess(c, { albums: enrichedAlbums });
  })
);

// GET /groups/:groupId/albums/:albumId - Get album with photos
albumsRoutes.get(
  '/groups/:groupId/albums/:albumId',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, albumId } = validateParams(getAlbumSchema.shape.param, c.req.param());
    const queryObj = c.req.query() as Record<string, string>;
    const { limit = 20, cursor } = validateQuery(z.object({
      limit: z.coerce.number().int().min(1).max(100).default(20),
      cursor: z.string().optional(),
    }), queryObj);

    const db = getAdminDb();

    // Get album
    const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
    const albumDoc = await albumRef.get();

    if (!albumDoc.exists) {
      throw new NotFoundError('Album', albumId);
    }

    const albumData = albumDoc.data()!;

    // Get photo references
    const photoRefsRef = albumRef.collection('photoRefs');
    let query = photoRefsRef.orderBy('addedAt', 'desc');

    if (cursor) {
      const cursorDoc = await photoRefsRef.doc(cursor).get();
      if (cursorDoc.exists) {
        query = query.startAfter(cursorDoc);
      }
    }

    query = query.limit(limit + 1);
    const snap = await query.get();

    // Get photo details for each ref
    const photos = [];
    for (const docSnap of snap.docs.slice(0, limit)) {
      const refData = docSnap.data();
      const photoDoc = await db.collection('groups').doc(groupId).collection('photos').doc(refData.photoId).get();

      if (photoDoc.exists) {
        const photoData = photoDoc.data()!;
        if (!photoData.deletedAt) {
          photos.push({
            photoId: photoData.photoId,
            addedAt: refData.addedAt?.toDate?.() || refData.addedAt,
            addedBy: refData.addedBy,
            thumbnailUrl: '', // Client will request download URL
            width: photoData.width,
            height: photoData.height,
          });
        }
      }
    }

    const hasMore = snap.docs.length > limit;
    const nextCursor = hasMore ? snap.docs[limit - 1].id : null;

    return sendSuccess(c, {
      album: {
        albumId: albumData.albumId,
        name: albumData.name,
        description: albumData.description,
        coverPhotoId: albumData.coverPhotoId,
        createdBy: albumData.createdBy,
        createdAt: albumData.createdAt?.toDate?.() || albumData.createdAt,
        updatedAt: albumData.updatedAt?.toDate?.() || albumData.updatedAt,
        photoCount: albumData.photoCount,
      },
      photos,
      nextCursor,
      hasMore,
    });
  })
);

// PATCH /groups/:groupId/albums/:albumId - Update album (creator or admin)
albumsRoutes.patch(
  '/groups/:groupId/albums/:albumId',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, albumId } = validateParams(updateAlbumSchema.shape.param, c.req.param());
    const { name, description, coverPhotoId } = validateBody(updateAlbumSchema.shape.body, await c.req.json());
    const membership = getMembership(c);
    const uid = c.get('user').uid;

    const db = getAdminDb();

    const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
    const albumDoc = await albumRef.get();

    if (!albumDoc.exists) {
      throw new NotFoundError('Album', albumId);
    }

    const albumData = albumDoc.data()!;

    // Check permission: creator or admin
    if (albumData.createdBy !== uid && membership.role !== 'ADMIN') {
      throw new AuthorizationError('Only album creator or admin can update album');
    }

    // Validate cover photo if provided
    if (coverPhotoId !== undefined && coverPhotoId !== null) {
      const photoDoc = await db.collection('groups').doc(groupId).collection('photos').doc(coverPhotoId).get();
      if (!photoDoc.exists || photoDoc.data()?.deletedAt) {
        throw new NotFoundError('Cover photo', coverPhotoId);
      }
    }

    const updates: Record<string, any> = { updatedAt: new Date() };
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (coverPhotoId !== undefined) updates.coverPhotoId = coverPhotoId;

    await albumRef.update(updates);

    return sendSuccess(c, { message: 'Album updated successfully' });
  })
);

// DELETE /groups/:groupId/albums/:albumId - Delete album (admin only)
albumsRoutes.delete(
  '/groups/:groupId/albums/:albumId',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId, albumId } = validateParams(deleteAlbumSchema.shape.param, c.req.param());

    const db = getAdminDb();

    const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
    const albumDoc = await albumRef.get();

    if (!albumDoc.exists) {
      throw new NotFoundError('Album', albumId);
    }

    // Delete all photo references first
    const photoRefsRef = albumRef.collection('photoRefs');
    const photoRefsSnap = await photoRefsRef.get();

    const batch = db.batch();

    photoRefsSnap.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });

    // Delete album
    batch.delete(albumRef);

    await batch.commit();

    return sendSuccess(c, { message: 'Album deleted successfully' });
  })
);

// POST /groups/:groupId/albums/:albumId/photos - Add photo to album
albumsRoutes.post(
  '/groups/:groupId/albums/:albumId/photos',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, albumId } = validateParams(addPhotoToAlbumSchema.shape.param, c.req.param());
    const { photoId } = validateBody(addPhotoToAlbumSchema.shape.body, await c.req.json());
    const uid = getCurrentUid(c);

    const db = getAdminDb();

    // Check album exists
    const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
    const albumDoc = await albumRef.get();

    if (!albumDoc.exists) {
      throw new NotFoundError('Album', albumId);
    }

    // Check photo exists and not deleted
    const photoRef = db.collection('groups').doc(groupId).collection('photos').doc(photoId);
    const photoDoc = await photoRef.get();

    if (!photoDoc.exists) {
      throw new NotFoundError('Photo', photoId);
    }

    const photoData = photoDoc.data()!;

    if (photoData.deletedAt) {
      throw new NotFoundError('Photo', photoId);
    }

    // Check if already in album
    const existingRef = await albumRef.collection('photoRefs').doc(photoId).get();
    if (existingRef.exists) {
      throw new ConflictError('Photo already in album');
    }

    // Add to album
    const batch = db.batch();
    const now = new Date();

    const photoRefRef = albumRef.collection('photoRefs').doc(photoId);
    batch.set(photoRefRef, {
      photoId,
      addedAt: now,
      addedBy: uid,
    });

    batch.update(albumRef, {
      photoCount: { increment: 1 },
      updatedAt: now,
    });

    // Add album ref to photo
    batch.update(photoRef, {
      albumRefs: { arrayUnion: albumId },
    });

    await batch.commit();

    return sendSuccess(c, { message: 'Photo added to album' }, 201);
  })
);

// DELETE /groups/:groupId/albums/:albumId/photos/:photoId - Remove photo from album
albumsRoutes.delete(
  '/groups/:groupId/albums/:albumId/photos/:photoId',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId, albumId, photoId } = validateParams(removePhotoFromAlbumSchema.shape.param, c.req.param());
    const uid = getCurrentUid(c);
    const membership = getMembership(c);

    const db = getAdminDb();

    // Check album exists
    const albumRef = db.collection('groups').doc(groupId).collection('albums').doc(albumId);
    const albumDoc = await albumRef.get();

    if (!albumDoc.exists) {
      throw new NotFoundError('Album', albumId);
    }

    // Check photo reference exists
    const photoRefRef = albumRef.collection('photoRefs').doc(photoId);
    const photoRefDoc = await photoRefRef.get();

    if (!photoRefDoc.exists) {
      throw new NotFoundError('Photo in album', photoId);
    }

    const refData = photoRefDoc.data()!;

    // Check permission: photo adder or admin
    if (refData.addedBy !== uid && membership.role !== 'ADMIN') {
      throw new AuthorizationError('Only the person who added the photo or admin can remove it');
    }

    // Remove from album
    const batch = db.batch();
    const now = new Date();

    batch.delete(photoRefRef);
    batch.update(albumRef, {
      photoCount: { increment: -1 },
      updatedAt: now,
    });

    // Remove album ref from photo
    const photoRef = db.collection('groups').doc(groupId).collection('photos').doc(photoId);
    batch.update(photoRef, {
      albumRefs: { arrayRemove: albumId },
    });

    await batch.commit();

    return sendSuccess(c, { message: 'Photo removed from album' });
  })
);

export { albumsRoutes };
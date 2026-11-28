// Storage Routes - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { membershipMiddleware, adminMiddleware, getGroup, getMembership } from '../middleware/membership';
import { sendSuccess, sendError, asyncHandler } from '../utils/response';
import { AuthorizationError, NotFoundError, ValidationError } from '../utils/errors';
import { getStorageUsageSchema } from '../utils/validation';
import { cleanupTemporaryUploads } from '../r2/client';

type StorageRoutesEnv = {
  Variables: {
    user: any;
    membership: any;
    group: any;
  };
};

const storageRoutes = new Hono<StorageRoutesEnv>();

// Validation helper
function validateParams<T>(schema: z.ZodSchema<T>, params: Record<string, string>): T {
  const result = schema.safeParse(params);
  if (!result.success) {
    throw new ValidationError('Invalid parameters', { issues: result.error.issues });
  }
  return result.data;
}

// GET /groups/:groupId/storage-usage - Get storage usage (admin only)
storageRoutes.get(
  '/groups/:groupId/storage-usage',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(getStorageUsageSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const groupDoc = await db.collection('groups').doc(groupId).get();

    if (!groupDoc.exists) {
      throw new NotFoundError('Group', groupId);
    }

    const groupData = groupDoc.data()!;

    return sendSuccess(c, {
      totalBytes: groupData.storageUsageBytes || 0,
      photoCount: groupData.photoCount || 0,
      memberCount: groupData.memberCount || 0,
      // Calculate per-member average
      avgBytesPerMember: groupData.memberCount > 0
        ? Math.round((groupData.storageUsageBytes || 0) / groupData.memberCount)
        : 0,
    });
  })
);

// POST /groups/:groupId/storage/cleanup - Cleanup temporary uploads (admin only)
storageRoutes.post(
  '/groups/:groupId/storage/cleanup',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(getStorageUsageSchema.shape.param, c.req.param());

    const deletedCount = await cleanupTemporaryUploads(c.env, groupId);

    return sendSuccess(c, {
      message: 'Temporary uploads cleaned up',
      deletedCount,
    });
  })
);

// GET /storage/stats - Get overall storage stats (admin only, across all groups)
storageRoutes.get(
  '/stats',
  authMiddleware,
  asyncHandler(async (c) => {
    const uid = getCurrentUid(c);

    // Check if user is admin in any group
    const db = getAdminDb();
    const adminGroupsSnap = await db
      .collectionGroup('members')
      .where('uid', '==', uid)
      .where('role', '==', 'ADMIN')
      .where('status', '==', 'ACTIVE')
      .get();

    if (adminGroupsSnap.empty) {
      throw new AuthorizationError('Admin privileges required');
    }

    const groupIds = adminGroupsSnap.docs.map((doc) => doc.ref.parent.parent!.id);

    // Get stats for all admin groups
    let totalBytes = 0;
    let totalPhotos = 0;
    let totalMembers = 0;

    for (const groupId of groupIds) {
      const groupDoc = await db.collection('groups').doc(groupId).get();
      if (groupDoc.exists) {
        const data = groupDoc.data()!;
        totalBytes += data.storageUsageBytes || 0;
        totalPhotos += data.photoCount || 0;
        totalMembers += data.memberCount || 0;
      }
    }

    return sendSuccess(c, {
      totalBytes,
      totalPhotos,
      totalMembers,
      groupsManaged: groupIds.length,
      avgBytesPerPhoto: totalPhotos > 0 ? Math.round(totalBytes / totalPhotos) : 0,
    });
  })
);

export { storageRoutes };
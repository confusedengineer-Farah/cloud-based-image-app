// Groups Routes - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { membershipMiddleware, adminMiddleware, getGroup, getMembership } from '../middleware/membership';
import { sendSuccess, sendError, asyncHandler } from '../utils/response';
import { AuthorizationError, NotFoundError, ConflictError, ValidationError } from '../utils/errors';
import { createGroupSchema, getGroupSchema } from '../utils/validation';

type GroupsRoutesEnv = {
  Variables: {
    user: any;
    membership: any;
    group: any;
  };
};

const groupsRoutes = new Hono<GroupsRoutesEnv>();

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

// POST /groups - Create a new group (first user becomes admin)
groupsRoutes.post(
  '/',
  authMiddleware,
  asyncHandler(async (c) => {
    const uid = getCurrentUid(c);
    const { groupName } = validateBody(createGroupSchema.shape.body, await c.req.json());

    const db = getAdminDb();

    // Check if user already has a group
    const userDoc = await db.collection('users').doc(uid).get();
    if (userDoc.exists && userDoc.data()?.groupId) {
      throw new ConflictError('User already belongs to a group');
    }

    // Create group
    const groupId = crypto.randomUUID();
    const now = new Date();

    const batch = db.batch();

    // Group document
    const groupRef = db.collection('groups').doc(groupId);
    batch.set(groupRef, {
      groupId,
      groupName,
      adminUid: uid,
      memberCount: 1,
      photoCount: 0,
      storageUsageBytes: 0,
      createdAt: now,
      settings: {
        maxMembers: 5,
        allowMemberInvites: false,
        allowMemberAlbums: true,
      },
    });

    // Admin member document
    const memberRef = db.collection('groups').doc(groupId).collection('members').doc(uid);
    batch.set(memberRef, {
      uid,
      role: 'ADMIN',
      joinedAt: now,
      status: 'ACTIVE',
      invitedBy: null,
    });

    // Update user document
    const userRef = db.collection('users').doc(uid);
    batch.update(userRef, { groupId });

    await batch.commit();

    return sendSuccess(c, { groupId, groupName }, 201);
  })
);

// GET /groups/:groupId - Get group info (requires membership)
groupsRoutes.get(
  '/:groupId',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(getGroupSchema.shape.param, c.req.param());
    const group = getGroup(c);
    const membership = getMembership(c);

    return sendSuccess(c, {
      ...group,
      userRole: membership.role,
    });
  })
);

// PATCH /groups/:groupId - Update group settings (admin only)
groupsRoutes.patch(
  '/:groupId',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(getGroupSchema.shape.param, c.req.param());
    const updates = validateBody(z.object({
      groupName: z.string().min(1).max(100).optional(),
      settings: z.object({
        maxMembers: z.number().int().min(2).max(50).optional(),
        allowMemberInvites: z.boolean().optional(),
        allowMemberAlbums: z.boolean().optional(),
      }).optional(),
    }), await c.req.json());

    const db = getAdminDb();
    const groupRef = db.collection('groups').doc(groupId);

    const updateData: Record<string, any> = {};
    if (updates.groupName) updateData.groupName = updates.groupName;
    if (updates.settings) {
      updateData.settings = updates.settings;
    }
    updateData.updatedAt = new Date();

    await groupRef.update(updateData);

    const updatedDoc = await groupRef.get();
    return sendSuccess(c, updatedDoc.data());
  })
);

// GET /groups/:groupId/storage-usage - Get storage usage (admin only)
groupsRoutes.get(
  '/:groupId/storage-usage',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(getGroupSchema.shape.param, c.req.param());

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
    });
  })
);

export { groupsRoutes };
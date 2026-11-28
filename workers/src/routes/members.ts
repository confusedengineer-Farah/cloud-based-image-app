// Members Routes - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { membershipMiddleware, adminMiddleware, getGroup, getMembership } from '../middleware/membership';
import { sendSuccess, sendError, asyncHandler } from '../utils/response';
import { AuthorizationError, NotFoundError, ConflictError, ValidationError } from '../utils/errors';
import { listMembersSchema, removeMemberSchema } from '../utils/validation';

type MembersRoutesEnv = {
  Variables: {
    user: any;
    membership: any;
    group: any;
  };
};

const membersRoutes = new Hono<MembersRoutesEnv>();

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

// GET /groups/:groupId/members - List group members
membersRoutes.get(
  '/groups/:groupId/members',
  authMiddleware,
  membershipMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(listMembersSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const snap = await db
      .collection('groups')
      .doc(groupId)
      .collection('members')
      .where('status', '==', 'ACTIVE')
      .orderBy('joinedAt', 'asc')
      .get();

    const members = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        uid: data.uid,
        role: data.role,
        joinedAt: data.joinedAt?.toDate?.() || data.joinedAt,
        status: data.status,
        invitedBy: data.invitedBy,
      };
    });

    // Enrich with user data
    const userRefs = members.map((m) => db.collection('users').doc(m.uid));
    const userSnaps = await db.getAll(...userRefs);

    const enrichedMembers = members.map((member, index) => {
      const userData = userSnaps[index]?.data();
      return {
        ...member,
        displayName: userData?.displayName || 'Unknown',
        email: userData?.email,
        photoURL: userData?.photoURL,
      };
    });

    return sendSuccess(c, { members: enrichedMembers });
  })
);

// DELETE /groups/:groupId/members/:uid - Remove member (admin only, cannot remove self)
membersRoutes.delete(
  '/groups/:groupId/members/:uid',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId, uid: targetUid } = validateParams(removeMemberSchema.shape.param, c.req.param());
    const adminUid = getCurrentUid(c);

    // Prevent self-removal
    if (targetUid === adminUid) {
      throw new ConflictError('Cannot remove yourself. Transfer admin role first.');
    }

    const db = getAdminDb();

    // Check if target is a member
    const memberRef = db.collection('groups').doc(groupId).collection('members').doc(targetUid);
    const memberDoc = await memberRef.get();

    if (!memberDoc.exists) {
      throw new NotFoundError('Member', targetUid);
    }

    const memberData = memberDoc.data()!;

    if (memberData.status !== 'ACTIVE') {
      throw new ConflictError('Member is not active');
    }

    // Prevent removing the other admin (if only one admin)
    if (memberData.role === 'ADMIN') {
      const adminSnap = await db
        .collection('groups')
        .doc(groupId)
        .collection('members')
        .where('role', '==', 'ADMIN')
        .where('status', '==', 'ACTIVE')
        .get();

      if (adminSnap.size <= 1) {
        throw new ConflictError('Cannot remove the only admin');
      }
    }

    // Remove member - use batch
    const batch = db.batch();
    const now = new Date();

    // Update member status
    batch.update(memberRef, { status: 'REMOVED', removedAt: now, removedBy: adminUid });

    // Decrement group member count
    const groupRef = db.collection('groups').doc(groupId);
    batch.update(groupRef, { memberCount: { increment: -1 } });

    // Update user document (remove groupId)
    const userRef = db.collection('users').doc(targetUid);
    batch.update(userRef, { groupId: null });

    await batch.commit();

    return sendSuccess(c, { message: 'Member removed successfully' });
  })
);

// PATCH /groups/:groupId/members/:uid/role - Update member role (admin only)
membersRoutes.patch(
  '/groups/:groupId/members/:uid/role',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId, uid: targetUid } = validateParams(z.object({
      groupId: z.string().uuid(),
      uid: z.string().min(1),
    }), c.req.param());
    const { role } = validateBody(z.object({
      role: z.enum(['ADMIN', 'MEMBER']),
    }), await c.req.json());
    const adminUid = getCurrentUid(c);

    // Prevent self-demotion
    if (targetUid === adminUid && role === 'MEMBER') {
      throw new ConflictError('Cannot demote yourself. Transfer admin role first.');
    }

    const db = getAdminDb();

    const memberRef = db.collection('groups').doc(groupId).collection('members').doc(targetUid);
    const memberDoc = await memberRef.get();

    if (!memberDoc.exists) {
      throw new NotFoundError('Member', targetUid);
    }

    const memberData = memberDoc.data()!;

    if (memberData.status !== 'ACTIVE') {
      throw new ConflictError('Member is not active');
    }

    // If promoting to admin, ensure no conflict
    if (role === 'ADMIN' && memberData.role === 'MEMBER') {
      // OK to promote
    }

    // If demoting from admin, check there's another admin
    if (role === 'MEMBER' && memberData.role === 'ADMIN') {
      const adminSnap = await db
        .collection('groups')
        .doc(groupId)
        .collection('members')
        .where('role', '==', 'ADMIN')
        .where('status', '==', 'ACTIVE')
        .get();

      if (adminSnap.size <= 1) {
        throw new ConflictError('Cannot demote the only admin');
      }
    }

    await memberRef.update({ role });

    return sendSuccess(c, { message: 'Role updated successfully', role });
  })
);

export { membersRoutes };
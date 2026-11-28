// Invitations Routes - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { createHash } from 'crypto';
import { getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { membershipMiddleware, adminMiddleware, getGroup, getMembership } from '../middleware/membership';
import { sendSuccess, sendError, asyncHandler } from '../utils/response';
import { AuthorizationError, NotFoundError, ConflictError, ValidationError } from '../utils/errors';
import { createInvitationSchema, listInvitationsSchema, revokeInvitationSchema, acceptInvitationSchema } from '../utils/validation';

type InvitationsRoutesEnv = {
  Variables: {
    user: any;
    membership: any;
    group: any;
  };
};

const invitationsRoutes = new Hono<InvitationsRoutesEnv>();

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

function validateQuery<T>(schema: z.ZodSchema<T>, query: Record<string, string | string[] | undefined>): T {
  const plainQuery: Record<string, any> = {};
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      plainQuery[key] = value[0];
    } else {
      plainQuery[key] = value;
    }
  }
  const result = schema.safeParse(plainQuery);
  if (!result.success) {
    throw new ValidationError('Invalid query parameters', { issues: result.error.issues });
  }
  return result.data;
}

// Hash token for storage
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// POST /groups/:groupId/invitations - Create invitation (admin only)
invitationsRoutes.post(
  '/groups/:groupId/invitations',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(createInvitationSchema.shape.param, c.req.param());
    const { email } = validateBody(createInvitationSchema.shape.body, await c.req.json());
    const inviterUid = getCurrentUid(c);

    const db = getAdminDb();
    const group = getGroup(c);
    const membership = getMembership(c);

    // Check if group is at max members
    if (group.memberCount >= group.settings.maxMembers) {
      throw new ConflictError(`Group has reached maximum members (${group.settings.maxMembers})`);
    }

    // Check for existing pending invitation for this email
    const existingInviteSnap = await db
      .collection('groups')
      .doc(groupId)
      .collection('invitations')
      .where('email', '==', email.toLowerCase())
      .where('status', '==', 'PENDING')
      .limit(1)
      .get();

    if (!existingInviteSnap.empty) {
      throw new ConflictError('Pending invitation already exists for this email');
    }

    // Check if user is already a member
    const existingMemberSnap = await db
      .collection('groups')
      .doc(groupId)
      .collection('members')
      .where('email', '==', email.toLowerCase())
      .where('status', '==', 'ACTIVE')
      .limit(1)
      .get();

    if (!existingMemberSnap.empty) {
      throw new ConflictError('User is already a member of this group');
    }

    // Create invitation
    const invitationId = crypto.randomUUID();
    const token = crypto.randomUUID(); // Plain token for sharing
    const tokenHash = hashToken(token);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const now = new Date();

    const invitationRef = db.collection('groups').doc(groupId).collection('invitations').doc(invitationId);

    await invitationRef.set({
      invitationId,
      email: email.toLowerCase(),
      tokenHash,
      invitedBy: inviterUid,
      role: 'MEMBER',
      createdAt: now,
      expiresAt,
      status: 'PENDING',
      acceptedAt: null,
      acceptedByUid: null,
    });

    return sendSuccess(c, {
      invitationId,
      token, // Return plain token once - client should share this
      expiresAt: expiresAt.toISOString(),
    }, 201);
  })
);

// GET /groups/:groupId/invitations - List invitations (admin only)
invitationsRoutes.get(
  '/groups/:groupId/invitations',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId } = validateParams(listInvitationsSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const snap = await db
      .collection('groups')
      .doc(groupId)
      .collection('invitations')
      .orderBy('createdAt', 'desc')
      .get();

    const invitations = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        invitationId: data.invitationId,
        email: data.email,
        invitedBy: data.invitedBy,
        role: data.role,
        createdAt: data.createdAt?.toDate?.() || data.createdAt,
        expiresAt: data.expiresAt?.toDate?.() || data.expiresAt,
        status: data.status,
        acceptedAt: data.acceptedAt?.toDate?.() || data.acceptedAt,
        acceptedByUid: data.acceptedByUid,
        // Never return tokenHash
      };
    });

    return sendSuccess(c, { invitations });
  })
);

// DELETE /groups/:groupId/invitations/:invitationId - Revoke invitation (admin only)
invitationsRoutes.delete(
  '/groups/:groupId/invitations/:invitationId',
  authMiddleware,
  membershipMiddleware,
  adminMiddleware,
  asyncHandler(async (c) => {
    const { groupId, invitationId } = validateParams(revokeInvitationSchema.shape.param, c.req.param());

    const db = getAdminDb();
    const invitationRef = db.collection('groups').doc(groupId).collection('invitations').doc(invitationId);
    const invitationDoc = await invitationRef.get();

    if (!invitationDoc.exists) {
      throw new NotFoundError('Invitation', invitationId);
    }

    const invitationData = invitationDoc.data()!;

    if (invitationData.status !== 'PENDING') {
      throw new ValidationError('Can only revoke pending invitations');
    }

    await invitationRef.update({ status: 'REVOKED' });

    return sendSuccess(c, { message: 'Invitation revoked' });
  })
);

// POST /invitations/:token/accept - Accept invitation
invitationsRoutes.post(
  '/invitations/:token/accept',
  authMiddleware,
  asyncHandler(async (c) => {
    const { token } = validateParams(acceptInvitationSchema.shape.param, c.req.param());
    const uid = getCurrentUid(c);

    const db = getAdminDb();
    const tokenHash = hashToken(token);

    // Find invitation by token hash
    // The invitation link should include groupId as query param
    const groupId = c.req.query('groupId');

    if (!groupId) {
      // Try to get from user's group
      const userDoc = await db.collection('users').doc(uid).get();
      const userData = userDoc.data();
      if (userData?.groupId) {
        // We'll search in that group
      } else {
        throw new ValidationError('Group ID required to accept invitation');
      }
    }

    // Search for invitation in the specified group
    const searchGroupId = groupId || (await db.collection('users').doc(uid).get()).data()?.groupId;

    if (!searchGroupId) {
      throw new ValidationError('Group ID required to accept invitation');
    }

    const snap = await db
      .collection('groups')
      .doc(searchGroupId)
      .collection('invitations')
      .where('tokenHash', '==', tokenHash)
      .where('status', '==', 'PENDING')
      .limit(1)
      .get();

    if (snap.empty) {
      throw new NotFoundError('Invitation');
    }

    const invitationDoc = snap.docs[0];
    const invitationData = invitationDoc.data();

    // Check expiry
    const expiresAt = invitationData.expiresAt?.toDate?.() || new Date(invitationData.expiresAt);
    if (expiresAt < new Date()) {
      await invitationDoc.ref.update({ status: 'EXPIRED' });
      throw new ValidationError('Invitation has expired');
    }

    // Verify email matches (if user has email in profile)
    const userDoc = await db.collection('users').doc(uid).get();
    const userData = userDoc.data();

    if (userData?.email && userData.email.toLowerCase() !== invitationData.email.toLowerCase()) {
      throw new AuthorizationError('This invitation is for a different email address');
    }

    // Check if user already has a group
    if (userData?.groupId && userData.groupId !== searchGroupId) {
      throw new ConflictError('You already belong to a different group');
    }

    // Check group member limit
    const groupDoc = await db.collection('groups').doc(searchGroupId).get();
    const groupData = groupDoc.data()!;

    if (groupData.memberCount >= groupData.settings.maxMembers) {
      throw new ConflictError('Group has reached maximum members');
    }

    // Accept invitation - use batch for atomicity
    const batch = db.batch();
    const now = new Date();

    // Update invitation
    batch.update(invitationDoc.ref, {
      status: 'ACCEPTED',
      acceptedAt: now,
      acceptedByUid: uid,
    });

    // Add member
    const memberRef = db.collection('groups').doc(searchGroupId).collection('members').doc(uid);
    batch.set(memberRef, {
      uid,
      role: invitationData.role,
      joinedAt: now,
      status: 'ACTIVE',
      invitedBy: invitationData.invitedBy,
    });

    // Increment group member count
    const groupRef = db.collection('groups').doc(searchGroupId);
    batch.update(groupRef, { memberCount: { increment: 1 } });

    // Update user document
    const userRef = db.collection('users').doc(uid);
    batch.update(userRef, { groupId: searchGroupId });

    await batch.commit();

    return sendSuccess(c, {
      groupId: searchGroupId,
      role: invitationData.role,
      message: 'Successfully joined group',
    });
  })
);

export { invitationsRoutes };
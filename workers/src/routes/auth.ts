// Auth Routes - Token Verification - Manual Validation Version

import { Hono } from 'hono';
import { z } from 'zod';
import { getAdminAuth, getAdminDb } from '../auth/firebaseAdmin';
import { authMiddleware, getCurrentUid } from '../middleware/auth';
import { sendSuccess, sendError, asyncHandler } from '../utils/response';
import { AuthenticationError, NotFoundError, ValidationError } from '../utils/errors';

type AuthRoutesEnv = {
  Variables: {
    user: any;
    firebaseToken: string;
  };
};

const authRoutes = new Hono<AuthRoutesEnv>();

// Validation helper
function validateBody<T>(schema: z.ZodSchema<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ValidationError('Invalid request body', { issues: result.error.issues });
  }
  return result.data;
}

// POST /auth/verify - Verify Firebase ID token and return user info
authRoutes.post(
  '/verify',
  authMiddleware,
  asyncHandler(async (c) => {
    const user = c.get('user');
    const uid = user.uid;

    // Get additional user data from Firestore
    const db = getAdminDb();
    const userDoc = await db.collection('users').doc(uid).get();

    let groupId: string | null = null;
    let role: 'ADMIN' | 'MEMBER' | null = null;

    if (userDoc.exists) {
      const userData = userDoc.data();
      groupId = userData?.groupId || null;
    }

    // If user has a group, get their role
    if (groupId) {
      const membershipDoc = await db.collection('groups').doc(groupId).collection('members').doc(uid).get();
      if (membershipDoc.exists) {
        role = membershipDoc.data()?.role || 'MEMBER';
      }
    }

    return sendSuccess(c, {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      emailVerified: user.emailVerified,
      groupId,
      role,
    });
  })
);

// POST /auth/sync - Sync user profile with Firestore (create if not exists)
authRoutes.post(
  '/sync',
  authMiddleware,
  asyncHandler(async (c) => {
    const user = c.get('user');
    const uid = user.uid;

    const db = getAdminDb();
    const userRef = db.collection('users').doc(uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      // Create user document
      await userRef.set({
        uid,
        displayName: user.displayName || 'Unknown',
        email: user.email,
        photoURL: null,
        createdAt: new Date(),
        lastLoginAt: new Date(),
        groupId: null,
      });
    } else {
      // Update last login
      await userRef.update({
        lastLoginAt: new Date(),
        displayName: user.displayName || userDoc.data()?.displayName,
      });
    }

    // Check if user has a group
    const updatedDoc = await userRef.get();
    const userData = updatedDoc.data();

    return sendSuccess(c, {
      uid,
      groupId: userData?.groupId || null,
      isNewUser: !userDoc.exists,
    });
  })
);

// DELETE /auth/account - Delete user account (requires password re-auth in practice)
authRoutes.delete(
  '/account',
  authMiddleware,
  asyncHandler(async (c) => {
    const uid = getCurrentUid(c);

    const auth = getAdminAuth();
    const db = getAdminDb();

    // Delete from Firebase Auth
    await auth.deleteUser(uid);

    // Delete user document from Firestore
    await db.collection('users').doc(uid).delete();

    // Note: Group membership and photos are NOT deleted - they remain for other members
    // Admin would need to manually clean up if desired

    return sendSuccess(c, { message: 'Account deleted successfully' });
  })
);

// GET /auth/profile - Get current user profile
authRoutes.get(
  '/profile',
  authMiddleware,
  asyncHandler(async (c) => {
    const user = c.get('user');
    const uid = user.uid;

    const db = getAdminDb();
    const userDoc = await db.collection('users').doc(uid).get();

    if (!userDoc.exists) {
      throw new NotFoundError('User profile');
    }

    const userData = userDoc.data()!;

    return sendSuccess(c, {
      uid: userData.uid,
      displayName: userData.displayName,
      email: userData.email,
      photoURL: userData.photoURL,
      createdAt: userData.createdAt?.toDate?.() || userData.createdAt,
      lastLoginAt: userData.lastLoginAt?.toDate?.() || userData.lastLoginAt,
      groupId: userData.groupId,
    });
  })
);

// PATCH /auth/profile - Update user profile
authRoutes.patch(
  '/profile',
  authMiddleware,
  asyncHandler(async (c) => {
    const uid = getCurrentUid(c);
    const { displayName, photoURL } = validateBody(z.object({
      displayName: z.string().min(1).max(100).optional(),
      photoURL: z.string().url().optional().nullable(),
    }), await c.req.json());

    const db = getAdminDb();
    const userRef = db.collection('users').doc(uid);

    const updates: Record<string, any> = {};
    if (displayName !== undefined) updates.displayName = displayName;
    if (photoURL !== undefined) updates.photoURL = photoURL;

    if (Object.keys(updates).length > 0) {
      await userRef.update(updates);
    }

    const updatedDoc = await userRef.get();
    return sendSuccess(c, updatedDoc.data());
  })
);

export { authRoutes };
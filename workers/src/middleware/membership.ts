// Membership Middleware - Verifies Group Membership

import type { Context, Next } from 'hono';
import { getAdminDb } from '../auth/firebaseAdmin';
import { AuthorizationError, NotFoundError } from '../utils/errors';
import { getCurrentUid } from './auth';

// User roles
export type UserRole = 'ADMIN' | 'MEMBER';
export type MembershipStatus = 'ACTIVE' | 'PENDING' | 'REMOVED';

// Extend Hono context with membership info
declare module 'hono' {
  interface ContextVariableMap {
    membership: {
      groupId: string;
      uid: string;
      role: UserRole;
      status: MembershipStatus;
      joinedAt: Date;
      invitedBy?: string;
    };
    group: {
      groupId: string;
      groupName: string;
      adminUid: string;
      memberCount: number;
      photoCount: number;
      storageUsageBytes: number;
      createdAt: Date;
      settings: {
        maxMembers: number;
        allowMemberInvites: boolean;
        allowMemberAlbums: boolean;
      };
    };
  }
}

interface MembershipDoc {
  uid: string;
  role: UserRole;
  status: MembershipStatus;
  joinedAt: FirebaseFirestore.Timestamp;
  invitedBy?: string;
}

interface GroupDoc {
  groupId: string;
  groupName: string;
  adminUid: string;
  memberCount: number;
  photoCount: number;
  storageUsageBytes: number;
  createdAt: FirebaseFirestore.Timestamp;
  settings: {
    maxMembers: number;
    allowMemberInvites: boolean;
    allowMemberAlbums: boolean;
  };
}

// Middleware to verify group membership and attach to context
export async function membershipMiddleware(c: Context, next: Next) {
  const groupId = c.req.param('groupId');
  const uid = getCurrentUid(c);

  if (!groupId) {
    throw new AuthorizationError('Group ID required');
  }

  const db = getAdminDb();

  try {
    // Get membership document
    const membershipRef = db.collection('groups').doc(groupId).collection('members').doc(uid);
    const membershipSnap = await membershipRef.get();

    if (!membershipSnap.exists) {
      throw new AuthorizationError('You are not a member of this group');
    }

    const membershipData = membershipSnap.data() as MembershipDoc;

    if (membershipData.status !== 'ACTIVE') {
      throw new AuthorizationError(`Your membership status is ${membershipData.status}`);
    }

    // Get group document
    const groupRef = db.collection('groups').doc(groupId);
    const groupSnap = await groupRef.get();

    if (!groupSnap.exists) {
      throw new NotFoundError('Group', groupId);
    }

    const groupData = groupSnap.data() as GroupDoc;

    // Attach to context
    c.set('membership', {
      groupId,
      uid: membershipData.uid,
      role: membershipData.role,
      status: membershipData.status,
      joinedAt: membershipData.joinedAt.toDate(),
      invitedBy: membershipData.invitedBy,
    });

    c.set('group', {
      groupId: groupData.groupId,
      groupName: groupData.groupName,
      adminUid: groupData.adminUid,
      memberCount: groupData.memberCount,
      photoCount: groupData.photoCount,
      storageUsageBytes: groupData.storageUsageBytes,
      createdAt: groupData.createdAt.toDate(),
      settings: groupData.settings,
    });

    await next();
  } catch (error) {
    if (error instanceof AuthorizationError || error instanceof NotFoundError) {
      throw error;
    }
    console.error('[Membership Middleware] Error:', error);
    throw new AuthorizationError('Failed to verify membership');
  }
}

// Middleware to verify admin role
export async function adminMiddleware(c: Context, next: Next) {
  const membership = c.get('membership');

  if (!membership) {
    throw new AuthorizationError('Membership not verified');
  }

  if (membership.role !== 'ADMIN') {
    throw new AuthorizationError('Admin privileges required');
  }

  await next();
}

// Middleware to verify member can manage photo (owner or admin)
export async function photoOwnerOrAdminMiddleware(c: Context, next: Next) {
  const membership = c.get('membership');
  const photoId = c.req.param('photoId');

  if (!membership) {
    throw new AuthorizationError('Membership not verified');
  }

  // Admin can manage any photo
  if (membership.role === 'ADMIN') {
    return next();
  }

  // For non-admins, check if they own the photo
  // This requires fetching the photo - we'll do it in the route handler
  // but we can attach the requirement here
  c.set('requirePhotoOwnership', true);
  c.set('photoId', photoId || '');

  await next();
}

// Helper to check if user is admin
export function isAdmin(c: Context): boolean {
  const membership = c.get('membership');
  return membership?.role === 'ADMIN';
}

// Helper to check if user owns resource
export function isOwner(c: Context, resourceUid: string): boolean {
  const uid = getCurrentUid(c);
  return uid === resourceUid;
}

// Helper to get membership from context
export function getMembership(c: Context) {
  return c.get('membership');
}

// Helper to get group from context
export function getGroup(c: Context) {
  return c.get('group');
}
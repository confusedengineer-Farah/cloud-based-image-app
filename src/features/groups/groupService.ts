// Group Service - High-level group operations combining Firebase and Cloudflare

import { authService } from '../authentication/authService';
import { CloudflareAPI } from '../../services/cloudflare/apiClient';
import {
  createGroup,
  getGroup,
  getMembers,
  addMember,
  removeMember,
  createInvitation,
  getInvitations,
  acceptInvitation,
  revokeInvitation,
  checkPendingInvitation,
  updateMemberRole,
  getUserDocument,
} from '../../services/firebase/firestore';
import { Group, Member, Invitation, CreateGroupRequest, CreateInvitationRequest, UserRole } from '@/types';

class GroupService {
  // Create a new group (first user becomes admin)
  async createGroup(groupName: string): Promise<{ groupId: string; groupName: string }> {
    const user = authService.getCurrentUser();
    if (!user) throw new Error('Not authenticated');

    // Create group in Firestore
    const groupId = await createGroup(user.uid, groupName);

    // Also create via Cloudflare API for any backend setup
    const token = await authService.getIdToken(true);
    if (token) {
      try {
        await CloudflareAPI.createGroup(token, groupName);
      } catch (error) {
        console.warn('Cloudflare group creation failed:', error);
        // Don't throw - Firestore is source of truth
      }
    }

    return { groupId, groupName };
  }

  // Get group info
  async getGroup(groupId: string) {
    return getGroup(groupId);
  }

  // Get all members of a group
  async getMembers(groupId: string): Promise<Member[]> {
    return getMembers(groupId);
  }

  // Invite a member (admin only)
  async inviteMember(groupId: string, email: string): Promise<{ invitationId: string; token: string; expiresAt: Date }> {
    const user = authService.getCurrentUser();
    if (!user) throw new Error('Not authenticated');

    // Check if invitation already exists
    const exists = await checkPendingInvitation(groupId, email);
    if (exists) {
      throw new Error('An invitation for this email is already pending');
    }

    // Create invitation in Firestore
    const invitation = await createInvitation(groupId, email, user.uid);

    // Also notify Cloudflare API
    const token = await authService.getIdToken(true);
    if (token) {
      try {
        await CloudflareAPI.createInvitation(token, groupId, email);
      } catch (error) {
        console.warn('Cloudflare invitation creation failed:', error);
      }
    }

    return invitation;
  }

  // Get all invitations for a group (admin only)
  async getInvitations(groupId: string): Promise<Invitation[]> {
    return getInvitations(groupId);
  }

  // Accept an invitation
  async acceptInvitation(token: string): Promise<{ groupId: string; role: UserRole } | null> {
    const user = authService.getCurrentUser();
    if (!user) throw new Error('Not authenticated');

    // We need to find which group this invitation belongs to
    // For now, we'll need the groupId from the invitation lookup
    // This is a limitation - we should enhance the API to accept token only

    // Use Cloudflare API which can look up by token
    const authToken = await authService.getIdToken(true);
    if (!authToken) throw new Error('Not authenticated');

    try {
      const result = await CloudflareAPI.acceptInvitation(authToken, token);
      return {
        groupId: result.groupId,
        role: result.role as UserRole,
      };
    } catch (error) {
      console.error('Failed to accept invitation:', error);
      throw error;
    }
  }

  // Revoke an invitation (admin only)
  async revokeInvitation(groupId: string, invitationId: string): Promise<void> {
    const token = await authService.getIdToken(true);
    if (!token) throw new Error('Not authenticated');

    await revokeInvitation(groupId, invitationId);

    try {
      await CloudflareAPI.revokeInvitation(token, groupId, invitationId);
    } catch (error) {
      console.warn('Cloudflare revoke failed:', error);
    }
  }

  // Remove a member (admin only)
  async removeMember(groupId: string, uid: string): Promise<void> {
    const token = await authService.getIdToken(true);
    if (!token) throw new Error('Not authenticated');

    await removeMember(groupId, uid);

    try {
      await CloudflareAPI.removeMember(token, groupId, uid);
    } catch (error) {
      console.warn('Cloudflare remove member failed:', error);
    }
  }

  // Update member role (admin only)
  async updateMemberRole(groupId: string, uid: string, role: UserRole): Promise<void> {
    const token = await authService.getIdToken(true);
    if (!token) throw new Error('Not authenticated');

    await updateMemberRole(groupId, uid, role);
  }

  // Get current user's group ID
  async getCurrentUserGroupId(): Promise<string | null> {
    const user = authService.getCurrentUser();
    if (!user) return null;

    const userDoc = await getUserDocument(user.uid);
    return userDoc?.groupId || null;
  }
}

export const groupService = new GroupService();
// Group Hooks - React hooks for group management

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../authentication/authService';
import { groupService } from './groupService';
import { Group, Member, Invitation, UserRole } from '@/types';

interface UseGroupReturn {
  group: Group | null;
  loading: boolean;
  error: string | null;
  createGroup: (groupName: string) => Promise<{ groupId: string; groupName: string }>;
  refreshGroup: () => Promise<void>;
}

export const useGroup = (groupId?: string): UseGroupReturn => {
  const { user, getIdToken } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGroup = useCallback(async (id: string) => {
    try {
      setLoading(true);
      const groupData = await groupService.getGroup(id);
      setGroup(groupData);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load group');
      setGroup(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const createGroup = useCallback(async (groupName: string) => {
    try {
      setLoading(true);
      setError(null);
      const result = await groupService.createGroup(groupName);
      const groupData = await groupService.getGroup(result.groupId);
      setGroup(groupData);
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to create group');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshGroup = useCallback(async () => {
    if (groupId) {
      await fetchGroup(groupId);
    }
  }, [groupId, fetchGroup]);

  // Load group on mount or when groupId changes
  useEffect(() => {
    if (groupId) {
      fetchGroup(groupId);
    } else {
      // Try to get user's group
      groupService.getCurrentUserGroupId().then(userGroupId => {
        if (userGroupId) {
          fetchGroup(userGroupId);
        } else {
          setLoading(false);
        }
      });
    }
  }, [groupId, fetchGroup]);

  return {
    group,
    loading,
    error,
    createGroup,
    refreshGroup,
  };
};

// Hook for group members
interface UseMembersReturn {
  members: Member[];
  loading: boolean;
  error: string | null;
  inviteMember: (email: string) => Promise<{ invitationId: string; token: string; expiresAt: Date }>;
  removeMember: (uid: string) => Promise<void>;
  updateMemberRole: (uid: string, role: UserRole) => Promise<void>;
  refreshMembers: () => Promise<void>;
}

export const useMembers = (groupId?: string): UseMembersReturn => {
  const { getIdToken } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMembers = useCallback(async () => {
    if (!groupId) return;
    try {
      setLoading(true);
      const membersData = await groupService.getMembers(groupId);
      setMembers(membersData);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  const inviteMember = useCallback(async (email: string) => {
    if (!groupId) throw new Error('No group ID');
    try {
      setError(null);
      const result = await groupService.inviteMember(groupId, email);
      await fetchMembers();
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to invite member');
      throw err;
    }
  }, [groupId, fetchMembers]);

  const removeMember = useCallback(async (uid: string) => {
    if (!groupId) throw new Error('No group ID');
    try {
      setError(null);
      await groupService.removeMember(groupId, uid);
      await fetchMembers();
    } catch (err: any) {
      setError(err.message || 'Failed to remove member');
      throw err;
    }
  }, [groupId, fetchMembers]);

  const updateMemberRole = useCallback(async (uid: string, role: UserRole) => {
    if (!groupId) throw new Error('No group ID');
    try {
      setError(null);
      await groupService.updateMemberRole(groupId, uid, role);
      await fetchMembers();
    } catch (err: any) {
      setError(err.message || 'Failed to update member role');
      throw err;
    }
  }, [groupId, fetchMembers]);

  const refreshMembers = useCallback(async () => {
    await fetchMembers();
  }, [fetchMembers]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  return {
    members,
    loading,
    error,
    inviteMember,
    removeMember,
    updateMemberRole,
    refreshMembers,
  };
};

// Hook for invitations
interface UseInvitationsReturn {
  invitations: Invitation[];
  loading: boolean;
  error: string | null;
  createInvitation: (email: string) => Promise<{ invitationId: string; token: string; expiresAt: Date }>;
  revokeInvitation: (invitationId: string) => Promise<void>;
  refreshInvitations: () => Promise<void>;
}

export const useInvitations = (groupId?: string): UseInvitationsReturn => {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchInvitations = useCallback(async () => {
    if (!groupId) return;
    try {
      setLoading(true);
      const invitationsData = await groupService.getInvitations(groupId);
      setInvitations(invitationsData);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load invitations');
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  const createInvitation = useCallback(async (email: string) => {
    if (!groupId) throw new Error('No group ID');
    try {
      setError(null);
      const result = await groupService.inviteMember(groupId, email);
      await fetchInvitations();
      return result;
    } catch (err: any) {
      setError(err.message || 'Failed to create invitation');
      throw err;
    }
  }, [groupId, fetchInvitations]);

  const revokeInvitation = useCallback(async (invitationId: string) => {
    if (!groupId) throw new Error('No group ID');
    try {
      setError(null);
      await groupService.revokeInvitation(groupId, invitationId);
      await fetchInvitations();
    } catch (err: any) {
      setError(err.message || 'Failed to revoke invitation');
      throw err;
    }
  }, [groupId, fetchInvitations]);

  const refreshInvitations = useCallback(async () => {
    await fetchInvitations();
  }, [fetchInvitations]);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  return {
    invitations,
    loading,
    error,
    createInvitation,
    revokeInvitation,
    refreshInvitations,
  };
};
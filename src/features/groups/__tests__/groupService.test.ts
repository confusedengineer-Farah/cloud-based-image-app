// Group Service Tests

import { groupService } from '../groupService';
import { authService } from '../../authentication/authService';

// Mock dependencies
jest.mock('../../authentication/authService', () => ({
  authService: {
    getCurrentUser: jest.fn(),
    getIdToken: jest.fn(),
  },
}));

jest.mock('../../services/firebase/firestore', () => ({
  createGroup: jest.fn(() => Promise.resolve('group-123')),
  getGroup: jest.fn(() => Promise.resolve({ groupId: 'group-123', groupName: 'Test Group' })),
  getMembers: jest.fn(() => Promise.resolve([])),
  addMember: jest.fn(() => Promise.resolve()),
  removeMember: jest.fn(() => Promise.resolve()),
  createInvitation: jest.fn(() => Promise.resolve({ invitationId: 'inv-123', token: 'token-123', expiresAt: new Date() })),
  getInvitations: jest.fn(() => Promise.resolve([])),
  acceptInvitation: jest.fn(() => Promise.resolve({ groupId: 'group-123', role: 'MEMBER' })),
  revokeInvitation: jest.fn(() => Promise.resolve()),
  updateMemberRole: jest.fn(() => Promise.resolve()),
  getUserDocument: jest.fn(() => Promise.resolve({ groupId: 'group-123' })),
}));

jest.mock('../../services/cloudflare/apiClient', () => ({
  CloudflareAPI: {
    createGroup: jest.fn(() => Promise.resolve({ groupId: 'group-123', groupName: 'Test Group' })),
    createInvitation: jest.fn(() => Promise.resolve({ invitationId: 'inv-123', token: 'token-123', expiresAt: new Date().toISOString() })),
    revokeInvitation: jest.fn(() => Promise.resolve()),
    removeMember: jest.fn(() => Promise.resolve()),
    acceptInvitation: jest.fn(() => Promise.resolve({ groupId: 'group-123', role: 'MEMBER' })),
  },
}));

describe('GroupService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates group when authenticated', async () => {
    const mockUser = { uid: 'user-123' };
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(mockUser);
    require('../../authentication/authService').authService.getIdToken.mockResolvedValue('token-123');

    const result = await groupService.createGroup('Test Group');
    expect(result).toEqual({ groupId: 'group-123', groupName: 'Test Group' });
  });

  it('throws when not authenticated', async () => {
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(null);

    await expect(groupService.createGroup('Test Group')).rejects.toThrow('Not authenticated');
  });

  it('gets group info', async () => {
    const group = await groupService.getGroup('group-123');
    expect(group).toEqual({ groupId: 'group-123', groupName: 'Test Group' });
  });

  it('gets members', async () => {
    const members = await groupService.getMembers('group-123');
    expect(members).toEqual([]);
  });

  it('invites member when authenticated', async () => {
    const mockUser = { uid: 'user-123' };
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(mockUser);
    require('../../authentication/authService').authService.getIdToken.mockResolvedValue('token-123');

    const result = await groupService.inviteMember('group-123', 'friend@example.com');
    expect(result).toEqual({ invitationId: 'inv-123', token: 'token-123', expiresAt: expect.any(Date) });
  });

  it('throws when inviting without authentication', async () => {
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(null);

    await expect(groupService.inviteMember('group-123', 'friend@example.com')).rejects.toThrow('Not authenticated');
  });

  it('gets invitations', async () => {
    const invitations = await groupService.getInvitations('group-123');
    expect(invitations).toEqual([]);
  });

  it('accepts invitation', async () => {
    const mockUser = { uid: 'user-123' };
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(mockUser);
    require('../../authentication/authService').authService.getIdToken.mockResolvedValue('token-123');

    const result = await groupService.acceptInvitation('invitation-token');
    expect(result).toEqual({ groupId: 'group-123', role: 'MEMBER' });
  });

  it('revokes invitation', async () => {
    require('../../authentication/authService').authService.getIdToken.mockResolvedValue('token-123');

    await groupService.revokeInvitation('group-123', 'inv-123');
    expect(require('../../services/firebase/firestore').revokeInvitation).toHaveBeenCalledWith('group-123', 'inv-123');
  });

  it('removes member', async () => {
    require('../../authentication/authService').authService.getIdToken.mockResolvedValue('token-123');

    await groupService.removeMember('group-123', 'user-456');
    expect(require('../../services/firebase/firestore').removeMember).toHaveBeenCalledWith('group-123', 'user-456');
  });

  it('updates member role', async () => {
    require('../../authentication/authService').authService.getIdToken.mockResolvedValue('token-123');

    await groupService.updateMemberRole('group-123', 'user-456', 'ADMIN');
    expect(require('../../services/firebase/firestore').updateMemberRole).toHaveBeenCalledWith('group-123', 'user-456', 'ADMIN');
  });

  it('gets current user group ID', async () => {
    const mockUser = { uid: 'user-123' };
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(mockUser);
    require('../../services/firebase/firestore').getUserDocument.mockResolvedValue({ groupId: 'group-123' });

    const groupId = await groupService.getCurrentUserGroupId();
    expect(groupId).toBe('group-123');
  });

  it('returns null for current user group ID when no user', async () => {
    require('../../authentication/authService').authService.getCurrentUser.mockReturnValue(null);

    const groupId = await groupService.getCurrentUserGroupId();
    expect(groupId).toBeNull();
  });
});
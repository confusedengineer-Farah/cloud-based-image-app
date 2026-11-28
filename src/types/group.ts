// Group & Membership Types

export type UserRole = 'ADMIN' | 'MEMBER';
export type MembershipStatus = 'ACTIVE' | 'PENDING' | 'REMOVED';

export interface Group {
  groupId: string;
  groupName: string;
  adminUid: string;
  memberCount: number;
  photoCount: number;
  storageUsageBytes: number;
  createdAt: Date | string; // Firestore Timestamp
  settings?: GroupSettings;
}

export interface GroupSettings {
  maxMembers: number;
  allowMemberInvites: boolean;
  allowMemberAlbums: boolean;
}

export interface Member {
  uid: string;
  role: UserRole;
  joinedAt: Date | string;
  status: MembershipStatus;
  invitedBy?: string;
  displayName?: string;
  email?: string;
  photoURL?: string;
}

export interface Invitation {
  invitationId: string;
  email: string;
  tokenHash: string; // Hashed token for security
  invitedBy: string;
  role: UserRole;
  createdAt: Date | string;
  expiresAt: Date | string;
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED';
  acceptedAt?: Date | string;
  acceptedByUid?: string;
}

// For client-side invitation (includes plain token for sharing)
export interface ClientInvitation extends Omit<Invitation, 'tokenHash'> {
  token: string; // Plain token for the invite link
}

export interface CreateGroupRequest {
  groupName: string;
}

export interface CreateGroupResponse {
  groupId: string;
  groupName: string;
}

export interface CreateInvitationRequest {
  email: string;
}

export interface CreateInvitationResponse {
  invitationId: string;
  token: string;
  expiresAt: string;
}

export interface AcceptInvitationResponse {
  groupId: string;
  role: UserRole;
}

export interface GroupWithMembers extends Group {
  members: Member[];
}
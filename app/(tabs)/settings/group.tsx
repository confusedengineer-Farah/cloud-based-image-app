// Group Settings Screen - View and manage group info

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useGroup, useMembers, useInvitations } from '@/features/groups/useGroup';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import Avatar from '@/components/common/Avatar';
import { Member, UserRole } from '@/types';

export default function GroupSettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;

  const { group, loading: groupLoading, error: groupError, refreshGroup } = useGroup();
  const { members, loading: membersLoading, inviteMember, removeMember, refreshMembers } = useMembers(group?.groupId);
  const { invitations, loading: invitationsLoading, createInvitation, revokeInvitation, refreshInvitations } = useInvitations(group?.groupId);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);

  const currentUser = members.find(m => m.uid === group?.adminUid); // Placeholder - should come from auth
  const isAdmin = currentUser?.role === 'ADMIN';

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviteLoading(true);
    try {
      const result = await createInvitation(inviteEmail.trim().toLowerCase());
      Alert.alert(
        'Invitation Created',
        `Invitation sent to ${inviteEmail}. Share this link: ${result.token}`,
        [{ text: 'OK' }]
      );
      setInviteEmail('');
      setShowInviteModal(false);
    } catch (err: any) {
      Alert.alert('Error', err.message);
    } finally {
      setInviteLoading(false);
    }
  };

  const handleRemoveMember = (member: Member) => {
    if (member.uid === group?.adminUid) {
      Alert.alert('Cannot Remove Admin', 'The group admin cannot be removed.');
      return;
    }
    Alert.alert(
      'Remove Member',
      `Remove ${member.displayName || member.email || 'this member'} from the group?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMember(member.uid);
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  const handleRevokeInvitation = async (invitationId: string) => {
    Alert.alert(
      'Revoke Invitation',
      'This will cancel the invitation. The link will no longer work.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            try {
              await revokeInvitation(invitationId);
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  if (groupLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Loading group...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.emptyTitle]}>No Group Found</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.emptyMessage]}>
            You haven't joined a group yet. Create one or accept an invitation.
          </Text>
          <Button title="Create Group" variant="primary" onPress={() => router.push('/settings/create-group')} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
      <View style={styles.content}>
        {/* Group Info */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>Group Info</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Name</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{group.groupName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Members</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{group.memberCount} / 5</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Photos</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>{group.photoCount}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Storage</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>
                {(group.storageUsageBytes / (1024 * 1024)).toFixed(1)} MB
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.infoLabel]}>Created</Text>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.infoValue]}>
                {new Date(group.createdAt).toLocaleDateString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Members */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>Members</Text>
            {isAdmin && (
              <TouchableOpacity onPress={() => setShowInviteModal(true)}>
                <Text style={[{ color: colors.primary(theme) }, styles.addButton]}>Invite</Text>
              </TouchableOpacity>
            )}
          </View>

          {membersLoading ? (
            <View style={styles.loadingCenter}>
              <Text style={[{ color: colors.textSecondary(theme) }]}>Loading members...</Text>
            </View>
          ) : (
            <View style={styles.memberList}>
              {members.map(member => (
                <View key={member.uid} style={styles.memberRow}>
                  <Avatar
                    name={member.displayName || 'Unknown'}
                    source={member.photoURL ? { uri: member.photoURL } : undefined}
                    size="md"
                  />
                  <View style={styles.memberInfo}>
                    <Text style={[{ color: colors.textPrimary(theme) }, styles.memberName]}>
                      {member.displayName || member.email || 'Unknown'}
                      {member.uid === group.adminUid && (
                        <Text style={[{ color: colors.primary(theme) }, styles.adminBadge]}>Admin</Text>
                      )}
                    </Text>
                    <Text style={[{ color: colors.textTertiary(theme) }, styles.memberRole]}>
                      {member.role} • Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  {isAdmin && member.uid !== group.adminUid && (
                    <TouchableOpacity
                      onPress={() => handleRemoveMember(member)}
                      style={styles.removeButton}
                    >
                      <Text style={[{ color: colors.error(theme) }]}>Remove</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Pending Invitations */}
        {isAdmin && invitations.length > 0 && (
          <View style={styles.section}>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>
              Pending Invitations ({invitations.filter(i => i.status === 'PENDING').length})
            </Text>
            <View style={styles.invitationList}>
              {invitations
                .filter(i => i.status === 'PENDING')
                .map(inv => (
                  <View key={inv.invitationId} style={styles.invitationRow}>
                    <View style={styles.invitationInfo}>
                      <Text style={[{ color: colors.textPrimary(theme) }, styles.invitationEmail]}>
                        {inv.email}
                      </Text>
                      <Text style={[{ color: colors.textTertiary(theme) }, styles.invitationMeta]}>
                        Expires {new Date(inv.expiresAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleRevokeInvitation(inv.invitationId)}
                      style={styles.revokeButton}
                    >
                      <Text style={[{ color: colors.error(theme) }]}>Revoke</Text>
                    </TouchableOpacity>
                  </View>
                ))}
            </View>
          </View>
        )}

        {/* Danger Zone */}
        {isAdmin && (
          <View style={[styles.section, styles.dangerSection]}>
            <Text style={[{ color: colors.error(theme) }, styles.sectionTitle]}>Danger Zone</Text>
            <Button
              title="Delete Group"
              variant="danger"
              fullWidth
              onPress={() => Alert.alert('Not Implemented', 'Group deletion coming soon')}
            />
          </View>
        )}
      </View>

      {/* Invite Modal */}
      <Modal
        visible={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invite Member"
        size="sm"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Enter the email address of the friend you want to invite. They'll receive a link to join the group.
          </Text>
          <Input
            label="Email"
            placeholder="friend@example.com"
            value={inviteEmail}
            onChangeText={setInviteEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            testID="invite-email"
          />
          <View style={styles.modalActions}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowInviteModal(false)} />
            <Button
              title="Send Invitation"
              variant="primary"
              loading={inviteLoading}
              onPress={handleInvite}
              disabled={!inviteEmail.trim() || inviteLoading}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.screenPaddingHorizontal,
    paddingVertical: Spacing.md,
    gap: Spacing.xl,
  },
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  emptyTitle: {
    ...Typography.styles.h2,
    textAlign: 'center',
  },
  emptyMessage: {
    ...Typography.styles.body,
    textAlign: 'center',
    maxWidth: 280,
  },
  section: {
    gap: Spacing.md,
  },
  dangerSection: {
    borderTopWidth: 1,
    borderTopColor: '#FFE0E0',
    paddingTop: Spacing.lg,
    marginTop: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...Typography.styles.h4,
  },
  addButton: {
    ...Typography.styles.button,
    textDecorationLine: 'underline',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: Spacing.md,
    gap: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  infoLabel: {
    ...Typography.styles.body,
  },
  infoValue: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  memberList: {
    gap: Spacing.sm,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    ...Typography.styles.body,
    fontWeight: '500',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  adminBadge: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  memberRole: {
    ...Typography.styles.caption,
  },
  removeButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  invitationList: {
    gap: Spacing.sm,
  },
  invitationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: '#FFF8F0',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE0CC',
  },
  invitationInfo: {
    gap: 2,
  },
  invitationEmail: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  invitationMeta: {
    ...Typography.styles.caption,
  },
  revokeButton: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  modalContent: {
    gap: Spacing.md,
  },
  modalText: {
    ...Typography.styles.bodySmall,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
});
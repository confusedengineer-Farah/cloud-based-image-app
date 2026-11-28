// Account Settings Screen

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useAuth } from '@/features/authentication/authService';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import Avatar from '@/components/common/Avatar';
import { useToast } from '@/components/common/Toast';

export default function AccountSettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { user, updateDisplayName, signOut, sendVerificationEmail, isEmailVerified } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [showNameModal, setShowNameModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [updatingName, setUpdatingName] = useState(false);

  const handleUpdateName = async () => {
    if (!displayName.trim()) {
      Alert.alert('Missing Name', 'Please enter a display name');
      return;
    }
    if (displayName.trim().length < 2) {
      Alert.alert('Invalid Name', 'Display name must be at least 2 characters');
      return;
    }
    if (displayName.trim().length > 30) {
      Alert.alert('Invalid Name', 'Display name must be 30 characters or less');
      return;
    }

    setUpdatingName(true);
    try {
      await updateDisplayName(displayName.trim());
      showToast('Display name updated', 'success');
      setShowNameModal(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update name');
    } finally {
      setUpdatingName(false);
    }
  };

  const handleSendVerification = async () => {
    try {
      await sendVerificationEmail();
      showToast('Verification email sent', 'success');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send verification email');
    }
  };

  const handleDeleteAccount = async () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all your data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // TODO: Implement account deletion
              Alert.alert('Not Implemented', 'Account deletion coming soon');
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoiding}
        keyboardVerticalOffset={0}
      >
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
              hitSlop={{ top: 20, left: 20, right: 20, bottom: 20 }}
              accessibilityLabel="Go back"
            >
              <Text style={[{ color: colors.textPrimary(theme) }, styles.backButtonText]}>←</Text>
            </TouchableOpacity>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.headerTitle]}>Account</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Profile Section */}
          <View style={styles.section}>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Profile</Text>
            <View style={styles.profileCard}>
              <View style={styles.profileRow}>
                <Avatar
                  name={user?.displayName || 'User'}
                  source={user?.photoURL ? { uri: user.photoURL } : undefined}
                  size="xl"
                />
                <View style={styles.profileInfo}>
                  <Text style={[{ color: colors.textPrimary(theme) }, styles.profileName]}>
                    {user?.displayName || 'Unknown'}
                  </Text>
                  <Text style={[{ color: colors.textSecondary(theme) }, styles.profileEmail]}>
                    {user?.email || 'No email'}
                  </Text>
                  <TouchableOpacity
                    style={styles.editNameButton}
                    onPress={() => setShowNameModal(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={[{ color: colors.primary(theme) }, styles.editNameText]}>Edit Name</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>

          {/* Email Verification */}
          {!isEmailVerified && user?.email && (
            <View style={styles.section}>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Email</Text>
              <View style={styles.infoCard}>
                <View style={styles.infoRow}>
                  <View style={styles.infoContent}>
                    <Text style={[{ color: colors.textPrimary(theme) }, styles.infoTitle]}>Verify Email</Text>
                    <Text style={[{ color: colors.textSecondary(theme) }, styles.infoDescription]}>
                      Your email {user.email} hasn't been verified yet.
                    </Text>
                  </View>
                  <Button
                    title="Send Verification"
                    variant="outline"
                    size="sm"
                    onPress={handleSendVerification}
                  />
                </View>
              </View>
            </View>
          )}

          {/* Account Actions */}
          <View style={styles.section}>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Account</Text>
            <View style={styles.actionList}>
              <TouchableOpacity
                style={styles.actionItem}
                onPress={() => Alert.alert('Not Implemented', 'Change password coming soon')}
                activeOpacity={0.8}
              >
                <Text style={[{ color: colors.textPrimary(theme) }, styles.actionText]}>Change Password</Text>
                <Text style={[{ color: colors.textTertiary(theme) }, styles.actionChevron]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionItem}
                onPress={() => Alert.alert('Not Implemented', 'Linked accounts coming soon')}
                activeOpacity={0.8}
              >
                <Text style={[{ color: colors.textPrimary(theme) }, styles.actionText]}>Linked Accounts</Text>
                <Text style={[{ color: colors.textTertiary(theme) }, styles.actionChevron]}>›</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Danger Zone */}
          <View style={[styles.section, styles.dangerSection]}>
            <Text style={[{ color: colors.error(theme) }, styles.sectionTitle]}>Danger Zone</Text>
            <View style={styles.actionList}>
              <TouchableOpacity
                style={styles.actionItem}
                onPress={() => setShowDeleteModal(true)}
                activeOpacity={0.8}
              >
                <Text style={[{ color: colors.error(theme) }, styles.actionText]}>Delete Account</Text>
                <Text style={[{ color: colors.textTertiary(theme) }, styles.actionChevron]}>›</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Edit Name Modal */}
      <Modal
        visible={showNameModal}
        onClose={() => setShowNameModal(false)}
        title="Edit Display Name"
        size="sm"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Your display name is shown to other group members.
          </Text>
          <Input
            label="Display Name"
            placeholder="Your name"
            value={displayName}
            onChangeText={setDisplayName}
            autoCapitalize="words"
            maxLength={30}
            testID="edit-display-name"
            autoFocus
          />
          <View style={styles.modalActions}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowNameModal(false)} />
            <Button
              title="Save"
              variant="primary"
              loading={updatingName}
              onPress={handleUpdateName}
              disabled={!displayName.trim() || updatingName}
            />
          </View>
        </View>
      </Modal>

      {/* Delete Account Confirmation Modal */}
      <Modal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Account"
        size="sm"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.error(theme) }, styles.modalWarningText]}>
            ⚠️ This action is irreversible. All your photos, groups, and data will be permanently deleted.
          </Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Are you absolutely sure you want to delete your account?
          </Text>
          <View style={styles.modalActions}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowDeleteModal(false)} />
            <Button
              title="Delete Account"
              variant="danger"
              onPress={handleDeleteAccount}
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
  keyboardAvoiding: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.screenPaddingHorizontal,
    paddingVertical: Spacing.md,
    gap: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  backButton: {
    padding: Spacing.xs,
  },
  backButtonText: {
    fontSize: 24,
    lineHeight: 24,
  },
  headerTitle: {
    ...Typography.styles.h2,
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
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
  sectionLabel: {
    ...Typography.styles.overline,
    marginLeft: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.styles.h4,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    ...Typography.styles.h3,
  },
  profileEmail: {
    ...Typography.styles.body,
  },
  editNameButton: {
    marginTop: Spacing.xs,
  },
  editNameText: {
    ...Typography.styles.button,
    textDecorationLine: 'underline',
  },
  infoCard: {
    backgroundColor: '#FFF8F5',
    borderRadius: 12,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: '#FFE0CC',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  infoContent: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...Typography.styles.body,
    fontWeight: '600',
  },
  infoDescription: {
    ...Typography.styles.bodySmall,
  },
  actionList: {
    gap: Spacing.xs,
  },
  actionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#E8E5E1',
  },
  actionText: {
    ...Typography.styles.body,
  },
  actionChevron: {
    fontSize: 20,
    fontWeight: '300',
  },
  modalContent: {
    gap: Spacing.md,
  },
  modalText: {
    ...Typography.styles.bodySmall,
    lineHeight: 20,
  },
  modalWarningText: {
    ...Typography.styles.bodySmall,
    lineHeight: 20,
    fontWeight: '500',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
});
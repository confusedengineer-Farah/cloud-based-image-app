// Settings Screen - Main settings with navigation to sub-screens

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useAuth } from '@/features/authentication/authService';
import { useGroup } from '@/features/groups/useGroup';
import Button from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import Avatar from '@/components/common/Avatar';

export default function SettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { user, signOut, getIdToken } = useAuth();
  const { group, loading: groupLoading } = useGroup();

  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/(auth)/welcome');
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  // Create styles inside component to access theme/colors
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
    section: {
      gap: Spacing.xs,
    },
    sectionLabel: {
      ...Typography.styles.overline,
      marginLeft: Spacing.xs,
    },
    profileRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      padding: Spacing.md,
      backgroundColor: colors.surface(theme),
      borderRadius: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
    },
    profileInfo: {
      flex: 1,
      gap: 2,
    },
    profileName: {
      ...Typography.styles.h4,
    },
    profileEmail: {
      ...Typography.styles.bodySmall,
    },
    profileGroup: {
      ...Typography.styles.caption,
      fontWeight: '500',
    },
    navItem: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: Spacing.md,
      paddingHorizontal: Spacing.md,
      backgroundColor: colors.surface(theme),
      borderRadius: 12,
      borderWidth: 0.5,
      borderColor: colors.border(theme),
    },
    navItemText: {
      ...Typography.styles.body,
    },
    navItemChevron: {
      fontSize: 20,
      fontWeight: '300',
    },
    versionContainer: {
      alignItems: 'center',
      paddingVertical: Spacing.lg,
    },
    versionText: {
      ...Typography.styles.caption,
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

  if (groupLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
      <View style={styles.content}>
        {/* Profile Section */}
        <View style={styles.section}>
          <View style={styles.profileRow}>
            <Avatar
              name={user?.displayName || 'User'}
              source={user?.photoURL ? { uri: user.photoURL } : undefined}
              size="lg"
            />
            <View style={styles.profileInfo}>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.profileName]}>
                {user?.displayName || 'Unknown'}
              </Text>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.profileEmail]}>
                {user?.email || 'No email'}
              </Text>
              {group && (
                <Text style={[{ color: colors.primary(theme) }, styles.profileGroup]}>
                  {group.groupName} • {group.memberCount} members
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* Navigation Items */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Account</Text>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/settings/group')}
            activeOpacity={0.8}
          >
            <Text style={[{ color: colors.textPrimary(theme) }, styles.navItemText]}>Group Settings</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.navItemChevron]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/settings/account')}
            activeOpacity={0.8}
          >
            <Text style={[{ color: colors.textPrimary(theme) }, styles.navItemText]}>Account</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.navItemChevron]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/settings/storage')}
            activeOpacity={0.8}
          >
            <Text style={[{ color: colors.textPrimary(theme) }, styles.navItemText]}>Storage Usage</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.navItemChevron]}>›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>App</Text>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/settings/notifications')}
            activeOpacity={0.8}
          >
            <Text style={[{ color: colors.textPrimary(theme) }, styles.navItemText]}>Notifications</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.navItemChevron]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/settings/appearance')}
            activeOpacity={0.8}
          >
            <Text style={[{ color: colors.textPrimary(theme) }, styles.navItemText]}>Appearance</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.navItemChevron]}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navItem}
            onPress={() => router.push('/settings/about')}
            activeOpacity={0.8}
          >
            <Text style={[{ color: colors.textPrimary(theme) }, styles.navItemText]}>About</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.navItemChevron]}>›</Text>
          </TouchableOpacity>
        </View>

        {/* Sign Out */}
        <View style={styles.section}>
          <Button
            title="Sign Out"
            variant="outline"
            fullWidth
            onPress={() => setShowSignOutConfirm(true)}
            testID="settings-sign-out"
          />
        </View>

        {/* Version */}
        <View style={styles.versionContainer}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.versionText]}>
            Version 1.0.0
          </Text>
        </View>
      </View>

      {/* Sign Out Confirmation Modal */}
      <Modal
        visible={showSignOutConfirm}
        onClose={() => setShowSignOutConfirm(false)}
        title="Sign Out"
        size="sm"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Are you sure you want to sign out? You'll need to sign in again to access your memories.
          </Text>
          <View style={styles.modalActions}>
            <Button title="Cancel" variant="ghost" onPress={() => setShowSignOutConfirm(false)} />
            <Button title="Sign Out" variant="danger" onPress={handleSignOut} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
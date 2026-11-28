// Notifications Settings Screen

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useAuth } from '@/features/authentication/authService';
import { useToast } from '@/components/common/Toast';

interface NotificationSettings {
  pushEnabled: boolean;
  newPhotos: boolean;
  newAlbums: boolean;
  invitations: boolean;
  mentions: boolean;
  comments: boolean;
  weeklyDigest: boolean;
}

const DEFAULT_SETTINGS: NotificationSettings = {
  pushEnabled: true,
  newPhotos: true,
  newAlbums: true,
  invitations: true,
  mentions: true,
  comments: true,
  weeklyDigest: false,
};

export default function NotificationsSettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { showToast } = useToast();

  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  // TODO: Load from AsyncStorage or backend
  useEffect(() => {
    // Simulate loading
    setTimeout(() => {
      setLoading(false);
    }, 500);
  }, []);

  const toggleSetting = (key: keyof NotificationSettings, value: boolean) => {
    if (key === 'pushEnabled' && !value) {
      // If disabling push, disable all
      const newSettings: NotificationSettings = {
        ...settings,
        pushEnabled: false,
        newPhotos: false,
        newAlbums: false,
        invitations: false,
        mentions: false,
        comments: false,
        weeklyDigest: false,
      };
      setSettings(newSettings);
    } else {
      setSettings(prev => ({ ...prev, [key]: value }));
      // If enabling any sub-setting, ensure push is enabled
      if (value && !settings.pushEnabled) {
        setSettings(prev => ({ ...prev, pushEnabled: true }));
      }
    }
    showToast(`${key} ${value ? 'enabled' : 'disabled'}`, 'info');
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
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
          <Text style={[{ color: colors.textPrimary(theme) }, styles.headerTitle]}>Notifications</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Master Toggle */}
        <View style={styles.section}>
          <View style={styles.masterToggle}>
            <View style={styles.masterInfo}>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.masterTitle]}>Push Notifications</Text>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.masterDescription]}>
                Allow Memories to send you push notifications
              </Text>
            </View>
            <Switch
              value={settings.pushEnabled}
              onValueChange={(value) => toggleSetting('pushEnabled', value)}
              trackColor={{ false: colors.border(theme), true: colors.primary(theme) }}
              thumbColor={colors.surface(theme)}
              disabled={false}
            />
          </View>
          {!settings.pushEnabled && (
            <Text style={[{ color: colors.textTertiary(theme) }, styles.masterDisabledNote]}>
              All notifications disabled. Enable push notifications to customize.
            </Text>
          )}
        </View>

        {/* Notification Types */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Notification Types</Text>
          <View style={styles.settingsList}>
            {[
              { key: 'newPhotos', label: 'New Photos', description: 'When group members add photos' },
              { key: 'newAlbums', label: 'New Albums', description: 'When albums are created or updated' },
              { key: 'invitations', label: 'Invitations', description: 'When you\'re invited to a group' },
              { key: 'mentions', label: 'Mentions', description: 'When you\'re mentioned in comments' },
              { key: 'comments', label: 'Comments', description: 'When someone comments on your photos' },
            ].map(({ key, label, description }) => (
              <TouchableOpacity
                key={key}
                style={styles.settingItem}
                onPress={() => settings.pushEnabled && toggleSetting(key as keyof NotificationSettings, !settings[key as keyof NotificationSettings])}
                activeOpacity={0.8}
                disabled={!settings.pushEnabled}
              >
                <View style={styles.settingInfo}>
                  <Text style={[
                    styles.settingLabel,
                    { color: settings.pushEnabled ? colors.textPrimary(theme) : colors.textTertiary(theme) },
                  ]}>
                    {label}
                  </Text>
                  <Text style={[
                    styles.settingDescription,
                    { color: settings.pushEnabled ? colors.textSecondary(theme) : colors.textTertiary(theme) },
                  ]}>
                    {description}
                  </Text>
                </View>
                <Switch
                  value={settings[key as keyof NotificationSettings]}
                  onValueChange={(value) => toggleSetting(key as keyof NotificationSettings, value)}
                  trackColor={{ false: colors.border(theme), true: colors.primary(theme) }}
                  thumbColor={colors.surface(theme)}
                  disabled={!settings.pushEnabled}
                />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Digest */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Digest</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => settings.pushEnabled && toggleSetting('weeklyDigest', !settings.weeklyDigest)}
              activeOpacity={0.8}
              disabled={!settings.pushEnabled}
            >
              <View style={styles.settingInfo}>
                <Text style={[
                  styles.settingLabel,
                  { color: settings.pushEnabled ? colors.textPrimary(theme) : colors.textTertiary(theme) },
                ]}>
                  Weekly Digest
                </Text>
                <Text style={[
                  styles.settingDescription,
                  { color: settings.pushEnabled ? colors.textSecondary(theme) : colors.textTertiary(theme) },
                ]}>
                  Summary of this week's memories every Sunday
                </Text>
              </View>
              <Switch
                value={settings.weeklyDigest}
                onValueChange={(value) => toggleSetting('weeklyDigest', value)}
                trackColor={{ false: colors.border(theme), true: colors.primary(theme) }}
                thumbColor={colors.surface(theme)}
                disabled={!settings.pushEnabled}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quiet Hours */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Quiet Hours</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => Alert.alert('Not Implemented', 'Quiet hours coming soon')}
              activeOpacity={0.8}
            >
              <View style={styles.settingInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.settingLabel]}>Quiet Hours</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.settingDescription]}>
                  Set times when notifications are silenced
                </Text>
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.settingChevron]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* System Settings */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>System</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => Alert.alert('Not Implemented', 'Opening system notification settings')}
              activeOpacity={0.8}
            >
              <View style={styles.settingInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.settingLabel]}>System Settings</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.settingDescription]}>
                  Manage notifications at the OS level
                </Text>
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.settingChevron]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Info */}
        <View style={styles.section}>
          <View style={styles.infoCard}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.infoText]}>
              🔔 Notifications require push permissions. You can change these anytime in your device settings.
              Group admins will always receive important notifications about group membership.
            </Text>
          </View>
        </View>
      </View>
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
  sectionLabel: {
    ...Typography.styles.overline,
    marginLeft: Spacing.xs,
  },
  masterToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  masterInfo: {
    flex: 1,
    gap: 4,
  },
  masterTitle: {
    ...Typography.styles.body,
    fontWeight: '600',
  },
  masterDescription: {
    ...Typography.styles.bodySmall,
  },
  masterDisabledNote: {
    ...Typography.styles.caption,
    marginLeft: Spacing.xs,
    marginTop: Spacing.xs,
  },
  settingsList: {
    gap: Spacing.xs,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#E8E5E1',
  },
  settingInfo: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  settingDescription: {
    ...Typography.styles.caption,
  },
  settingChevron: {
    fontSize: 20,
    fontWeight: '300',
  },
  infoCard: {
    padding: Spacing.md,
    backgroundColor: '#FFF8F5',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFE0CC',
  },
  infoText: {
    ...Typography.styles.bodySmall,
    lineHeight: 20,
  },
});
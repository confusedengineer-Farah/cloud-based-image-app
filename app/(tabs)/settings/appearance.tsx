// Appearance Settings Screen

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useThemeModeState } from '@/contexts/ThemeContext';
import { useToast } from '@/components/common/Toast';
import { Alert } from 'react-native';

export default function AppearanceSettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const { mode, setMode } = useThemeModeState();
  const colors = semanticColors;
  const { showToast } = useToast();

  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [reducedMotion, setReducedMotion] = useState(false);

  // TODO: Load from AsyncStorage
  useEffect(() => {
    // Load saved preferences
  }, []);

  const handleThemeChange = (newMode: 'light' | 'dark') => {
    setMode(newMode);
    showToast(`Theme set to ${newMode}`, 'success');
  };

  const handleFontSizeChange = (size: 'small' | 'medium' | 'large') => {
    setFontSize(size);
    // TODO: Apply font size globally via context
    showToast(`Font size set to ${size}`, 'success');
  };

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
          <Text style={[{ color: colors.textPrimary(theme) }, styles.headerTitle]}>Appearance</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Theme Selection */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Theme</Text>
          <View style={styles.themeOptions}>
            {['light', 'dark'].map((themeMode) => (
              <TouchableOpacity
                key={themeMode}
                style={[
                  styles.themeOption,
                  {
                    backgroundColor: mode === themeMode ? colors.primaryLight(theme) : colors.surface(theme),
                    borderColor: mode === themeMode ? colors.primary(theme) : colors.border(theme),
                    borderWidth: mode === themeMode ? 2 : 1,
                  },
                ]}
                onPress={() => handleThemeChange(themeMode as 'light' | 'dark')}
                activeOpacity={0.8}
              >
                <View style={styles.themeOptionContent}>
                  <View style={styles.themePreview}>
                    {themeMode === 'light' && <Text style={styles.previewIcon}>☀️</Text>}
                    {themeMode === 'dark' && <Text style={styles.previewIcon}>🌙</Text>}
                  </View>
                  <Text style={[
                    styles.themeOptionName,
                    { color: mode === themeMode ? colors.primary(theme) : colors.textPrimary(theme) },
                    { fontWeight: mode === themeMode ? '600' : '500' },
                  ]}>
                    {themeMode.charAt(0).toUpperCase() + themeMode.slice(1)}
                  </Text>
                  <Text style={[
                    styles.themeOptionDescription,
                    { color: mode === themeMode ? colors.primary(theme) : colors.textTertiary(theme) },
                  ]}>
                    {themeMode === 'light' && 'Bright, warm appearance'}
                    {themeMode === 'dark' && 'Dark, easy on the eyes'}
                  </Text>
                </View>
                {mode === themeMode && (
                  <Text style={[{ color: colors.primary(theme) }, styles.checkmark]}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Font Size */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Text Size</Text>
          <View style={styles.fontSizeOptions}>
            {['small', 'medium', 'large'].map((size) => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.fontSizeOption,
                  {
                    backgroundColor: fontSize === size ? colors.primaryLight(theme) : colors.surface(theme),
                    borderColor: fontSize === size ? colors.primary(theme) : colors.border(theme),
                    borderWidth: fontSize === size ? 2 : 1,
                  },
                ]}
                onPress={() => handleFontSizeChange(size as 'small' | 'medium' | 'large')}
                activeOpacity={0.8}
              >
                <Text style={[
                  styles.fontSizePreview,
                  { fontSize: size === 'small' ? 14 : size === 'medium' ? 17 : 20 },
                  { color: fontSize === size ? colors.primary(theme) : colors.textPrimary(theme) },
                ]}>
                  Aa
                </Text>
                <Text style={[
                  styles.fontSizeLabel,
                  { color: fontSize === size ? colors.primary(theme) : colors.textSecondary(theme) },
                ]}>
                  {size.charAt(0).toUpperCase() + size.slice(1)}
                </Text>
                {fontSize === size && (
                  <Text style={[{ color: colors.primary(theme) }, styles.checkmark]}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.fontSizeNote]}>
            This affects the main gallery text. Some UI elements may not scale.
          </Text>
        </View>

        {/* Accessibility */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Accessibility</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => setReducedMotion(!reducedMotion)}
              activeOpacity={0.8}
            >
              <View style={styles.settingInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.settingLabel]}>Reduce Motion</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.settingDescription]}>
                  Minimize animations and transitions
                </Text>
              </View>
              <View style={[
                styles.toggleTrack,
                { backgroundColor: reducedMotion ? colors.primary(theme) : colors.border(theme) },
              ]}>
                <View style={[
                  styles.toggleThumb,
                  { transform: [{ translateX: reducedMotion ? 20 : 0 }] },
                ]} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.settingItem}
              onPress={() => Alert.alert('Not Implemented', 'High contrast mode coming soon')}
              activeOpacity={0.8}
            >
              <View style={styles.settingInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.settingLabel]}>High Contrast</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.settingDescription]}>
                  Increase color contrast for better visibility
                </Text>
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.settingChevron]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* App Icon */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>App Icon</Text>
          <View style={styles.iconOptions}>
            {['default', 'dark', 'light', 'minimal'].map((icon) => (
              <TouchableOpacity
                key={icon}
                style={[
                  styles.iconOption,
                  {
                    borderColor: colors.border(theme),
                  },
                ]}
                onPress={() => Alert.alert('Not Implemented', `App icon "${icon}" coming soon`)}
                activeOpacity={0.8}
              >
                <View style={styles.iconPreview}>
                  <Text style={styles.iconPreviewIcon}>📱</Text>
                </View>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.iconLabel]}>
                  {icon.charAt(0).toUpperCase() + icon.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.iconNote]}>
            Requires app restart. Not available on all devices.
          </Text>
        </View>

        {/* Preview */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Preview</Text>
          <View style={styles.previewCard}>
            <View style={styles.previewHeader}>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.previewTitle]}>Memories</Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.previewSubtitle]}>3 albums · 24 photos</Text>
            </View>
            <View style={styles.previewGrid}>
              {[1, 2, 3, 4].map((i) => (
                <View key={i} style={styles.previewGridItem}>
                  <View style={styles.previewGridPlaceholder} />
                </View>
              ))}
            </View>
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
  themeOptions: {
    gap: Spacing.md,
  },
  themeOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 16,
    borderWidth: 1,
  },
  themeOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  themePreview: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F5F3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewIcon: {
    fontSize: 24,
  },
  themeOptionName: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  themeOptionDescription: {
    ...Typography.styles.caption,
  },
  checkmark: {
    fontSize: 18,
    fontWeight: '600',
  },
  fontSizeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  fontSizeOption: {
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    minWidth: 80,
  },
  fontSizePreview: {
    fontWeight: '700',
  },
  fontSizeLabel: {
    ...Typography.styles.caption,
  },
  fontSizeNote: {
    ...Typography.styles.caption,
    textAlign: 'center',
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
  toggleTrack: {
    width: 52,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  iconOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  iconOption: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  iconPreview: {
    width: 60,
    height: 60,
    borderRadius: 14,
    backgroundColor: '#F5F3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPreviewIcon: {
    fontSize: 28,
  },
  iconLabel: {
    ...Typography.styles.caption,
    textAlign: 'center',
  },
  iconNote: {
    ...Typography.styles.caption,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  previewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: Spacing.md,
  },
  previewHeader: {
    gap: 2,
  },
  previewTitle: {
    ...Typography.styles.h3,
  },
  previewSubtitle: {
    ...Typography.styles.caption,
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  previewGridItem: {
    width: '48%',
    aspectRatio: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  previewGridPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#E8E5E1',
  },
});
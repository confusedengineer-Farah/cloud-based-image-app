// About Settings Screen

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useAuth } from '@/features/authentication/authService';
import Button from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';

const APP_VERSION = '1.0.0';
const BUILD_NUMBER = '1';

export default function AboutSettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { user } = useAuth();
  const { showToast } = useToast();

  const [showLicensesModal, setShowLicensesModal] = useState(false);
  const [showLegalModal, setShowLegalModal] = useState(false);

  const openUrl = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
      showToast('Could not open link', 'error');
    }
  };

  const handleRateApp = () => {
    Alert.alert('Rate Memories', 'Thanks for using Memories! Would you like to rate us?', [
      { text: 'Maybe Later', style: 'cancel' },
      { text: 'Rate Now', onPress: () => openUrl('https://apps.apple.com/app/idXXXXXXXXX') }, // Replace with actual App Store ID
    ]);
  };

  const handleShareApp = () => {
    Alert.alert('Share Memories', 'Share this app with friends!', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Share', onPress: () => {
        // TODO: Implement React Native Share API
        showToast('Share feature coming soon', 'info');
      }},
    ]);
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
          <Text style={[{ color: colors.textPrimary(theme) }, styles.headerTitle]}>About</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <View style={styles.appInfoCard}>
            <View style={styles.appIconContainer}>
              <Text style={styles.appIcon}>📸</Text>
            </View>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.appName]}>Memories</Text>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.appTagline]}>
              Private photo sharing for close groups
            </Text>
            <View style={styles.versionRow}>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.versionText]}>
                Version {APP_VERSION} (Build {BUILD_NUMBER})
              </Text>
            </View>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>About This App</Text>
          <View style={styles.descriptionCard}>
            <Text style={[{ color: colors.textSecondary(theme) }, styles.descriptionText]}>
              Memories is a private photo sharing app designed for close friends and family.
              Create a group, invite up to 5 people, and share photos in a completely private space.
              No public feeds, no algorithms, no ads — just your memories with the people who matter.
            </Text>
            <View style={styles.featuresList}>
              {[
                '🔒 End-to-end private groups (max 5 members)',
                '📸 Unlimited photo uploads up to 50MB each',
                '📁 Organize with custom albums',
                '☁️ Cloud storage with 5GB per group',
                '🎨 Beautiful, distraction-free design',
                '🌙 Dark mode support',
              ].map((feature, index) => (
                <Text key={index} style={[{ color: colors.textSecondary(theme) }, styles.featureItem]}>
                  {feature}
                </Text>
              ))}
            </View>
          </View>
        </View>

        {/* Links */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Links</Text>
          <View style={styles.linksList}>
            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => openUrl('https://memories.app/privacy')}
              activeOpacity={0.8}
            >
              <Text style={[{ color: colors.textPrimary(theme) }, styles.linkText]}>Privacy Policy</Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.linkChevron]}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => openUrl('https://memories.app/terms')}
              activeOpacity={0.8}
            >
              <Text style={[{ color: colors.textPrimary(theme) }, styles.linkText]}>Terms of Service</Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.linkChevron]}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => setShowLegalModal(true)}
              activeOpacity={0.8}
            >
              <Text style={[{ color: colors.textPrimary(theme) }, styles.linkText]}>Licenses & Credits</Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.linkChevron]}>›</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.linkItem}
              onPress={() => openUrl('https://memories.app/support')}
              activeOpacity={0.8}
            >
              <Text style={[{ color: colors.textPrimary(theme) }, styles.linkText]}>Support & Feedback</Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.linkChevron]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Support Us</Text>
          <View style={styles.actionsList}>
            <Button
              title="Rate on App Store"
              variant="outline"
              fullWidth
              onPress={handleRateApp}
            />
            <Button
              title="Share with Friends"
              variant="outline"
              fullWidth
              onPress={handleShareApp}
            />
            <Button
              title="Report a Bug"
              variant="ghost"
              fullWidth
              onPress={() => openUrl('https://github.com/yourusername/memories/issues')}
            />
          </View>
        </View>

        {/* Legal */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textTertiary(theme) }, styles.sectionLabel]}>Legal</Text>
          <View style={styles.legalText}>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.legalLine]}>
              Memories © 2024. All rights reserved.
            </Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.legalLine]}>
              Made with ❤️ for friends and family.
            </Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.legalLine]}>
              Built with Expo, React Native, Firebase, and Cloudflare.
            </Text>
          </View>
        </View>
      </View>

      {/* Licenses Modal */}
      <Modal
        visible={showLicensesModal}
        onClose={() => setShowLicensesModal(false)}
        title="Licenses & Credits"
        size="lg"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            This app uses the following open-source libraries:
          </Text>
          <View style={styles.licenseList}>
            {[
              { name: 'React Native', license: 'MIT', url: 'https://github.com/facebook/react-native' },
              { name: 'Expo', license: 'MIT', url: 'https://github.com/expo/expo' },
              { name: 'Expo Router', license: 'MIT', url: 'https://github.com/expo/expo-router' },
              { name: 'Firebase JS SDK', license: 'Apache-2.0', url: 'https://github.com/firebase/firebase-js-sdk' },
              { name: '@react-native-google-signin/google-signin', license: 'MIT', url: 'https://github.com/react-native-google-signin/google-signin' },
              { name: 'expo-image-picker', license: 'MIT', url: 'https://github.com/expo/expo/tree/main/packages/expo-image-picker' },
              { name: 'expo-secure-store', license: 'MIT', url: 'https://github.com/expo/expo/tree/main/packages/expo-secure-store' },
              { name: 'react-native-gesture-handler', license: 'MIT', url: 'https://github.com/software-mansion/react-native-gesture-handler' },
              { name: 'react-native-reanimated', license: 'MIT', url: 'https://github.com/software-mansion/react-native-reanimated' },
              { name: 'react-native-safe-area-context', license: 'MIT', url: 'https://github.com/th3rdwave/react-native-safe-area-context' },
              { name: 'react-native-screens', license: 'MIT', url: 'https://github.com/software-mansion/react-native-screens' },
              { name: 'react-native-svg', license: 'MIT', url: 'https://github.com/software-mansion/react-native-svg' },
              { name: 'zod', license: 'MIT', url: 'https://github.com/colinhacks/zod' },
              { name: 'ulid', license: 'MIT', url: 'https://github.com/ulid/javascript' },
            ].map((lib, index) => (
              <TouchableOpacity
                key={index}
                style={styles.licenseItem}
                onPress={() => openUrl(lib.url)}
                activeOpacity={0.7}
              >
                <View style={styles.licenseInfo}>
                  <Text style={[{ color: colors.textPrimary(theme) }, styles.licenseName]}>{lib.name}</Text>
                  <Text style={[{ color: colors.textTertiary(theme) }, styles.licenseType]}>{lib.license}</Text>
                </View>
                <Text style={[{ color: colors.textTertiary(theme) }, styles.licenseChevron]}>›</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Legal Modal */}
      <Modal
        visible={showLegalModal}
        onClose={() => setShowLegalModal(false)}
        title="Legal Information"
        size="md"
      >
        <View style={styles.modalContent}>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Memories is a private photo sharing application. By using this app, you agree to our Terms of Service and Privacy Policy.
          </Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.modalText]}>
            Your photos and data are stored securely in Firebase Firestore and Cloudflare R2. We do not sell your data or show advertisements.
          </Text>
          <View style={styles.modalActions}>
            <Button
              title="Privacy Policy"
              variant="outline"
              onPress={() => {
                setShowLegalModal(false);
                openUrl('https://memories.app/privacy');
              }}
            />
            <Button
              title="Terms of Service"
              variant="primary"
              onPress={() => {
                setShowLegalModal(false);
                openUrl('https://memories.app/terms');
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

import { useState } from 'react';
import { Alert } from 'react-native';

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
  appInfoCard: {
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  appIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: '#FFF8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIcon: {
    fontSize: 40,
  },
  appName: {
    ...Typography.styles.h2,
    fontWeight: '700',
  },
  appTagline: {
    ...Typography.styles.body,
    textAlign: 'center',
  },
  versionRow: {
    marginTop: Spacing.xs,
  },
  versionText: {
    ...Typography.styles.caption,
  },
  descriptionCard: {
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: Spacing.md,
  },
  descriptionText: {
    ...Typography.styles.body,
    lineHeight: 24,
  },
  featuresList: {
    gap: Spacing.xs,
  },
  featureItem: {
    ...Typography.styles.bodySmall,
    lineHeight: 22,
  },
  linksList: {
    gap: Spacing.xs,
  },
  linkItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: '#E8E5E1',
  },
  linkText: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  linkChevron: {
    fontSize: 20,
    fontWeight: '300',
  },
  actionsList: {
    gap: Spacing.md,
  },
  legalText: {
    gap: Spacing.xs,
  },
  legalLine: {
    ...Typography.styles.caption,
    textAlign: 'center',
  },
  modalContent: {
    gap: Spacing.md,
    maxHeight: '70%',
  },
  modalText: {
    ...Typography.styles.bodySmall,
    lineHeight: 22,
  },
  licenseList: {
    gap: Spacing.xs,
    maxHeight: 400,
  },
  licenseItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 0.5,
    borderColor: '#E8E5E1',
  },
  licenseInfo: {
    flex: 1,
    gap: 2,
  },
  licenseName: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  licenseType: {
    ...Typography.styles.caption,
    textTransform: 'uppercase',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  licenseChevron: {
    fontSize: 20,
    fontWeight: '300',
  },
  modalActions: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
});
// Welcome Screen - First screen users see

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '../../src/theme';
import { Button } from '../../src/components/common/Button';
import { Avatar } from '../../src/components/common/Avatar';

export default function WelcomeScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
      <View style={styles.content}>
        {/* App Logo/Icon */}
        <View style={styles.logoContainer}>
          <View style={[
            styles.logo,
            { backgroundColor: colors.primary(theme) },
          ]}>
            <Text style={styles.logoText}>📸</Text>
          </View>
        </View>

        {/* Title & Tagline */}
        <View style={styles.textSection}>
          <Text style={[
            styles.title,
            { color: colors.textPrimary(theme) },
          ]}>
            Private Memories
          </Text>
          <Text style={[
            styles.tagline,
            { color: colors.textSecondary(theme) },
          ]}>
            A private photo sharing space for you and your closest friends
          </Text>
        </View>

        {/* Features */}
        <View style={styles.features}>
          {[
            { icon: '🔒', title: 'Completely Private', desc: 'Only invited friends can see your photos' },
            { icon: '☁️', title: 'Cloud First', desc: 'Originals stay in the cloud, not on your phone' },
            { icon: '✨', title: 'Original Quality', desc: 'Photos stored at full resolution forever' },
          ].map((feature, index) => (
            <View key={index} style={styles.feature}>
              <Text style={styles.featureIcon}>{feature.icon}</Text>
              <View style={styles.featureText}>
                <Text style={[
                  styles.featureTitle,
                  { color: colors.textPrimary(theme) },
                ]}>
                  {feature.title}
                </Text>
                <Text style={[
                  styles.featureDesc,
                  { color: colors.textSecondary(theme) },
                ]}>
                  {feature.desc}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Button
            title="Get Started"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.push('/(auth)/login')}
            testID="welcome-get-started"
          />
          <Text style={[
            styles.orDivider,
            { color: colors.textTertiary(theme) },
          ]}>
            Already have an account?
          </Text>
          <Button
            title="Sign In"
            variant="outline"
            size="lg"
            fullWidth
            onPress={() => router.push('/(auth)/login')}
            testID="welcome-sign-in"
          />
        </View>

        {/* Footer */}
        <Text style={[
          styles.footer,
          { color: colors.textTertiary(theme) },
        ]}>
          By continuing, you agree to our Terms of Service and Privacy Policy
        </Text>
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
    paddingVertical: Spacing.xl,
    justifyContent: 'space-between',
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: Spacing.xl,
    marginBottom: Spacing.xl,
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  logoText: {
    fontSize: 40,
  },
  textSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    ...Typography.styles.display,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  tagline: {
    ...Typography.styles.bodyLarge,
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 26,
  },
  features: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  featureIcon: {
    fontSize: 24,
    marginTop: 2,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    ...Typography.styles.h4,
    marginBottom: 2,
  },
  featureDesc: {
    ...Typography.styles.bodySmall,
    lineHeight: 18,
  },
  actions: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  orDivider: {
    textAlign: 'center',
    ...Typography.styles.label,
  },
  footer: {
    textAlign: 'center',
    ...Typography.styles.caption,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.lg,
  },
});
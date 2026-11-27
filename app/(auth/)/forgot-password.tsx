// Forgot Password Screen

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '../../src/theme';
import { Button } from '../../src/components/common/Button';
import { Input } from '../../src/components/common/Input';
import { useAuth } from '../../src/features/authentication/authService';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { sendPasswordReset, loading, error: authError } = useAuth();

  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim()) {
      Alert.alert('Missing Email', 'Please enter your email address');
      return;
    }
    try {
      await sendPasswordReset(email.trim());
      setSent(true);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send reset email');
    }
  };

  if (sent) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
        <View style={styles.content}>
          <View style={styles.successIcon}>
            <Text style={styles.successIconText}>✅</Text>
          </View>
          <Text style={[
            styles.title,
            { color: colors.textPrimary(theme) },
          ]}>
            Check your email
          </Text>
          <Text style={[
            styles.message,
            { color: colors.textSecondary(theme) },
          ]}>
            We&apos;ve sent a password reset link to <Text style={{ fontWeight: '600' }}>{email}</Text>
          </Text>
          <Text style={[
            styles.message,
            { color: colors.textTertiary(theme) },
          ]}>
            If you don&apos;t see it, check your spam folder.
          </Text>
          <Button
            title="Back to Sign In"
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.replace('/(auth)/login')}
            testID="forgot-back-to-login"
          />
        </View>
      </SafeAreaView>
    );
  }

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
            <View style={styles.headerSpacer} />
          </View>

          {/* Title */}
          <View style={styles.titleSection}>
            <Text style={[
              styles.title,
              { color: colors.textPrimary(theme) },
            ]}>
              Reset Password
            </Text>
            <Text style={[
              styles.subtitle,
              { color: colors.textSecondary(theme) },
            ]}>
              Enter your email and we&apos;ll send you a reset link
            </Text>
          </View>

          {/* Error Display */}
          {authError && (
            <View style={[
              styles.errorContainer,
              { backgroundColor: colors.error(theme) + '15', borderColor: colors.error(theme) },
            ]}>
              <Text style={[
                styles.errorText,
                { color: colors.error(theme) },
              ]}>
                {authError}
              </Text>
            </View>
          )}

          {/* Form */}
          <View style={styles.form}>
            <Input
              label="Email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              leftIcon={<EmailIcon color={colors.textTertiary(theme)} />}
              testID="forgot-email"
            />
          </View>

          {/* Send Button */}
          <Button
            title="Send Reset Link"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onPress={handleSubmit}
            disabled={loading}
            testID="forgot-send"
          />

          {/* Back to Login */}
          <View style={styles.signUpContainer}>
            <Text style={[
              styles.signUpText,
              { color: colors.textSecondary(theme) },
            ]}>
              Remember your password?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={[
                styles.signUpLink,
                { color: colors.primary(theme) },
              ]}>
                Sign in
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const EmailIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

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
    paddingVertical: Spacing.lg,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  backButton: {
    padding: Spacing.xs,
  },
  backButtonText: {
    fontSize: 24,
    lineHeight: 24,
  },
  headerSpacer: {
    flex: 1,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  title: {
    ...Typography.styles.h1,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  subtitle: {
    ...Typography.styles.bodyLarge,
    textAlign: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E8F5E9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    alignSelf: 'center',
  },
  successIconText: {
    fontSize: 40,
  },
  errorContainer: {
    padding: Spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: Spacing.md,
  },
  errorText: {
    ...Typography.styles.bodySmall,
    textAlign: 'center',
  },
  form: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  message: {
    ...Typography.styles.body,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 22,
  },
  signUpContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  signUpText: {
    ...Typography.styles.body,
  },
  signUpLink: {
    ...Typography.styles.button,
    textDecorationLine: 'underline',
  },
});

import { StyleSheet } from 'react-native';
// Register Screen - Email/Password registration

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

export default function RegisterScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { registerWithEmail, loading, error: authError } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleRegister = async () => {
    if (!displayName.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert('Missing Information', 'Please fill in all fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Passwords Don&apos;t Match', 'Please make sure both passwords are the same');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters');
      return;
    }
    try {
      await registerWithEmail(email.trim(), password, displayName.trim());
      router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('Registration Failed', err.message || 'An error occurred');
    }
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
            <View style={styles.headerSpacer} />
          </View>

          {/* Title */}
          <View style={styles.titleSection}>
            <Text style={[
              styles.title,
              { color: colors.textPrimary(theme) },
            ]}>
              Create Account
            </Text>
            <Text style={[
              styles.subtitle,
              { color: colors.textSecondary(theme) },
            ]}>
              Join your friends&apos; private memory space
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

          {/* Registration Form */}
          <View style={styles.form}>
            <Input
              label="Display Name"
              placeholder="Your name"
              value={displayName}
              onChangeText={setDisplayName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              leftIcon={<UserIcon color={colors.textTertiary(theme)} />}
              testID="register-name"
            />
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
              testID="register-email"
            />
            <Input
              label="Password"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              textContentType="newPassword"
              leftIcon={<LockIcon color={colors.textTertiary(theme)} />}
              rightIcon={
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
                >
                  <Text style={[{ color: colors.textTertiary(theme) }]}>
                    {showPassword ? '🙈' : '👁'}
                  </Text>
                </TouchableOpacity>
              }
              testID="register-password"
            />
            <Input
              label="Confirm Password"
              placeholder="••••••••"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirmPassword}
              autoComplete="new-password"
              textContentType="newPassword"
              leftIcon={<LockIcon color={colors.textTertiary(theme)} />}
              rightIcon={
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                  hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
                >
                  <Text style={[{ color: colors.textTertiary(theme) }]}>
                    {showConfirmPassword ? '🙈' : '👁'}
                  </Text>
                </TouchableOpacity>
              }
              helperText="At least 6 characters"
              testID="register-confirm-password"
            />
          </View>

          {/* Create Account Button */}
          <Button
            title="Create Account"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onPress={handleRegister}
            disabled={loading}
            testID="register-create"
          />

          {/* Divider */}
          <View style={styles.divider}>
            <View style={[
              styles.dividerLine,
              { backgroundColor: colors.border(theme) },
            ]} />
            <Text style={[
              styles.dividerText,
              { color: colors.textTertiary(theme) },
            ]}>
              or continue with
            </Text>
            <View style={[
              styles.dividerLine,
              { backgroundColor: colors.border(theme) },
            ]} />
          </View>

          {/* Google Sign Up */}
          <Button
            title="Continue with Google"
            variant="outline"
            size="lg"
            fullWidth
            loading={loading}
            onPress={handleRegister} // Google sign up uses same flow
            disabled={loading}
            leftIcon={<GoogleIcon />}
            testID="register-google"
          />

          {/* Login Link */}
          <View style={styles.signUpContainer}>
            <Text style={[
              styles.signUpText,
              { color: colors.textSecondary(theme) },
            ]}>
              Already have an account?{' '}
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

// Simple inline icons
const UserIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const EmailIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    <polyline points="22,6 12,13 2,6" />
  </svg>
);

const LockIcon: React.FC<{ color: string }> = ({ color }) => (
  <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const GoogleIcon = () => (
  <svg width={20} height={20} viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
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
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginVertical: Spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    ...Typography.styles.label,
    whiteSpace: 'nowrap',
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
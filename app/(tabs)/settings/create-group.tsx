// Create Group Screen - First user creates their group

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useGroup } from '@/features/groups/useGroup';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';

export default function CreateGroupScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { createGroup, loading, error } = useGroup();

  const [groupName, setGroupName] = useState('');
  const [nameError, setNameError] = useState('');

  const handleCreate = async () => {
    if (!groupName.trim()) {
      setNameError('Please enter a group name');
      return;
    }
    if (groupName.trim().length < 2) {
      setNameError('Group name must be at least 2 characters');
      return;
    }
    if (groupName.trim().length > 50) {
      setNameError('Group name must be 50 characters or less');
      return;
    }

    setNameError('');
    try {
      await createGroup(groupName.trim());
      router.replace('/(tabs)');
    } catch (err: any) {
      setNameError(err.message || 'Failed to create group');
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
              Create Your Group
            </Text>
            <Text style={[
              styles.subtitle,
              { color: colors.textSecondary(theme) },
            ]}>
              Give your private memory space a name
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <Input
              label="Group Name"
              placeholder="e.g., College Memories"
              value={groupName}
              onChangeText={(text) => {
                setGroupName(text);
                setNameError('');
              }}
              autoCapitalize="words"
              autoComplete="off"
              error={nameError || error || undefined}
              testID="create-group-name"
            />
            {nameError && (
              <Text style={[
                styles.errorText,
                { color: colors.error(theme) },
              ]}>
                {nameError}
              </Text>
            )}
            {error && !nameError && (
              <Text style={[
                styles.errorText,
                { color: colors.error(theme) },
              ]}>
                {error}
              </Text>
            )}
          </View>

          {/* Create Button */}
          <Button
            title="Create Group"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
            onPress={handleCreate}
            disabled={loading}
            testID="create-group-button"
          />

          {/* Info */}
          <View style={styles.infoContainer}>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.infoText]}>
              You'll be the admin. Invite up to 4 friends to join.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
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
  form: {
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  errorText: {
    ...Typography.styles.bodySmall,
    marginTop: Spacing.xs,
  },
  infoContainer: {
    alignItems: 'center',
    paddingBottom: Spacing.lg,
  },
  infoText: {
    ...Typography.styles.caption,
    textAlign: 'center',
  },
});
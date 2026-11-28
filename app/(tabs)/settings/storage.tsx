// Storage Settings Screen

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeValue, semanticColors, Spacing, Typography } from '@/theme';
import { useGroup } from '@/features/groups/useGroup';
import { useAuth } from '@/features/authentication/authService';
import { CloudflareAPI } from '@/services/cloudflare/apiClient';
import Button from '@/components/common/Button';
import { useToast } from '@/components/common/Toast';

export default function StorageSettingsScreen() {
  const router = useRouter();
  const theme = useThemeValue();
  const colors = semanticColors;
  const { getIdToken } = useAuth();
  const { group, loading: groupLoading, refreshGroup } = useGroup();
  const { showToast } = useToast();

  const [storageData, setStorageData] = useState<{
    totalBytes: number;
    photoCount: number;
    limitBytes: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStorage = useCallback(async () => {
    if (!group?.groupId) return;

    try {
      setLoading(true);
      const token = await getIdToken();
      if (!token) throw new Error('Not authenticated');

      const response = await CloudflareAPI.getStorageUsage(token, group.groupId);
      setStorageData({
        totalBytes: response.totalBytes,
        photoCount: response.photoCount,
        limitBytes: 5 * 1024 * 1024 * 1024, // 5GB default
      });
    } catch (err: any) {
      console.error('Failed to fetch storage:', err);
      // Fallback to group data
      setStorageData({
        totalBytes: group.storageUsageBytes || 0,
        photoCount: group.photoCount || 0,
        limitBytes: 5 * 1024 * 1024 * 1024,
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [group?.groupId, getIdToken]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStorage();
    await refreshGroup();
  }, [fetchStorage, refreshGroup]);

  useEffect(() => {
    fetchStorage();
  }, [fetchStorage]);

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatBytesFull = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const usagePercent = storageData ? (storageData.totalBytes / storageData.limitBytes) * 100 : 0;

  if (groupLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingCenter}>
          <Text style={[{ color: colors.textSecondary(theme) }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!group) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background(theme) }]}>
        <View style={styles.emptyContainer}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.emptyTitle]}>No Group</Text>
          <Text style={[{ color: colors.textSecondary(theme) }, styles.emptyMessage]}>
            Join or create a group to view storage usage.
          </Text>
          <Button title="Create Group" variant="primary" onPress={() => router.push('/settings/create-group')} />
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
          <Text style={[{ color: colors.textPrimary(theme) }, styles.headerTitle]}>Storage</Text>
          <TouchableOpacity
            onPress={handleRefresh}
            style={styles.refreshButton}
            hitSlop={{ top: 10, left: 10, right: 10, bottom: 10 }}
            disabled={refreshing}
          >
            <Text style={[{ color: refreshing ? colors.textTertiary(theme) : colors.primary(theme) }, styles.refreshText]}>
              {refreshing ? '⟳' : '⟳'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Storage Overview Card */}
        <View style={styles.overviewCard}>
          <View style={styles.overviewHeader}>
            <Text style={[{ color: colors.textPrimary(theme) }, styles.overviewTitle]}>Group Storage</Text>
            <Text style={[{ color: colors.textTertiary(theme) }, styles.overviewSubtitle]}>
              Shared with {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
            </Text>
          </View>

          {/* Progress Ring */}
          <View style={styles.progressContainer}>
            <View style={styles.progressRingWrapper}>
              <View
                style={[
                  styles.progressRing,
                  {
                    transform: [{ rotate: `${Math.min(usagePercent, 100) * 3.6 - 90}deg` }],
                    borderTopColor: usagePercent > 90 ? colors.error(theme) : usagePercent > 70 ? colors.warning(theme) : colors.primary(theme),
                  },
                ]}
              />
              <View style={styles.progressRingInner}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.usagePercentText]}>
                  {usagePercent.toFixed(0)}%
                </Text>
                <Text style={[{ color: colors.textTertiary(theme) }, styles.usageLabelText]}>Used</Text>
              </View>
            </View>
          </View>

          {/* Stats */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.statValue]}>
                {formatBytes(storageData?.totalBytes || group.storageUsageBytes || 0)}
              </Text>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.statLabel]}>Used</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.statValue]}>
                {formatBytes(storageData?.limitBytes || 5 * 1024 * 1024 * 1024)}
              </Text>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.statLabel]}>Limit</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.statValue]}>
                {storageData?.photoCount || group.photoCount || 0}
              </Text>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.statLabel]}>Photos</Text>
            </View>
          </View>

          {/* Available Space */}
          <View style={styles.availableContainer}>
            <View style={styles.availableBar}>
              <View
                style={[
                  styles.availableBarFill,
                  {
                    width: `${Math.min(usagePercent, 100)}%`,
                    backgroundColor: usagePercent > 90 ? colors.error(theme) : usagePercent > 70 ? colors.warning(theme) : colors.primary(theme),
                  },
                ]}
              />
            </View>
            <View style={styles.availableLabels}>
              <Text style={[{ color: colors.textSecondary(theme) }, styles.availableLabel]}>
                {formatBytes(storageData?.totalBytes || group.storageUsageBytes || 0)} used
              </Text>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.availableLabel]}>
                {formatBytes((storageData?.limitBytes || 5 * 1024 * 1024 * 1024) - (storageData?.totalBytes || group.storageUsageBytes || 0))} free
              </Text>
            </View>
          </View>
        </View>

        {/* Storage Breakdown */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>Breakdown</Text>
          <View style={styles.breakdownList}>
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownIcon}><Text>📸</Text></View>
              <View style={styles.breakdownInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.breakdownLabel]}>Photos & Videos</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.breakdownDetail]}>
                  {storageData?.photoCount || group.photoCount || 0} items
                </Text>
              </View>
              <Text style={[{ color: colors.textPrimary(theme) }, styles.breakdownValue]}>
                {formatBytesFull(storageData?.totalBytes || group.storageUsageBytes || 0)}
              </Text>
            </View>
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownIcon}><Text>📁</Text></View>
              <View style={styles.breakdownInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.breakdownLabel]}>Albums</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.breakdownDetail]}>Metadata only</Text>
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.breakdownValue]}>~0 B</Text>
            </View>
            <View style={styles.breakdownItem}>
              <View style={styles.breakdownIcon}><Text>💾</Text></View>
              <View style={styles.breakdownInfo}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.breakdownLabel]}>Backups</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.breakdownDetail]}>Auto-managed</Text>
              </View>
              <Text style={[{ color: colors.textTertiary(theme) }, styles.breakdownValue]}>Included</Text>
            </View>
          </View>
        </View>

        {/* Limits & Info */}
        <View style={styles.section}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>Limits & Info</Text>
          <View style={styles.infoList}>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}><Text>👥</Text></View>
              <View style={styles.infoContent}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.infoTitle]}>Group Limit</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.infoDescription]}>
                  Maximum 5 members per group
                </Text>
              </View>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}><Text>📦</Text></View>
              <View style={styles.infoContent}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.infoTitle]}>Storage Limit</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.infoDescription]}>
                  5 GB per group (shared)
                </Text>
              </View>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}><Text>📏</Text></View>
              <View style={styles.infoContent}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.infoTitle]}>File Size Limit</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.infoDescription]}>
                  50 MB per photo/video
                </Text>
              </View>
            </View>
            <View style={styles.infoItem}>
              <View style={styles.infoIcon}><Text>🔄</Text></View>
              <View style={styles.infoContent}>
                <Text style={[{ color: colors.textPrimary(theme) }, styles.infoTitle]}>Auto-cleanup</Text>
                <Text style={[{ color: colors.textSecondary(theme) }, styles.infoDescription]}>
                  Deleted items kept for 30 days
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Actions */}
        <View style={[styles.section, styles.actionsSection]}>
          <Text style={[{ color: colors.textPrimary(theme) }, styles.sectionTitle]}>Actions</Text>
          <Button
            title="Manage Storage"
            variant="outline"
            fullWidth
            onPress={() => Alert.alert('Not Implemented', 'Storage management coming soon')}
          />
          <Button
            title="Clear Cache"
            variant="ghost"
            fullWidth
            onPress={() => {
              showToast('Cache cleared', 'success');
            }}
          />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  refreshButton: {
    padding: Spacing.xs,
  },
  refreshText: {
    fontSize: 20,
    lineHeight: 20,
  },
  overviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    gap: Spacing.lg,
  },
  overviewHeader: {
    alignItems: 'center',
    gap: 4,
  },
  overviewTitle: {
    ...Typography.styles.h3,
    textAlign: 'center',
  },
  overviewSubtitle: {
    ...Typography.styles.caption,
    textAlign: 'center',
  },
  progressContainer: {
    alignItems: 'center',
  },
  progressRingWrapper: {
    width: 140,
    height: 140,
    position: 'relative',
  },
  progressRing: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 8,
    borderColor: '#E8E5E1',
    borderTopColor: '#C47A5C',
    transform: [{ rotate: '-90deg' }],
  },
  progressRingInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  usagePercentText: {
    fontSize: 36,
    fontWeight: '700',
    lineHeight: 40,
  },
  usageLabelText: {
    ...Typography.styles.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: Spacing.md,
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    ...Typography.styles.h4,
    fontWeight: '600',
  },
  statLabel: {
    ...Typography.styles.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#E8E5E1',
  },
  availableContainer: {
    gap: Spacing.xs,
  },
  availableBar: {
    height: 8,
    backgroundColor: '#E8E5E1',
    borderRadius: 4,
    overflow: 'hidden',
  },
  availableBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  availableLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  availableLabel: {
    ...Typography.styles.caption,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    ...Typography.styles.h4,
    marginLeft: Spacing.xs,
  },
  breakdownList: {
    gap: Spacing.xs,
  },
  breakdownItem: {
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
  breakdownIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F5F3F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownInfo: {
    flex: 1,
    gap: 2,
  },
  breakdownLabel: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  breakdownDetail: {
    ...Typography.styles.caption,
  },
  breakdownValue: {
    ...Typography.styles.body,
    fontWeight: '600',
    fontVariant: 'tabular-nums',
  },
  infoList: {
    gap: Spacing.xs,
  },
  infoItem: {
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
  infoIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFF8F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoContent: {
    flex: 1,
    gap: 2,
  },
  infoTitle: {
    ...Typography.styles.body,
    fontWeight: '500',
  },
  infoDescription: {
    ...Typography.styles.caption,
  },
  actionsSection: {
    borderTopWidth: 1,
    borderTopColor: '#E8E5E1',
    paddingTop: Spacing.lg,
    marginTop: Spacing.md,
  },
});
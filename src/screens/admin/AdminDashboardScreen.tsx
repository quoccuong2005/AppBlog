import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { adminUserApi, type AdminStats } from '../../api/adminUser.api';
import { categoryApi } from '../../api/category.api';
import type { Category } from '../../api/content.models';
import { CategoryDonut } from '../../components/admin/CategoryDonut';
import { errorMessage } from '../../api/client';
import { Content, Notice, Screen, TextButton } from '../../components/ui';
import { SkeletonBlock, SkeletonGroup } from '../../design/Skeleton';
import { ev, text } from '../../design/tokens';
import type { AdminTabParams, ModerationSection } from '../../navigation/types';
import { colors } from '../../theme';

const metrics: { key: keyof AdminStats; label: string; a11y: string }[] = [
  { key: 'users', label: 'Người dùng', a11y: 'Tổng người dùng' },
  { key: 'posts', label: 'Bài viết', a11y: 'Bài viết' },
  { key: 'comments', label: 'Bình luận', a11y: 'Bình luận' },
];
/** Work waiting on a moderator: each tile opens its section of Kiểm duyệt. */
const queues: {
  key: 'pendingPosts' | 'pendingReports';
  label: string;
  section: ModerationSection;
}[] = [
  { key: 'pendingPosts', label: 'Bài chờ duyệt', section: 'posts' },
  { key: 'pendingReports', label: 'Báo cáo chờ xử lý', section: 'reports' },
];
const numbers = new Intl.NumberFormat('vi-VN');

export function AdminDashboardScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<AdminTabParams>>();
  const request = useRef<AbortController | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [categoryError, setCategoryError] = useState('');

  const reload = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
    setCategoryError('');
    categoryApi
      .list(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          setCategories(result);
        }
      })
      .catch(failure => {
        if (!controller.signal.aborted) {
          setCategoryError(errorMessage(failure));
        }
      });
    try {
      const result = await adminUserApi.stats(controller.signal);
      if (!controller.signal.aborted) {
        setStats(result);
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(errorMessage(failure));
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => request.current?.abort();
    }, [reload]),
  );

  return (
    <Screen title="Tổng quan" bottom grouped>
      <Content
        refreshControl={
          <RefreshControl
            refreshing={loading && !!stats}
            onRefresh={reload}
            colors={[colors.accent]}
            tintColor={colors.accent}
          />
        }
      >
        <Text accessibilityRole="header" style={styles.section}>
          Cần xử lý
        </Text>
        {error && (
          <View style={styles.errorBox}>
            <Notice message={error} />
            <TextButton label="Thử lại" icon="refresh-cw" onPress={reload} />
          </View>
        )}
        {loading && !stats && (
          <SkeletonGroup label="Đang tải thống kê" style={styles.skeleton}>
            <SkeletonBlock height={104} round={12} />
            <SkeletonBlock height={76} round={12} />
          </SkeletonGroup>
        )}
        {stats && (
          <View style={styles.queues}>
            {queues.map(({ key, label, section }) => {
              const value = stats[key];
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={`${label}: ${numbers.format(value)}`}
                  accessibilityHint="Mở trong Kiểm duyệt"
                  onPress={() =>
                    navigation.navigate('AdminModeration', { section })
                  }
                  style={({ pressed }) => [
                    styles.queue,
                    pressed && styles.queuePressed,
                  ]}
                >
                  <Text style={styles.queueLabel}>{label}</Text>
                  <Text
                    style={[
                      styles.queueValue,
                      value > 0 && styles.attentionValue,
                    ]}
                  >
                    {numbers.format(value)}
                  </Text>
                  <Text
                    style={[styles.queueLink, value === 0 && styles.queueDone]}
                  >
                    {value > 0 ? 'Xử lý ngay ›' : 'Đã xử lý hết'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {stats && (
          <>
            <Text accessibilityRole="header" style={styles.section}>
              Toàn trang
            </Text>
            <View style={styles.totals}>
              {metrics.map(({ key, label, a11y }) => (
                <View
                  key={key}
                  accessible
                  accessibilityLabel={`${a11y}: ${numbers.format(stats[key])}`}
                  style={styles.total}
                >
                  <Text style={styles.totalValue}>
                    {numbers.format(stats[key])}
                  </Text>
                  <Text style={styles.totalLabel}>{label}</Text>
                </View>
              ))}
            </View>
          </>
        )}
        <View style={styles.card}>
          <Text style={styles.cardKicker}>Bài viết theo chuyên mục</Text>
          <Text accessibilityRole="header" style={styles.cardTitle}>
            Chuyên mục nào nhiều bài nhất?
          </Text>
          {categoryError ? (
            <View style={styles.errorBox}>
              <Notice message={categoryError} />
              <TextButton label="Thử lại" icon="refresh-cw" onPress={reload} />
            </View>
          ) : categories ? (
            <CategoryDonut categories={categories} />
          ) : (
            <SkeletonGroup label="Đang tải biểu đồ" style={styles.skeleton}>
              <SkeletonBlock width={200} height={200} round={100} />
            </SkeletonGroup>
          )}
        </View>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { ...StyleSheet.flatten(text.caption), paddingHorizontal: 16 },
  errorBox: { gap: 4 },
  skeleton: { gap: 10 },
  totals: {
    flexDirection: 'row',
    borderRadius: 12,
    backgroundColor: ev.surface,
    paddingVertical: 14,
    paddingHorizontal: 6,
  },
  total: { flex: 1, alignItems: 'center', gap: 2 },
  totalValue: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    color: ev.ink,
    fontVariant: ['tabular-nums'],
  },
  totalLabel: {
    fontSize: 12,
    lineHeight: 16,
    color: ev.muted,
    textAlign: 'center',
  },
  card: {
    borderRadius: 16,
    backgroundColor: ev.surface,
    padding: 16,
    paddingTop: 18,
    gap: 2,
  },
  cardKicker: { ...StyleSheet.flatten(text.caption), color: ev.muted },
  cardTitle: {
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '700',
    color: ev.ink,
    marginBottom: 8,
  },
  attentionValue: { color: colors.amber },
  queues: { flexDirection: 'row', gap: 10 },
  queue: {
    flex: 1,
    minHeight: 104,
    borderRadius: 12,
    backgroundColor: ev.surface,
    padding: 14,
    justifyContent: 'space-between',
  },
  queuePressed: { backgroundColor: ev.subtleSurface },
  queueLabel: { fontSize: 13, lineHeight: 18, color: ev.muted },
  queueValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: ev.ink,
    fontVariant: ['tabular-nums'],
  },
  queueDone: { color: ev.muted, fontWeight: '400' },
  queueLink: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.accent,
  },
});

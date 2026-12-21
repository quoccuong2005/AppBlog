import React, { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { adminUserApi, type AdminStats } from '../../api/adminUser.api';
import { errorMessage } from '../../api/client';
import { LoadingRows } from '../../components/LoadingRows';
import { MenuRow } from '../../components/MenuRow';
import {
  Content,
  Icon,
  Notice,
  Screen,
  shared,
  TextButton,
  type IconName,
} from '../../components/ui';
import type { AdminStackParams } from '../../navigation/types';
import { colors, type } from '../../theme';

const metrics: {
  key: Exclude<keyof AdminStats, 'users'>;
  label: string;
  icon: IconName;
  attention?: boolean;
}[] = [
  { key: 'posts', label: 'Bài viết', icon: 'file-text' },
  { key: 'comments', label: 'Bình luận', icon: 'message-circle' },
  {
    key: 'pendingPosts',
    label: 'Bài chờ duyệt',
    icon: 'clock',
    attention: true,
  },
  {
    key: 'pendingReports',
    label: 'Báo cáo tồn đọng',
    icon: 'flag',
    attention: true,
  },
];
const numbers = new Intl.NumberFormat('vi-VN');

export function AdminDashboardScreen({
  navigation,
}: NativeStackScreenProps<AdminStackParams, 'AdminDashboard'>) {
  const request = useRef<AbortController | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError('');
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

  useFocusEffect(useCallback(() => {
    reload();
    return () => request.current?.abort();
  }, [reload]));

  return (
    <Screen
      title="Bảng quản trị"
      back={() => navigation.getParent()?.goBack()}
      bottom
    >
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
        <Text accessibilityRole="header" style={type.heading}>
          Tổng quan hệ thống
        </Text>
        {error && (
          <>
            <Notice message={error} />
            <TextButton label="Thử lại" onPress={reload} />
          </>
        )}
        {loading && !stats && <LoadingRows />}
        {stats && (
          <>
            <View style={styles.hero}>
              <View style={shared.grow}>
                <Text style={styles.heroLabel}>Tổng người dùng</Text>
                <Text style={styles.heroNumber}>
                  {numbers.format(stats.users)}
                </Text>
              </View>
              <View style={styles.heroIcon}>
                <Icon name="users" size={27} color={colors.lilac} />
              </View>
            </View>
            <View style={styles.grid}>
              {metrics.map(({ key, label, icon, attention }) => (
                <View style={[shared.card, styles.metric]} key={key}>
                  <View
                    style={[styles.metricIcon, attention && styles.attention]}
                  >
                    <Icon
                      name={icon}
                      size={18}
                      color={attention ? colors.amber : colors.accent}
                    />
                  </View>
                  <Text style={type.heading}>{numbers.format(stats[key])}</Text>
                  <Text style={type.muted}>{label}</Text>
                </View>
              ))}
            </View>
          </>
        )}
        <MenuRow
          title="Quản lý người dùng"
          detail="Tìm kiếm, khóa hoặc mở khóa tài khoản"
          icon="users"
          onPress={() => navigation.navigate('AdminUsers')}
        />
        <MenuRow
          title="Kiểm duyệt bài viết"
          detail="Duyệt, từ chối, ẩn hoặc xoá bài viết"
          icon="check-square"
          onPress={() => navigation.navigate('AdminPostApproval')}
        />
        <MenuRow title="Quản lý báo cáo" detail="Xem và xử lý báo cáo" icon="flag" onPress={() => navigation.navigate('AdminReports')} />
        <MenuRow title="Quản lý bình luận" detail="Xem và xóa bình luận" icon="message-circle" onPress={() => navigation.navigate('AdminComments')} />
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.hero,
    borderRadius: 22,
    padding: 21,
    minHeight: 121,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroLabel: {
    color: colors.lilac,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  heroNumber: {
    color: colors.surface,
    fontSize: 39,
    lineHeight: 49,
    letterSpacing: -1.2,
    fontWeight: '800',
  },
  heroIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#3D2A58',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { flexBasis: '46%', flexGrow: 1, gap: 4 },
  metricIcon: {
    width: 37,
    height: 37,
    borderRadius: 11,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  attention: { backgroundColor: colors.amberBg },
});

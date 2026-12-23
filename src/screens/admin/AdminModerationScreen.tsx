import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { adminUserApi, type AdminStats } from '../../api/adminUser.api';
import { Screen } from '../../components/ui';
import { COMPACT_FONT_SCALE, ev } from '../../design/tokens';
import type { AdminFeedProps } from '../../navigation/feedTypes';
import type { ModerationSection } from '../../navigation/types';
import { AdminCommentsScreen } from './AdminCommentsScreen';
import { AdminPostApprovalScreen } from './AdminPostApprovalScreen';
import { AdminReportsScreen } from './AdminReportsScreen';

const SECTIONS: {
  key: ModerationSection;
  label: string;
  count?: 'pendingPosts' | 'pendingReports';
}[] = [
  { key: 'posts', label: 'Bài viết', count: 'pendingPosts' },
  { key: 'reports', label: 'Báo cáo', count: 'pendingReports' },
  { key: 'comments', label: 'Bình luận' },
];

/**
 * Admin home: one queue for everything waiting on a moderator, split into
 * posts, reports and comments. The tab badge shows what is still pending.
 */
export function AdminModerationScreen({
  navigation,
  route,
}: AdminFeedProps<'AdminModeration'>) {
  const requested = route.params?.section;
  const [section, setSection] = useState<ModerationSection>(
    requested ?? 'posts',
  );
  // Opened from Tổng quan with a section: show it, then clear the param so
  // the same link works again after the admin switched sections by hand.
  useEffect(() => {
    if (requested) {
      setSection(requested);
      navigation.setParams({ section: undefined });
    }
  }, [navigation, requested]);

  const request = useRef<AbortController | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const loadCounts = useCallback(() => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    adminUserApi
      .stats(controller.signal)
      .then(result => {
        if (!controller.signal.aborted) {
          setStats(result);
        }
      })
      // Counts are a hint only; each list shows its own load errors.
      .catch(() => undefined);
  }, []);
  useFocusEffect(
    useCallback(() => {
      loadCounts();
      return () => request.current?.abort();
    }, [loadCounts]),
  );

  const pending = stats ? stats.pendingPosts + stats.pendingReports : 0;
  useEffect(() => {
    navigation.setOptions({
      tabBarBadge: pending > 0 ? pending : undefined,
      tabBarAccessibilityLabel:
        pending > 0
          ? `Kiểm duyệt, ${pending} mục chờ xử lý, tab, 1 of 4`
          : undefined,
    });
  }, [navigation, pending]);

  return (
    <Screen
      title="Kiểm duyệt"
      subtitle={
        stats
          ? pending > 0
            ? `${pending} mục đang chờ xử lý`
            : 'Không có mục nào đang chờ'
          : undefined
      }
      bottom
    >
      <View style={styles.sections} accessibilityRole="tablist">
        {SECTIONS.map(item => {
          const active = item.key === section;
          const count = item.count && stats ? stats[item.count] : 0;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={
                count > 0 ? `${item.label}, ${count} đang chờ` : item.label
              }
              onPress={() => setSection(item.key)}
              style={styles.section}
            >
              <View style={styles.sectionInner}>
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                  style={[styles.label, active && styles.labelActive]}
                >
                  {item.label}
                </Text>
                {count > 0 && (
                  <View style={[styles.count, active && styles.countActive]}>
                    <Text
                      maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                      style={[
                        styles.countText,
                        active && styles.countTextActive,
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                )}
              </View>
              <View style={[styles.underline, active && styles.underlineOn]} />
            </Pressable>
          );
        })}
      </View>
      {section === 'posts' ? (
        <AdminPostApprovalScreen embedded onChanged={loadCounts} />
      ) : section === 'reports' ? (
        <AdminReportsScreen embedded onChanged={loadCounts} />
      ) : (
        <AdminCommentsScreen embedded />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sections: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: ev.controlBorder,
    paddingHorizontal: 8,
  },
  section: { flex: 1, minHeight: 44, justifyContent: 'flex-end' },
  sectionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: ev.muted },
  labelActive: { color: ev.ink, fontWeight: '700' },
  count: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: '#E5E5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countActive: { backgroundColor: ev.ink },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: ev.ink,
    fontVariant: ['tabular-nums'],
  },
  countTextActive: { color: ev.surface },
  underline: { height: 2, marginHorizontal: 12, borderRadius: 1 },
  underlineOn: { backgroundColor: ev.ink },
});

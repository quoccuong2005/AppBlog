import { useIsFocused, useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { isTrue } from '../api/models';
import { notificationsApi, type Notification } from '../api/notifications.api';
import { LoadingRows } from '../components/LoadingRows';
import {
  EmptyState,
  Icon,
  Notice,
  Screen,
  shared,
  TextButton,
  type IconName,
} from '../components/ui';
import { ev, HEADING_FONT_SCALE, space } from '../design/tokens';
import { usePagedList } from '../hooks/usePagedList';
import { useSubmission } from '../hooks/useSubmission';
import type { FeedTabProps } from '../navigation/feedTypes';
import { colors, spacing } from '../theme';

const listNotifications = (
  page: number,
  limit: number,
  _query: string,
  signal: AbortSignal,
) => notificationsApi.list(page, limit, signal);

function notificationDate(value?: string) {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? ''
    : date.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
}

function approvedPostId(notification: Notification) {
  if (notification.type !== 'post_approved') {
    return undefined;
  }
  const id = notification.ref_id;
  const postId = typeof id === 'string' && /^\d+$/.test(id) ? Number(id) : id;
  return typeof postId === 'number' &&
    Number.isSafeInteger(postId) &&
    postId > 0
    ? postId
    : undefined;
}

type NotificationsScreenProps = {
  unread: number;
  onRead: () => void;
};

export function NotificationsScreen({
  unread,
  onRead,
}: NotificationsScreenProps) {
  const list = usePagedList(listNotifications);
  const mutation = useSubmission();
  const navigation =
    useNavigation<FeedTabProps<'Notifications'>['navigation']>();
  const isFocused = useIsFocused();
  const lastVisibleUnread = useRef(unread);
  const { reload } = list;
  const loadedUnread = list.items.filter(item => !isTrue(item.is_read)).length;

  useEffect(() => {
    if (isFocused) {
      const previousUnread = lastVisibleUnread.current;
      lastVisibleUnread.current = unread;
      if (unread > previousUnread) {
        reload();
      }
    }
  }, [isFocused, reload, unread]);

  function openNotification(notification: Notification, postId?: number) {
    if (postId !== undefined) {
      navigation.navigate('PostDetail', { postId });
    }
    if (isTrue(notification.is_read)) {
      return;
    }
    mutation.submit(async () => {
      await notificationsApi.read(notification.id);
      list.setItems(items =>
        items.map(item =>
          item.id === notification.id ? { ...item, is_read: true } : item,
        ),
      );
      onRead();
    });
  }

  function markAllRead() {
    mutation.submit(async () => {
      await notificationsApi.readAll();
      list.setItems(items => items.map(item => ({ ...item, is_read: true })));
      onRead();
    });
  }

  return (
    <Screen>
      <FlatList
        style={shared.contentWidth}
        contentContainerStyle={[shared.list, styles.list]}
        data={list.items}
        keyExtractor={item => String(item.id)}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReachedThreshold={0.35}
        onEndReached={list.loadMore}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.titleText}>
                <Text
                  accessibilityRole="header"
                  maxFontSizeMultiplier={HEADING_FONT_SCALE}
                  style={styles.pageTitle}
                >
                  Thông báo
                </Text>
                {list.items.length > 0 ? (
                  <Text style={styles.pageSubtitle}>
                    {loadedUnread
                      ? `${loadedUnread} chưa đọc trong danh sách`
                      : 'Đã đọc các mục hiển thị'}
                  </Text>
                ) : null}
              </View>
              {list.items.length > 0 ? (
                <TextButton
                  label="Đọc tất cả"
                  onPress={markAllRead}
                  disabled={mutation.busy || list.mode !== 'ready'}
                />
              ) : null}
            </View>
            {list.error && <Notice message={list.error} />}
            {mutation.error && <Notice message={mutation.error} />}
            {list.error && (
              <TextButton
                label="Thử lại"
                icon="refresh-cw"
                onPress={list.reload}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <LoadingRows count={5} />
          ) : list.error ? undefined : (
            <EmptyState
              icon="inbox"
              title="Chưa có thông báo"
              detail="Khi bài viết của bạn được duyệt hoặc có cập nhật mới, thông báo sẽ xuất hiện ở đây."
            />
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} />
          ) : undefined
        }
        renderItem={({ item }) => {
          const read = isTrue(item.is_read);
          const postId = approvedPostId(item);
          const opensPost = postId !== undefined;
          const look = notificationLook(item.type, read);
          return (
            <Pressable
              accessibilityRole={opensPost || !read ? 'button' : undefined}
              accessibilityHint={
                opensPost ? 'Mở bài viết' : read ? undefined : 'Đánh dấu đã đọc'
              }
              accessibilityState={{ selected: !read }}
              disabled={
                (!opensPost && read) || mutation.busy || list.mode !== 'ready'
              }
              onPress={() => openNotification(item, postId)}
              style={({ pressed }) => [
                styles.notification,
                !read && styles.unread,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.mark, { backgroundColor: look.bg }]}>
                <Icon name={look.icon} color={look.fg} size={18} />
              </View>
              <View style={styles.body}>
                {item.title?.trim() ? (
                  <Text style={styles.message}>
                    <Text style={styles.titleInline}>{item.title}</Text>
                    {` ${item.message ?? ''}`}
                  </Text>
                ) : (
                  <Text style={[styles.title, !read && styles.titleUnread]}>
                    {item.message}
                  </Text>
                )}
                {item.created_at && (
                  <Text style={styles.date}>
                    {notificationDate(item.created_at)}
                  </Text>
                )}
              </View>
              <View style={styles.trail}>
                {!read && (
                  <View
                    style={styles.dot}
                    accessible
                    accessibilityLabel="Chưa đọc"
                  />
                )}
                {opensPost && (
                  <Icon name="chevron-right" size={18} color={ev.soft} />
                )}
              </View>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

/** Icon and tint per notification type; unknown types fall back to a bell. */
function notificationLook(
  kind: string | undefined,
  read: boolean,
): { icon: IconName; fg: string; bg: string } {
  if (kind === 'post_approved') {
    return { icon: 'check-circle', fg: ev.success, bg: ev.successBg };
  }
  if (kind?.includes('reject')) {
    return { icon: 'x-circle', fg: ev.danger, bg: ev.dangerBg };
  }
  if (kind?.includes('comment')) {
    return { icon: 'message-circle', fg: ev.accent, bg: ev.neutralBg };
  }
  return {
    icon: 'bell',
    fg: read ? ev.muted : ev.accent,
    bg: ev.neutralBg,
  };
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  header: {
    gap: space.sm,
    paddingBottom: space.xs,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingTop: space.sm,
  },
  titleText: { flex: 1, gap: 2 },
  pageTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: ev.ink,
  },
  pageSubtitle: { fontSize: 13, lineHeight: 18, color: ev.muted },
  notification: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  // Unread rows sit on a grey wash that runs edge to edge.
  unread: {
    backgroundColor: ev.highlight,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
  },
  mark: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 15, lineHeight: 20, color: ev.ink },
  titleUnread: { fontWeight: '600' },
  message: { fontSize: 15, lineHeight: 20, color: ev.ink },
  titleInline: { fontWeight: '700' },
  date: { fontSize: 13, lineHeight: 18, color: ev.muted, marginTop: 3 },
  trail: { alignItems: 'center', paddingTop: 6, gap: space.xs },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: ev.accent,
  },
  pressed: { opacity: 0.6 },
  footer: { marginVertical: 12 },
});

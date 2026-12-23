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
import { PageHeader } from '../design/PageHeader';
import { ev, space, text } from '../design/tokens';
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
            <PageHeader
              title="Thông báo"
              subtitle={
                list.items.length > 0
                  ? loadedUnread
                    ? `${loadedUnread} chưa đọc trong danh sách`
                    : 'Đã đọc các mục hiển thị'
                  : undefined
              }
              action={
                list.items.length > 0 ? (
                  <TextButton
                    label="Đọc tất cả"
                    icon="check-circle"
                    onPress={markAllRead}
                    disabled={mutation.busy || list.mode !== 'ready'}
                  />
                ) : undefined
              }
            />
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
                  <>
                    <Text style={[styles.title, !read && styles.titleUnread]}>
                      {item.title}
                    </Text>
                    <Text style={styles.message}>{item.message}</Text>
                  </>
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
  header: { paddingBottom: space.xs, gap: space.sm },
  notification: {
    flexDirection: 'row',
    gap: space.sm,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  // Unread rows sit on a grey wash that runs edge to edge.
  unread: {
    backgroundColor: ev.highlight,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
  },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 16, lineHeight: 22, fontWeight: '500', color: ev.ink },
  titleUnread: { fontWeight: '600' },
  message: {
    ...StyleSheet.flatten(text.body),
    fontSize: 15,
    lineHeight: 21,
    color: ev.muted,
  },
  date: { ...StyleSheet.flatten(text.caption), color: ev.soft, marginTop: 4 },
  trail: { alignItems: 'center', justifyContent: 'center', gap: space.xs },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: ev.accent,
  },
  pressed: { opacity: 0.6 },
  footer: { marginVertical: 12 },
});

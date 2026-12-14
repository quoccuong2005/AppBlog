import React from 'react';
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
} from '../components/ui';
import { usePagedList } from '../hooks/usePagedList';
import { useSubmission } from '../hooks/useSubmission';
import { colors, type } from '../theme';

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

export function NotificationsScreen() {
  const list = usePagedList(listNotifications);
  const mutation = useSubmission();
  const unread = list.items.filter(item => !isTrue(item.is_read)).length;

  function markRead(notification: Notification) {
    mutation.submit(async () => {
      await notificationsApi.read(notification.id);
      list.setItems(items =>
        items.map(item =>
          item.id === notification.id ? { ...item, is_read: true } : item,
        ),
      );
    });
  }

  function markAllRead() {
    mutation.submit(async () => {
      await notificationsApi.readAll();
      list.setItems(items => items.map(item => ({ ...item, is_read: true })));
    });
  }

  return (
    <Screen>
      <FlatList
        style={shared.contentWidth}
        contentContainerStyle={shared.list}
        data={list.items}
        keyExtractor={item => String(item.id)}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReachedThreshold={0.35}
        onEndReached={list.loadMore}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Text
                accessibilityRole="header"
                style={[type.display, shared.grow]}
              >
                Thông báo
              </Text>
              <View style={styles.headerMark}>
                <Icon name="bell" size={24} />
              </View>
            </View>
            {list.items.length > 0 && (
              <View style={styles.toolbar}>
                <Text style={[type.muted, shared.grow]}>
                  {unread
                    ? `${unread} chưa đọc trong danh sách`
                    : 'Đã đọc các mục hiển thị'}
                </Text>
                <View style={styles.readAction}>
                  <TextButton
                    label="Đọc tất cả"
                    onPress={markAllRead}
                    disabled={mutation.busy || list.mode !== 'ready'}
                  />
                </View>
              </View>
            )}
            {list.error && <Notice message={list.error} />}
            {mutation.error && <Notice message={mutation.error} />}
            {list.error && <TextButton label="Thử lại" onPress={list.reload} />}
          </View>
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <LoadingRows />
          ) : list.error ? undefined : (
            <View style={[shared.card, styles.emptyCard]}>
              <EmptyState
                icon="inbox"
                title="Chưa có thông báo"
                detail="Thông báo mới sẽ xuất hiện ở đây."
              />
            </View>
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} />
          ) : undefined
        }
        renderItem={({ item }) => {
          const read = isTrue(item.is_read);
          return (
            <Pressable
              accessibilityRole={read ? undefined : 'button'}
              accessibilityHint={read ? undefined : 'Đánh dấu đã đọc'}
              disabled={read || mutation.busy || list.mode !== 'ready'}
              onPress={() => markRead(item)}
              style={({ pressed }) => [
                shared.card,
                styles.notification,
                !read && styles.unread,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.mark}>
                <Icon
                  name="bell"
                  color={read ? colors.muted : colors.accent}
                  size={19}
                />
              </View>
              <View style={shared.grow}>
                <Text style={type.title}>{item.title}</Text>
                <Text style={type.muted}>{item.message}</Text>
                {item.created_at && (
                  <Text style={[type.small, styles.date]}>
                    {notificationDate(item.created_at)}
                  </Text>
                )}
              </View>
              {!read && <View style={styles.dot} />}
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 16, paddingBottom: 8, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerMark: {
    width: 53,
    height: 53,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: colors.lavender,
  },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  readAction: {
    borderRadius: 22,
    backgroundColor: colors.lavender,
    paddingHorizontal: 12,
  },
  emptyCard: { paddingVertical: 24 },
  notification: { flexDirection: 'row', gap: 12 },
  unread: { borderColor: '#DED1FA', backgroundColor: colors.violetWash },
  mark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.lavender,
    alignItems: 'center',
    justifyContent: 'center',
  },
  date: { marginTop: 5 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    marginTop: 9,
  },
  pressed: { opacity: 0.75 },
  footer: { marginVertical: 12 },
});

// [TV2] Kiểm duyệt bài viết (Admin): lọc theo trạng thái, duyệt, từ chối kèm lý do, ẩn, xoá.
import React, { useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { adminPostApi } from '../../api/adminPost.api';
import { errorMessage } from '../../api/client';
import type { FeedPost, PostStatus } from '../../api/feed.models';
import { useAuth } from '../../auth/AuthContext';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { isImageUrl, PostImage } from '../../components/feed/PostImage';
import { ReasonSheet } from '../../components/feed/ReasonSheet';
import {
  SegmentedTabs,
  type SegmentOption,
} from '../../components/feed/SegmentedTabs';
import { LoadingRows } from '../../components/LoadingRows';
import {
  EmptyState,
  Icon,
  Notice,
  ScreenBody,
  shared,
  TextButton,
  type IconName,
} from '../../components/ui';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useFeedList } from '../../hooks/useFeedList';
import { invalidateFeed, useReloadOnFeedChange } from '../../hooks/useFeedSync';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParams } from '../../navigation/types';
import type { EmbeddedModerationProps } from './moderationTypes';
import { StatusBadge, type BadgeTone } from '../../design/Badge';
import { SearchBar } from '../../design/SearchBar';
import { ev, radius, space, text } from '../../design/tokens';
import { colors } from '../../theme';
import { STATUS_LABEL, timeAgo } from '../../utils/postFormat';

const STATUS_TABS: SegmentOption<PostStatus>[] = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Từ chối' },
  { key: 'hidden', label: 'Đã ẩn' },
];

const REJECT_PRESETS = [
  'Nội dung quá ngắn',
  'Sai danh mục',
  'Ảnh bìa không phù hợp',
  'Trùng lặp bài đã có',
  'Vi phạm tiêu chuẩn cộng đồng',
];

const STATUS_META: Record<PostStatus, { tone: BadgeTone; icon: IconName }> = {
  pending: { tone: 'warning', icon: 'clock' },
  approved: { tone: 'success', icon: 'check-circle' },
  rejected: { tone: 'danger', icon: 'x-circle' },
  hidden: { tone: 'neutral', icon: 'eye-off' },
};

export function AdminPostApprovalScreen({
  embedded = false,
  onChanged,
}: EmbeddedModerationProps) {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const { state } = useAuth();
  const isAdmin = state.user?.role === 'admin';
  const [status, setStatus] = useState<PostStatus>('pending');
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 400);
  const [rejecting, setRejecting] = useState<FeedPost | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const list = useFeedList(
    (page, signal) =>
      adminPostApi.list({ page, status, search: debounced }, signal),
    `${status}|${debounced}`,
    { enabled: isAdmin },
  );

  // Quay lại sau khi thao tác ở PostDetail (ghim/ẩn/xoá) -> tải lại danh sách.
  const markFeedSeen = useReloadOnFeedChange(() => {
    if (isAdmin) {
      list.silentReload();
    }
  });

  // Xoá khỏi danh sách (giảm total để phân trang không bỏ sót) và báo các feed khác tải lại.
  const removeLocal = (id: number) => {
    list.removeItem(id);
    invalidateFeed();
    markFeedSeen();
    onChanged?.();
  };

  const withBusy = async (id: number, task: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await task();
      removeLocal(id);
    } catch (failure) {
      Alert.alert('Thao tác thất bại', errorMessage(failure));
    } finally {
      setBusyId(null);
    }
  };

  const onReject = async (reason: string) => {
    if (!rejecting) {
      return;
    }
    await adminPostApi.reject(rejecting.id, reason); // lỗi -> ReasonSheet hiện thông báo
    removeLocal(rejecting.id);
    setRejecting(null);
  };

  const confirmDelete = (post: FeedPost) =>
    Alert.alert('Xoá bài viết?', `"${post.title}" sẽ bị xoá vĩnh viễn.`, [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: () => withBusy(post.id, () => adminPostApi.remove(post.id)),
      },
    ]);

  const openPost = (post: FeedPost) =>
    navigation.navigate('PostDetail', { slug: post.slug, fallbackPost: post });

  if (!isAdmin) {
    return (
      <ScreenBody embedded={embedded} title="Kiểm duyệt bài viết" bottom>
        <EmptyState
          icon="slash"
          title="Không có quyền truy cập"
          detail="Chỉ quản trị viên mới xem được trang này."
        />
      </ScreenBody>
    );
  }

  return (
    <ScreenBody embedded={embedded} title="Kiểm duyệt bài viết" bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={[shared.list, styles.rows]}
        keyboardShouldPersistTaps="handled"
        keyExtractor={post => String(post.id)}
        ListHeaderComponent={
          <View style={styles.header}>
            <SearchBar
              label="Tìm theo tiêu đề"
              placeholder="Tìm theo tiêu đề bài viết"
              value={search}
              onChangeText={setSearch}
            />
            <SegmentedTabs
              options={STATUS_TABS}
              value={status}
              onChange={setStatus}
            />
            {!list.loading && !list.error && (
              <Text style={text.caption}>
                {`${list.total} bài viết ${STATUS_LABEL[status].toLowerCase()}`}
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          list.loading ? (
            <LoadingRows />
          ) : list.error ? (
            <View style={styles.errorBox}>
              <Notice message={list.error} />
              <TextButton
                label="Thử lại"
                icon="refresh-cw"
                onPress={list.reload}
              />
            </View>
          ) : (
            <EmptyState
              icon="check-circle"
              title={
                status === 'pending'
                  ? 'Không còn bài chờ duyệt'
                  : 'Không có bài viết'
              }
            />
          )
        }
        ListFooterComponent={
          <FeedFooter
            loadingMore={list.loadingMore}
            hasMore={list.hasMore}
            count={list.items.length}
            error={list.loadMoreError}
            onRetry={list.retryLoadMore}
          />
        }
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={list.refresh}
            colors={[colors.accent]}
            tintColor={colors.accent}
          />
        }
        renderItem={({ item }) => {
          const busy = busyId === item.id;
          const meta = item.status ? STATUS_META[item.status] : undefined;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mở bài ${item.title}`}
              onPress={() => openPost(item)}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
              ]}
            >
              <View style={styles.topRow}>
                <View style={styles.info}>
                  <View style={styles.metaRow}>
                    {item.status && meta && (
                      <StatusBadge
                        label={STATUS_LABEL[item.status]}
                        tone={meta.tone}
                        icon={meta.icon}
                      />
                    )}
                    <Text style={styles.time}>{timeAgo(item.created_at)}</Text>
                  </View>
                  <Text style={styles.title} numberOfLines={3}>
                    {item.title}
                  </Text>
                  <Text style={text.caption} numberOfLines={1}>
                    {`${item.author_name ?? 'Ẩn danh'} trong ${
                      item.category_name ?? 'Chưa phân loại'
                    }`}
                  </Text>
                </View>
                {isImageUrl(item.thumbnail) && (
                  <PostImage uri={item.thumbnail} style={styles.thumb} />
                )}
              </View>

              {item.status === 'rejected' && item.reject_reason && (
                <View style={styles.reasonBox}>
                  <Icon name="alert-triangle" size={14} color={ev.danger} />
                  <Text style={styles.reason}>
                    Lý do từ chối: {item.reject_reason}
                  </Text>
                </View>
              )}

              <View style={styles.actions}>
                {item.status === 'pending' && (
                  <>
                    <Action
                      label="Duyệt bài"
                      icon="check"
                      tone="success"
                      disabled={busy}
                      onPress={() =>
                        withBusy(item.id, () => adminPostApi.approve(item.id))
                      }
                    />
                    <Action
                      label="Từ chối"
                      icon="x"
                      tone="danger"
                      disabled={busy}
                      onPress={() => setRejecting(item)}
                    />
                  </>
                )}
                {item.status === 'rejected' && (
                  <Action
                    label="Duyệt lại"
                    icon="check"
                    tone="success"
                    disabled={busy}
                    onPress={() =>
                      withBusy(item.id, () => adminPostApi.approve(item.id))
                    }
                  />
                )}
                {(item.status === 'approved' || item.status === 'hidden') && (
                  <Action
                    label={item.status === 'approved' ? 'Ẩn bài' : 'Hiện lại'}
                    icon={item.status === 'approved' ? 'eye-off' : 'eye'}
                    tone={item.status === 'approved' ? 'warning' : 'accent'}
                    disabled={busy}
                    onPress={() =>
                      withBusy(item.id, () => adminPostApi.toggleHide(item.id))
                    }
                  />
                )}
                <Action
                  label="Xoá"
                  icon="trash-2"
                  tone="neutral"
                  compact
                  disabled={busy}
                  onPress={() => confirmDelete(item)}
                />
              </View>
            </Pressable>
          );
        }}
      />
      <ReasonSheet
        visible={rejecting !== null}
        title="Từ chối bài viết"
        description={
          rejecting
            ? `Lý do sẽ được gửi tới tác giả của "${rejecting.title}".`
            : undefined
        }
        presets={REJECT_PRESETS}
        confirmLabel="Từ chối"
        onCancel={() => setRejecting(null)}
        onSubmit={onReject}
      />
    </ScreenBody>
  );
}

type Tone = 'success' | 'danger' | 'warning' | 'accent' | 'neutral';

const TONES: Record<Tone, { color: string; background: string }> = {
  success: { color: colors.success, background: colors.successBg },
  danger: { color: colors.danger, background: colors.dangerBg },
  warning: { color: colors.amber, background: colors.amberBg },
  accent: { color: colors.accentDark, background: colors.lavender },
  neutral: { color: colors.muted, background: ev.neutralBg },
};

function Action({
  label,
  icon,
  tone,
  compact = false,
  disabled,
  onPress,
}: {
  label: string;
  icon: IconName;
  tone: Tone;
  compact?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const { color, background } = TONES[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        compact ? styles.compact : shared.grow,
        { backgroundColor: background },
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Icon name={icon} size={16} color={color} />
      {!compact && <Text style={[text.label, { color }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 0 },
  header: { gap: space.sm, paddingTop: space.xs, paddingBottom: space.xxs },
  errorBox: { gap: space.xxs },
  card: {
    gap: space.sm,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  cardPressed: { opacity: 0.6 },
  topRow: { flexDirection: 'row', gap: space.sm },
  thumb: { width: 72, height: 72, borderRadius: radius.md },
  info: { flex: 1, gap: 6 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  time: { ...StyleSheet.flatten(text.caption), color: ev.soft },
  title: { ...StyleSheet.flatten(text.title) },
  reasonBox: {
    flexDirection: 'row',
    gap: space.xs,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: ev.dangerBg,
  },
  reason: { flex: 1, color: ev.danger, fontSize: 14, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: space.xs },
  action: {
    minHeight: 40,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  compact: { width: 48 },
  dim: { opacity: 0.6 },
});

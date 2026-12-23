import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { adminCommentApi } from '../../api/adminComment.api';
import { commentApi } from '../../api/comment.api';
import type { AdminComment } from '../../api/adminComment.models';
import { useAuth } from '../../auth/AuthContext';
import {
  Avatar,
  EmptyState,
  Field,
  Icon,
  Notice,
  ScreenBody,
  shared,
  TextButton,
} from '../../components/ui';
import { ListSkeleton } from '../../design/Skeleton';
import { ev, space } from '../../design/tokens';
import { usePagedList } from '../../hooks/usePagedList';
import { useSubmission } from '../../hooks/useSubmission';
import { colors } from '../../theme';
import type { EmbeddedModerationProps } from './moderationTypes';
import { timeAgo } from '../../utils/postFormat';

export function AdminCommentsScreen({
  embedded = false,
}: EmbeddedModerationProps = {}) {
  const { state } = useAuth();
  const isAdmin = state.user?.role === 'admin';
  const [postInput, setPostInput] = useState('');
  const [postFilter, setPostFilter] = useState('');
  const postFilterRef = useRef(postFilter);
  postFilterRef.current = postFilter;
  const listLoader = useCallback(
    (page: number, limit: number, query: string, signal: AbortSignal) =>
      isAdmin
        ? adminCommentApi.list(page, limit, query, signal)
        : Promise.resolve({ items: [], hasNext: false }),
    [isAdmin],
  );
  const list = usePagedList(listLoader, postFilter);
  const mutation = useSubmission();
  const validFilter = !postInput.trim() || /^[1-9]\d*$/.test(postInput.trim());
  const applyFilter = () => {
    if (validFilter) setPostFilter(postInput.trim());
  };
  const remove = (item: AdminComment) =>
    Alert.alert('Xóa bình luận?', `Bình luận #${item.id} sẽ bị xóa.`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () =>
          mutation.submit(async () => {
            await adminCommentApi.remove(item.id);
            if (postFilterRef.current === postFilter) await list.reload();
          }),
      },
    ]);
  // PATCH /comments/:id/hide toggles is_hidden and emits delete_comment/show_comment to the post room.
  // Not retried automatically; the list reloads (current filter only) after success.
  const toggleHide = (item: AdminComment) => {
    const run = () =>
      mutation.submit(async () => {
        await commentApi.toggleHide(item.id);
        if (postFilterRef.current === postFilter) await list.reload();
      });
    if (item.hidden) {
      run();
      return;
    }
    Alert.alert(
      'Ẩn bình luận?',
      `Bình luận #${item.id} sẽ không còn hiển thị công khai.`,
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Ẩn', style: 'destructive', onPress: run },
      ],
    );
  };
  if (!isAdmin)
    return (
      <ScreenBody embedded={embedded} title="Quản lý bình luận" bottom>
        <EmptyState icon="slash" title="Không có quyền truy cập" />
      </ScreenBody>
    );
  return (
    <ScreenBody embedded={embedded} title="Quản lý bình luận" bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={[shared.list, styles.rows]}
        keyExtractor={item => String(item.id)}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.filterRow}>
              <View style={styles.filterField}>
                <Field
                  label="Lọc theo ID bài viết"
                  icon="hash"
                  keyboardType="number-pad"
                  value={postInput}
                  onChangeText={setPostInput}
                  placeholder="Để trống để xem tất cả"
                  returnKeyType="done"
                  onSubmitEditing={applyFilter}
                  error={
                    validFilter ? undefined : 'ID bài viết phải là số dương.'
                  }
                  helper={
                    postFilter ? `Đang lọc bài viết #${postFilter}` : undefined
                  }
                />
              </View>
              <RowButton
                label="Áp dụng"
                accessibilityLabel="Áp dụng bộ lọc"
                filled
                disabled={!validFilter}
                onPress={applyFilter}
              />
            </View>
            {list.error && (
              <View style={styles.errorBox}>
                <Notice message={list.error} />
                <TextButton
                  label="Thử lại bình luận quản trị"
                  icon="refresh-cw"
                  onPress={list.retry}
                />
              </View>
            )}
            {mutation.error && <Notice message={mutation.error} />}
          </View>
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <ListSkeleton
              variant="comment"
              count={4}
              label="Đang tải bình luận"
            />
          ) : list.error ? undefined : (
            <EmptyState
              icon="message-circle"
              title="Không có bình luận"
              detail={
                postFilter
                  ? `Bài viết #${postFilter} chưa có bình luận.`
                  : undefined
              }
            />
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator color={colors.accent} style={styles.footer} />
          ) : list.failedMode === 'more' ? (
            <TextButton
              label="Thử tải thêm bình luận"
              icon="refresh-cw"
              onPress={list.retryMore}
            />
          ) : undefined
        }
        renderItem={({ item }) => {
          const time = timeAgo(item.createdAt);
          return (
            <View style={styles.card}>
              <Avatar name={item.authorName ?? '?'} size={32} />
              <View style={styles.body}>
                <Text style={styles.byline} numberOfLines={1}>
                  <Text style={styles.author}>
                    {item.authorName ?? 'Không có tên tác giả'}
                  </Text>
                  {time ? ` · ${time}` : ''}
                </Text>
                <Text
                  style={[
                    styles.content,
                    item.hidden === true && styles.hiddenText,
                  ]}
                >
                  {item.content}
                </Text>
                {item.postId !== null && (
                  <Text style={styles.meta} numberOfLines={1}>
                    {`Trong bài: ${item.postTitle ?? `#${item.postId}`}`}
                  </Text>
                )}
                {item.parentId !== null && (
                  <View style={styles.metaRow}>
                    <Icon name="corner-down-right" size={13} color={ev.soft} />
                    <Text style={styles.meta}>
                      Trả lời bình luận #{item.parentId}
                    </Text>
                  </View>
                )}
                {item.hidden === true && (
                  <View style={styles.metaRow}>
                    <Icon name="eye-off" size={13} color={ev.muted} />
                    <Text style={styles.meta}>Đã ẩn</Text>
                  </View>
                )}
              </View>
              <View style={styles.actions}>
                {item.hidden !== null && (
                  <RowButton
                    label={item.hidden ? 'Hiện' : 'Ẩn'}
                    accessibilityLabel={
                      item.hidden
                        ? `Hiện bình luận #${item.id}`
                        : `Ẩn bình luận #${item.id}`
                    }
                    disabled={mutation.busy}
                    onPress={() => toggleHide(item)}
                  />
                )}
                <RowButton
                  label="Xóa"
                  accessibilityLabel={`Xóa bình luận #${item.id}`}
                  danger
                  disabled={mutation.busy}
                  onPress={() => remove(item)}
                />
              </View>
            </View>
          );
        }}
      />
    </ScreenBody>
  );
}
/** Outlined row action; `filled` for the filter's apply button. */
function RowButton({
  label,
  accessibilityLabel,
  filled = false,
  danger = false,
  disabled = false,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  filled?: boolean;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        filled && styles.buttonFilled,
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          filled && styles.buttonTextFilled,
          danger && styles.buttonTextDanger,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 0 },
  header: {
    gap: space.xs,
    paddingBottom: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  filterRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xs },
  filterField: { flex: 1 },
  errorBox: { gap: space.xxs },
  footer: { paddingVertical: space.md },
  card: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  body: { flex: 1, minWidth: 0, gap: 3 },
  byline: { fontSize: 15, lineHeight: 20, color: ev.muted },
  author: { fontWeight: '600', color: ev.ink },
  content: { fontSize: 15, lineHeight: 20, color: ev.ink },
  hiddenText: { color: ev.muted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { fontSize: 13, lineHeight: 18, color: ev.muted, flexShrink: 1 },
  actions: { gap: space.xs, alignItems: 'stretch' },
  button: {
    minHeight: 32,
    minWidth: 44,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonFilled: {
    minHeight: 44,
    marginTop: 26,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  buttonText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  buttonTextFilled: { fontSize: 15, color: colors.surface },
  buttonTextDanger: { color: colors.danger },
  dim: { opacity: 0.5 },
});

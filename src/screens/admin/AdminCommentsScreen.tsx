import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { StatusBadge } from '../../design/Badge';
import { ListSkeleton } from '../../design/Skeleton';
import { ev, space, text } from '../../design/tokens';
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
            </View>
            <TextButton
              label="Áp dụng bộ lọc"
              icon="filter"
              disabled={!validFilter}
              onPress={applyFilter}
            />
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
        renderItem={({ item }) => (
          <View
            style={[styles.card, item.hidden === true && styles.cardHidden]}
          >
            <View style={styles.topRow}>
              <Avatar name={item.authorName ?? '?'} size={32} />
              <View style={styles.grow}>
                <Text style={text.label} numberOfLines={1}>
                  {item.authorName ?? 'Không có tên tác giả'}
                </Text>
                <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
              </View>
              {item.hidden !== null && (
                <StatusBadge
                  label={item.hidden ? 'Đã ẩn' : 'Đang hiện'}
                  tone={item.hidden ? 'neutral' : 'success'}
                  icon={item.hidden ? 'eye-off' : 'eye'}
                />
              )}
            </View>
            <Text
              style={[text.body, item.hidden === true && styles.hiddenText]}
            >
              {item.content}
            </Text>
            {item.postId !== null && (
              <View style={styles.metaRow}>
                <Icon name="file-text" size={13} color={ev.soft} />
                <Text style={styles.meta} numberOfLines={1}>
                  Bài viết #{item.postId}
                  {item.postTitle ? `: ${item.postTitle}` : ''}
                </Text>
              </View>
            )}
            {item.parentId !== null && (
              <View style={styles.metaRow}>
                <Icon name="corner-down-right" size={13} color={ev.soft} />
                <Text style={styles.meta}>
                  Trả lời bình luận #{item.parentId}
                </Text>
              </View>
            )}
            <View style={styles.actions}>
              {item.hidden !== null && (
                <TextButton
                  label={item.hidden ? 'Hiện' : 'Ẩn'}
                  accessibilityLabel={
                    item.hidden
                      ? `Hiện bình luận #${item.id}`
                      : `Ẩn bình luận #${item.id}`
                  }
                  icon={item.hidden ? 'eye' : 'eye-off'}
                  tone="muted"
                  disabled={mutation.busy}
                  onPress={() => toggleHide(item)}
                />
              )}
              <TextButton
                label="Xóa"
                accessibilityLabel={`Xóa bình luận #${item.id}`}
                icon="trash-2"
                tone="danger"
                disabled={mutation.busy}
                onPress={() => remove(item)}
              />
            </View>
          </View>
        )}
      />
    </ScreenBody>
  );
}
const styles = StyleSheet.create({
  rows: { gap: 0 },
  header: { gap: space.xs, paddingBottom: space.xs },
  filterRow: { flexDirection: 'row' },
  filterField: { flex: 1 },
  errorBox: { gap: space.xxs },
  footer: { paddingVertical: space.md },
  card: {
    gap: space.xs,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  cardHidden: { opacity: 0.7 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grow: { flex: 1 },
  time: { ...StyleSheet.flatten(text.caption), color: ev.soft },
  hiddenText: { color: ev.muted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { ...StyleSheet.flatten(text.caption), flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md },
});

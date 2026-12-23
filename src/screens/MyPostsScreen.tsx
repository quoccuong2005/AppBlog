import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { categoryApi } from '../api/category.api';
import type { MyPostStatus, Post } from '../api/content.models';
import { postApi } from '../api/post.api';
import {
  Button,
  EmptyState,
  Icon,
  Notice,
  Screen,
  shared,
} from '../components/ui';
import { FilterChips, type FilterOption } from '../design/FilterChips';
import { ListSkeleton } from '../design/Skeleton';
import { ev, radius, space } from '../design/tokens';
import { usePagedList } from '../hooks/usePagedList';
import type { RootStackParams } from '../navigation/types';
import { colors, spacing } from '../theme';

type FilterValue = '' | MyPostStatus;

const FILTERS: FilterOption<FilterValue>[] = [
  { key: '', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Bị từ chối' },
  { key: 'hidden', label: 'Đã ẩn' },
];

/** Status as a coloured dot plus its name: colour is never the only cue. */
const STATUS_META: Record<Post['status'], { label: string; color: string }> = {
  pending: { label: 'Chờ duyệt', color: colors.amber },
  approved: { label: 'Đã duyệt', color: colors.success },
  rejected: { label: 'Bị từ chối', color: colors.danger },
  hidden: { label: 'Đã ẩn', color: colors.muted },
};

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleDateString('vi-VN');
}

export function MyPostsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const [filter, setFilter] = useState<FilterValue>('');
  const [categoryNames, setCategoryNames] = useState<Record<number, string>>(
    {},
  );

  useEffect(() => {
    const controller = new AbortController();
    categoryApi
      .list(controller.signal)
      .then(list => {
        if (controller.signal.aborted) {
          return;
        }
        const map: Record<number, string> = {};
        for (const item of list) {
          map[item.id] = item.name;
        }
        setCategoryNames(map);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const loadMyPosts = useCallback(
    (page: number, limit: number, query: string, signal: AbortSignal) => {
      const status = query ? (query as MyPostStatus) : undefined;
      return postApi.myPosts(page, limit, status, signal);
    },
    [],
  );

  const list = usePagedList<Post>(loadMyPosts, filter);
  const reloadRef = useRef(list.reload);
  reloadRef.current = list.reload;
  const focusedOnce = useRef(false);

  useFocusEffect(
    useCallback(() => {
      if (!focusedOnce.current) {
        focusedOnce.current = true;
        return;
      }
      reloadRef.current();
    }, []),
  );

  function renderPost({ item }: { item: Post }) {
    const status = STATUS_META[item.status];
    const canEdit = item.status === 'pending' || item.status === 'rejected';
    const categoryName =
      item.category_name ??
      (item.category_id !== undefined
        ? categoryNames[item.category_id]
        : undefined);
    const showUpdated =
      Boolean(item.updated_at) && item.updated_at !== item.created_at;

    const meta = [
      categoryName,
      formatDate(item.created_at),
      showUpdated && item.updated_at
        ? `sửa ${formatDate(item.updated_at)}`
        : null,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.metaCol}>
            <View
              style={styles.statusLine}
              accessible
              accessibilityLabel={`Trạng thái: ${status.label}${
                meta ? `. ${meta}` : ''
              }`}
            >
              <View style={[styles.dot, { backgroundColor: status.color }]} />
              <Text style={[styles.status, { color: status.color }]}>
                {status.label}
              </Text>
              {meta ? (
                <Text style={styles.meta} numberOfLines={1}>
                  {` · ${meta}`}
                </Text>
              ) : null}
            </View>
            <Text style={styles.title} numberOfLines={3}>
              {item.title}
            </Text>
          </View>
          {item.thumbnail ? (
            <Image
              source={{ uri: item.thumbnail }}
              style={styles.thumb}
              accessibilityLabel={`Ảnh bìa ${item.title}`}
            />
          ) : null}
        </View>
        {item.status === 'rejected' && item.reject_reason && (
          <View style={styles.reason}>
            <Text style={styles.reasonText}>
              {`Lý do từ chối: ${item.reject_reason}`}
            </Text>
          </View>
        )}
        {canEdit && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chỉnh sửa"
            accessibilityHint={`Sửa bài "${item.title}"`}
            onPress={() => navigation.navigate('EditPost', { post: item })}
            hitSlop={6}
            style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
          >
            <Icon name="edit-2" size={14} color={ev.ink} />
            <Text style={styles.editText}>Chỉnh sửa</Text>
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <Screen title="Bài viết của tôi" back={navigation.goBack} bottom>
      <View style={styles.filterWrap}>
        <FilterChips
          options={FILTERS}
          value={filter}
          onChange={setFilter}
          accessibilityLabel="Bộ lọc trạng thái"
          itemLabelPrefix="Lọc"
          bleed={spacing.gutter}
        />
      </View>
      <FlatList
        data={list.items}
        keyExtractor={item => String(item.id)}
        renderItem={renderPost}
        style={shared.contentWidth}
        contentContainerStyle={styles.listContent}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={list.mode === 'refreshing'}
            tintColor={colors.accent}
            colors={[colors.accent]}
            onRefresh={list.reload}
          />
        }
        ListHeaderComponent={
          list.error &&
          list.items.length > 0 &&
          list.failedMode === 'refreshing' ? (
            <View style={styles.headerError}>
              <Notice message={list.error} />
              <Button
                label="Thử lại"
                variant="secondary"
                onPress={list.retry}
              />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <ListSkeleton variant="post" count={4} label="Đang tải bài viết" />
          ) : list.error ? (
            <View style={styles.center}>
              <Notice message={list.error} />
              <Button
                label="Thử lại"
                variant="secondary"
                onPress={list.retry}
              />
            </View>
          ) : (
            <EmptyState
              icon="file-text"
              title="Chưa có bài viết"
              detail="Các bài viết bạn tạo sẽ xuất hiện tại đây."
              action={
                filter === '' ? (
                  <Button
                    label="Viết bài đầu tiên"
                    icon="edit-3"
                    variant="secondary"
                    onPress={() =>
                      navigation.navigate('Main', { screen: 'Create' })
                    }
                  />
                ) : undefined
              }
            />
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator
              accessibilityLabel="Đang tải thêm bài viết"
              color={colors.accent}
              style={styles.footer}
            />
          ) : list.error &&
            list.items.length > 0 &&
            list.failedMode === 'more' ? (
            <View style={styles.footerError}>
              <Notice message={list.error} />
              <Button
                label="Thử tải thêm"
                variant="secondary"
                onPress={list.retry}
              />
            </View>
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filterWrap: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: space.xs,
  },
  listContent: {
    paddingHorizontal: spacing.gutter,
    paddingTop: space.xs,
    paddingBottom: space.xxl,
    flexGrow: 1,
  },
  card: {
    gap: 8,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  topRow: { flexDirection: 'row', gap: space.sm },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: ev.neutralBg,
  },
  metaCol: { flex: 1, gap: 4 },
  statusLine: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  status: { fontSize: 13, lineHeight: 18, fontWeight: '600' },
  meta: { flexShrink: 1, fontSize: 13, lineHeight: 18, color: ev.muted },
  title: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: ev.ink },
  reason: {
    padding: 10,
    borderRadius: 10,
    backgroundColor: ev.dangerBg,
  },
  reasonText: { fontSize: 14, lineHeight: 20, color: ev.ink },
  edit: {
    alignSelf: 'flex-start',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#D1D1D6',
  },
  editText: { fontSize: 14, lineHeight: 18, fontWeight: '600', color: ev.ink },
  pressed: { opacity: 0.6 },
  center: { paddingVertical: space.xxl, gap: space.sm },
  footer: { paddingVertical: space.md },
  headerError: { paddingBottom: space.sm, gap: 10 },
  footerError: { paddingVertical: space.sm, gap: 10 },
});

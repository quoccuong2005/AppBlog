import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
  type IconName,
} from '../components/ui';
import { StatusBadge, type BadgeTone } from '../design/Badge';
import { FilterChips, type FilterOption } from '../design/FilterChips';
import { ListSkeleton } from '../design/Skeleton';
import { ev, radius, space, text } from '../design/tokens';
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

const STATUS_META: Record<
  Post['status'],
  { label: string; tone: BadgeTone; icon: IconName }
> = {
  pending: { label: 'Chờ duyệt', tone: 'warning', icon: 'clock' },
  approved: { label: 'Đã duyệt', tone: 'success', icon: 'check-circle' },
  rejected: { label: 'Bị từ chối', tone: 'danger', icon: 'x-circle' },
  hidden: { label: 'Đã ẩn', tone: 'neutral', icon: 'eye-off' },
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
    const meta = STATUS_META[item.status];
    const canEdit = item.status === 'pending' || item.status === 'rejected';
    const categoryName =
      item.category_name ??
      (item.category_id !== undefined
        ? categoryNames[item.category_id]
        : undefined);
    const showUpdated =
      Boolean(item.updated_at) && item.updated_at !== item.created_at;

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.metaCol}>
            <StatusBadge label={meta.label} tone={meta.tone} icon={meta.icon} />
            <Text style={styles.title} numberOfLines={3}>
              {item.title}
            </Text>
            {categoryName && (
              <Text style={styles.category}>{`Danh mục: ${categoryName}`}</Text>
            )}
          </View>
          {item.thumbnail ? (
            <Image
              source={{ uri: item.thumbnail }}
              style={styles.thumb}
              accessibilityLabel={`Ảnh bìa ${item.title}`}
            />
          ) : null}
        </View>
        <View style={styles.dateRow}>
          <View style={styles.dateItem}>
            <Icon name="calendar" size={13} color={ev.soft} />
            <Text style={styles.date}>Tạo: {formatDate(item.created_at)}</Text>
          </View>
          {showUpdated && item.updated_at && (
            <View style={styles.dateItem}>
              <Icon name="refresh-cw" size={13} color={ev.soft} />
              <Text style={styles.date}>
                Cập nhật: {formatDate(item.updated_at)}
              </Text>
            </View>
          )}
        </View>
        {item.status === 'rejected' && item.reject_reason && (
          <Notice message={`Lý do từ chối: ${item.reject_reason}`} />
        )}
        {canEdit && (
          <Button
            label="Chỉnh sửa"
            icon="edit-3"
            variant="secondary"
            onPress={() => navigation.navigate('EditPost', { post: item })}
          />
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
    gap: space.sm,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  topRow: { flexDirection: 'row', gap: space.sm },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: ev.neutralBg,
  },
  metaCol: { flex: 1, gap: 6 },
  title: { ...StyleSheet.flatten(text.title) },
  category: { ...StyleSheet.flatten(text.caption) },
  dateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.md,
    rowGap: 4,
  },
  dateItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  date: { ...StyleSheet.flatten(text.caption), color: ev.soft },
  center: { paddingVertical: space.xxl, gap: space.sm },
  footer: { paddingVertical: space.md },
  headerError: { paddingBottom: space.sm, gap: 10 },
  footerError: { paddingVertical: space.sm, gap: 10 },
});

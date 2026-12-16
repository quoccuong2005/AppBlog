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
import { Button, EmptyState, Icon, Notice, Screen, shared } from '../components/ui';
import { usePagedList } from '../hooks/usePagedList';
import type { RootStackParams } from '../navigation/types';
import { colors, spacing, type } from '../theme';

type FilterValue = '' | MyPostStatus;

const FILTERS: { value: FilterValue; label: string }[] = [
  { value: '', label: 'Tất cả' },
  { value: 'pending', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Bị từ chối' },
  { value: 'hidden', label: 'Đã ẩn' },
];

const STATUS_META: Record<
  Post['status'],
  { label: string; color: string; bg: string }
> = {
  pending: { label: 'Chờ duyệt', color: colors.amber, bg: colors.amberBg },
  approved: { label: 'Đã duyệt', color: colors.success, bg: colors.successBg },
  rejected: { label: 'Bị từ chối', color: colors.danger, bg: colors.dangerBg },
  hidden: { label: 'Đã ẩn', color: colors.muted, bg: colors.line },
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
  const [categoryNames, setCategoryNames] = useState<Record<number, string>>({});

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
      <View style={[shared.card, styles.card]}>
        <View style={styles.topRow}>
          {item.thumbnail ? (
            <Image
              source={{ uri: item.thumbnail }}
              style={styles.thumb}
              accessibilityLabel={`Ảnh bìa ${item.title}`}
            />
          ) : (
            <View style={[styles.thumb, styles.thumbPlaceholder]}>
              <Icon name="image" size={22} color={colors.muted} />
            </View>
          )}
          <View style={styles.metaCol}>
            <View style={[styles.badge, { backgroundColor: meta.bg }]}>
              <Text style={[styles.badgeText, { color: meta.color }]}>
                {meta.label}
              </Text>
            </View>
            <Text style={type.title} numberOfLines={2}>
              {item.title}
            </Text>
            {categoryName && (
              <Text style={type.small}>{`Danh mục: ${categoryName}`}</Text>
            )}
          </View>
        </View>
        <View style={styles.dateRow}>
          <Text style={type.small}>Tạo: {formatDate(item.created_at)}</Text>
          {showUpdated && item.updated_at && (
            <Text style={type.small}>
              Cập nhật: {formatDate(item.updated_at)}
            </Text>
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
        <View style={styles.filters} accessibilityLabel="Bộ lọc trạng thái">
          {FILTERS.map(option => {
            const selected = filter === option.value;
            return (
              <Pressable
                key={option.label}
                accessibilityRole="button"
                accessibilityLabel={`Lọc ${option.label}`}
                accessibilityState={{ selected }}
                onPress={() => setFilter(option.value)}
                style={[styles.chip, selected && styles.chipSelected]}
              >
                <Text
                  style={[styles.chipText, selected && styles.chipTextSelected]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <FlatList
        data={list.items}
        keyExtractor={item => String(item.id)}
        renderItem={renderPost}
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
            <View style={styles.center}>
              <ActivityIndicator
                accessibilityLabel="Đang tải bài viết"
                color={colors.accent}
              />
            </View>
          ) : list.error ? (
            <View style={styles.center}>
              <Notice message={list.error} />
              <Button label="Thử lại" variant="secondary" onPress={list.retry} />
            </View>
          ) : (
            <EmptyState
              icon="file-text"
              title="Chưa có bài viết"
              detail="Các bài viết bạn tạo sẽ xuất hiện tại đây."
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
    paddingBottom: 12,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.lavender,
  },
  chipText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: colors.accentDark,
  },
  listContent: {
    paddingHorizontal: spacing.gutter,
    paddingBottom: 32,
    gap: 14,
    flexGrow: 1,
  },
  card: {
    gap: 12,
    borderColor: colors.line,
  },
  topRow: {
    flexDirection: 'row',
    gap: 12,
  },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: 14,
    backgroundColor: colors.violetWash,
  },
  thumbPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  metaCol: {
    flex: 1,
    gap: 5,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  center: {
    paddingVertical: 32,
    gap: 12,
  },
  footer: {
    paddingVertical: 16,
  },
  headerError: {
    paddingBottom: 12,
    gap: 10,
  },
  footerError: {
    paddingVertical: 12,
    gap: 10,
  },
});

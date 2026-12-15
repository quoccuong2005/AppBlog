// [TV2] Trang chủ: danh mục, sắp xếp, bài ghim, cuộn vô tận, kéo làm mới.
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { feedApi } from '../../api/feed.api';
import type {
  CategoryRef,
  FeedCategory,
  FeedPost,
  FeedSort,
} from '../../api/feed.models';
import { useAuth } from '../../auth/AuthContext';
import {
  ALL_CATEGORY,
  CategoriesBar,
} from '../../components/feed/CategoriesBar';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PinnedBanner } from '../../components/feed/PinnedBanner';
import { PostCard } from '../../components/feed/PostCard';
import {
  SegmentedTabs,
  SORT_OPTIONS,
} from '../../components/feed/SegmentedTabs';
import { LoadingRows } from '../../components/LoadingRows';
import {
  Brand,
  EmptyState,
  IconButton,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { useFeedList } from '../../hooks/useFeedList';
import { useReloadOnFeedChange } from '../../hooks/useFeedSync';
import type { FeedTabProps } from '../../navigation/feedTypes';
import { colors, type } from '../../theme';

export function HomeFeedScreen({ navigation }: FeedTabProps<'Home'>) {
  const { state } = useAuth();
  const [categories, setCategories] = useState<FeedCategory[]>([]);
  const [selected, setSelected] = useState<CategoryRef>(ALL_CATEGORY);
  const [sort, setSort] = useState<FeedSort>('newest');

  // Làm mới danh mục mỗi lần quay lại (VD: sau khi TV3 tạo danh mục trong form viết bài).
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      feedApi
        .categories(controller.signal)
        .then(list => {
          setCategories(list);
          // Danh mục đang chọn không còn -> quay về "Tất cả".
          setSelected(current =>
            current.id === null || list.some(c => c.id === current.id)
              ? current
              : ALL_CATEGORY,
          );
        })
        .catch(() => {});
      return () => controller.abort();
    }, []),
  );

  const list = useFeedList(
    (page, signal) =>
      feedApi.list({ page, sort, category: selected.slug }, signal),
    `${sort}|${selected.id ?? 'all'}`,
  );
  // Admin ghim/ẩn/xoá/duyệt bài ở màn khác -> tải lại feed khi quay về.
  useReloadOnFeedChange(list.silentReload);

  const showAll = selected.id === null;
  const pinned = useMemo(
    () => (showAll ? list.items.filter(post => post.is_pinned) : []),
    [list.items, showAll],
  );
  const data = useMemo(
    () => (showAll ? list.items.filter(post => !post.is_pinned) : list.items),
    [list.items, showAll],
  );

  const openPost = useCallback(
    (post: FeedPost) => navigation.navigate('PostDetail', { slug: post.slug }),
    [navigation],
  );
  const openCategory = useCallback(
    (category: CategoryRef) =>
      navigation.navigate('CategoryPosts', { category }),
    [navigation],
  );

  return (
    <Screen>
      <FlatList
        data={data}
        style={shared.contentWidth}
        contentContainerStyle={shared.list}
        keyExtractor={post => String(post.id)}
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPress={openPost}
            onPressCategory={openCategory}
          />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={shared.row}>
              <View style={shared.grow}>
                <Brand />
              </View>
              <IconButton
                label="Tìm kiếm"
                name="search"
                onPress={() => navigation.navigate('Search')}
              />
            </View>
            <View>
              <Text accessibilityRole="header" style={type.display}>
                Trang chủ
              </Text>
              {state.user && (
                <Text style={type.muted}>Xin chào, {state.user.name}</Text>
              )}
            </View>
            <CategoriesBar
              categories={categories}
              selectedId={selected.id}
              onSelect={setSelected}
            />
            <SegmentedTabs
              options={SORT_OPTIONS}
              value={sort}
              onChange={setSort}
            />
            <PinnedBanner posts={pinned} onPress={openPost} />
            {list.error && list.items.length > 0 && (
              <Notice message={list.error} />
            )}
          </View>
        }
        ListEmptyComponent={
          list.loading ? (
            <LoadingRows />
          ) : list.error ? (
            <View>
              <Notice message={list.error} />
              <TextButton label="Thử lại" onPress={list.reload} />
            </View>
          ) : pinned.length ? undefined : (
            <EmptyState
              icon="file-text"
              title="Chưa có bài viết nào"
              detail={
                showAll
                  ? undefined
                  : `Danh mục "${selected.name}" chưa có bài viết.`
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
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 16, paddingTop: 16, paddingBottom: 6 },
});

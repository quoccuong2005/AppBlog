// [TV2] Bài viết theo một danh mục.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { feedApi } from '../../api/feed.api';
import type { FeedPost, FeedSort } from '../../api/feed.models';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PostCard } from '../../components/feed/PostCard';
import {
  SegmentedTabs,
  SORT_OPTIONS,
} from '../../components/feed/SegmentedTabs';
import { LoadingRows } from '../../components/LoadingRows';
import {
  EmptyState,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { useFeedList } from '../../hooks/useFeedList';
import { useReloadOnFeedChange } from '../../hooks/useFeedSync';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { colors, type } from '../../theme';

export function CategoryPostsScreen({
  route,
  navigation,
}: FeedRootProps<'CategoryPosts'>) {
  const { category } = route.params;
  const [description, setDescription] = useState<string | null>(null);
  const [sort, setSort] = useState<FeedSort>('newest');

  useEffect(() => {
    if (!category.slug) {
      return;
    }
    const controller = new AbortController();
    feedApi
      .category(category.slug, controller.signal)
      .then(detail => setDescription(detail.description))
      .catch(() => {});
    return () => controller.abort();
  }, [category.slug]);

  const list = useFeedList(
    (page, signal) =>
      feedApi.list({ page, sort, category: category.slug }, signal),
    `${sort}|${category.slug}`,
  );
  useReloadOnFeedChange(list.silentReload);

  const openPost = useCallback(
    (post: FeedPost) => navigation.push('PostDetail', { slug: post.slug }),
    [navigation],
  );

  return (
    <Screen title={category.name} back={navigation.goBack} bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={shared.list}
        keyExtractor={post => String(post.id)}
        renderItem={({ item }) => <PostCard post={item} onPress={openPost} />}
        ListHeaderComponent={
          <View style={styles.header}>
            {description && <Text style={type.muted}>{description}</Text>}
            {!list.loading && !list.error && (
              <Text style={styles.count}>{list.total} bài viết</Text>
            )}
            <SegmentedTabs
              options={SORT_OPTIONS}
              value={sort}
              onChange={setSort}
            />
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
          ) : (
            <EmptyState icon="inbox" title="Danh mục chưa có bài viết" />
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
  header: { gap: 10, paddingBottom: 6 },
  count: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
});

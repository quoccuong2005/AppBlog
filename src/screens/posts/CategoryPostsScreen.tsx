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
import { Button, EmptyState, Screen, shared } from '../../components/ui';
import { PageHeader } from '../../design/PageHeader';
import { ListSkeleton } from '../../design/Skeleton';
import { space } from '../../design/tokens';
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
    <Screen back={navigation.goBack} bottom>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={shared.feedList}
        keyExtractor={post => String(post.id)}
        renderItem={({ item }) => <PostCard post={item} onPress={openPost} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageHeader
              title={category.name}
              subtitle={
                list.loading || list.error
                  ? undefined
                  : `${list.total} bài viết`
              }
            />
            {description ? <Text style={type.muted}>{description}</Text> : null}
            <SegmentedTabs
              options={SORT_OPTIONS}
              value={sort}
              onChange={setSort}
            />
          </View>
        }
        ListEmptyComponent={
          list.loading ? (
            <ListSkeleton variant="post" label="Đang tải bài viết" />
          ) : list.error ? (
            <EmptyState
              icon="wifi-off"
              title="Không tải được bài viết"
              detail={list.error}
              action={
                <Button
                  label="Thử lại"
                  icon="refresh-cw"
                  variant="secondary"
                  onPress={list.reload}
                />
              }
            />
          ) : (
            <EmptyState
              icon="inbox"
              title="Chưa có bài viết"
              detail="Chuyên mục này chưa có bài nào được duyệt."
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
  header: { gap: space.sm, paddingBottom: space.xs },
});

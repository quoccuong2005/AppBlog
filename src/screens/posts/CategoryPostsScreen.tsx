// [TV2] Bài viết theo một danh mục.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { feedApi } from '../../api/feed.api';
import type { FeedPost, FeedSort } from '../../api/feed.models';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PostCard } from '../../components/feed/PostCard';
import { SORT_OPTIONS } from '../../components/feed/SegmentedTabs';
import {
  Button,
  EmptyState,
  IconButton,
  Screen,
  shared,
} from '../../components/ui';
import { FilterChips } from '../../design/FilterChips';
import { ListSkeleton } from '../../design/Skeleton';
import {
  COMPACT_FONT_SCALE,
  HEADING_FONT_SCALE,
  ev,
  space,
} from '../../design/tokens';
import { useFeedList } from '../../hooks/useFeedList';
import { useReloadOnFeedChange } from '../../hooks/useFeedSync';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { colors, spacing, type } from '../../theme';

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
    <Screen bottom>
      {/* Compact bar: back, the category name and its post count. */}
      <View style={styles.bar}>
        <IconButton
          label="Quay lại"
          name="chevron-left"
          onPress={navigation.goBack}
        />
        <View style={styles.barText}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            maxFontSizeMultiplier={HEADING_FONT_SCALE}
            style={styles.barTitle}
          >
            {category.name}
          </Text>
          {!list.loading && !list.error ? (
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={styles.barSubtitle}
            >
              {`${list.total} bài viết`}
            </Text>
          ) : null}
        </View>
        <View style={styles.barSpacer} />
      </View>
      <FlatList
        data={list.items}
        style={shared.contentWidth}
        contentContainerStyle={shared.feedList}
        keyExtractor={post => String(post.id)}
        renderItem={({ item }) => <PostCard post={item} onPress={openPost} />}
        ListHeaderComponent={
          <View style={styles.header}>
            {description ? <Text style={type.muted}>{description}</Text> : null}
            <FilterChips
              options={SORT_OPTIONS}
              value={sort}
              onChange={setSort}
              accessibilityLabel="Sắp xếp bài viết"
              itemLabelPrefix="Sắp xếp"
              bleed={spacing.gutter}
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
  bar: {
    ...shared.contentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xxs,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  barText: { flex: 1, alignItems: 'center' },
  barTitle: { fontSize: 16, lineHeight: 20, fontWeight: '700', color: ev.ink },
  barSubtitle: { fontSize: 12, lineHeight: 16, color: ev.muted },
  barSpacer: { width: 44 },
  header: { gap: space.sm, paddingTop: space.sm, paddingBottom: space.xxs },
});

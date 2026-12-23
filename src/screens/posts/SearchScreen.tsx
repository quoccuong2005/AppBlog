// [TV2] Tìm kiếm bài viết có debounce.
import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { feedApi } from '../../api/feed.api';
import type { FeedPost } from '../../api/feed.models';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PostCard } from '../../components/feed/PostCard';
import {
  Button,
  EmptyState,
  IconButton,
  Screen,
  shared,
} from '../../components/ui';
import { SearchBar } from '../../design/SearchBar';
import { ListSkeleton } from '../../design/Skeleton';
import { space } from '../../design/tokens';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useFeedList } from '../../hooks/useFeedList';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { spacing, type } from '../../theme';

export function SearchScreen({ navigation }: FeedRootProps<'Search'>) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 450);
  const enabled = debounced.length > 0;

  const list = useFeedList(
    (page, signal) => feedApi.list({ page, search: debounced }, signal),
    debounced,
    { enabled },
  );

  const openPost = useCallback(
    (post: FeedPost) => navigation.navigate('PostDetail', { slug: post.slug }),
    [navigation],
  );

  return (
    <Screen bottom>
      <View style={styles.bar}>
        <IconButton
          label="Quay lại"
          name="chevron-left"
          onPress={navigation.goBack}
        />
        <SearchBar
          label="Từ khoá"
          placeholder="Tìm theo tiêu đề hoặc nội dung"
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
      </View>
      <FlatList
        data={enabled ? list.items : []}
        style={shared.contentWidth}
        contentContainerStyle={shared.feedList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        keyExtractor={post => String(post.id)}
        renderItem={({ item }) => <PostCard post={item} onPress={openPost} />}
        ListHeaderComponent={
          enabled && !list.loading && list.total > 0 ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[type.small, styles.count]}
            >
              {list.total} kết quả cho “{debounced}”
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          !enabled ? (
            <EmptyState
              icon="search"
              title="Tìm bài viết"
              detail="Gõ vài từ trong tiêu đề hoặc nội dung. Kết quả hiện ngay khi bạn ngừng gõ."
            />
          ) : list.loading ? (
            <ListSkeleton variant="post" label="Đang tìm bài viết" />
          ) : list.error ? (
            <EmptyState
              icon="wifi-off"
              title="Không tìm được lúc này"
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
              title="Không tìm thấy kết quả"
              detail={`Không có bài viết khớp "${debounced}".`}
            />
          )
        }
        ListFooterComponent={
          enabled ? (
            <FeedFooter
              loadingMore={list.loadingMore}
              hasMore={list.hasMore}
              count={list.items.length}
              error={list.loadMoreError}
              onRetry={list.retryLoadMore}
            />
          ) : undefined
        }
        onEndReached={enabled ? list.loadMore : undefined}
        onEndReachedThreshold={0.4}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: {
    ...shared.contentWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: spacing.gutter - 6,
    paddingTop: space.xxs,
    paddingBottom: space.sm,
  },
  count: { paddingBottom: space.xxs },
});

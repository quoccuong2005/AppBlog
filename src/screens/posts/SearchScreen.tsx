// [TV2] Tìm kiếm bài viết có debounce.
import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { feedApi } from '../../api/feed.api';
import type { FeedPost } from '../../api/feed.models';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PostCard } from '../../components/feed/PostCard';
import { LoadingRows } from '../../components/LoadingRows';
import {
  EmptyState,
  Field,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useFeedList } from '../../hooks/useFeedList';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { type } from '../../theme';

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
    <Screen title="Tìm kiếm" back={navigation.goBack} bottom>
      <FlatList
        data={enabled ? list.items : []}
        style={shared.contentWidth}
        contentContainerStyle={shared.list}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        keyExtractor={post => String(post.id)}
        renderItem={({ item }) => <PostCard post={item} onPress={openPost} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Field
              label="Từ khoá"
              placeholder="Tiêu đề hoặc nội dung bài viết"
              icon="search"
              value={query}
              onChangeText={setQuery}
              autoFocus
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
            />
            {enabled && !list.loading && list.total > 0 && (
              <Text style={type.small}>{list.total} kết quả</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          !enabled ? (
            <EmptyState
              icon="search"
              title="Tìm bài viết"
              detail="Nhập tiêu đề hoặc nội dung cần tìm."
            />
          ) : list.loading ? (
            <LoadingRows />
          ) : list.error ? (
            <View>
              <Notice message={list.error} />
              <TextButton label="Thử lại" onPress={list.reload} />
            </View>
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
  header: { gap: 10, paddingBottom: 6 },
});

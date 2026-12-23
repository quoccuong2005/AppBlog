// [TV2] Tìm kiếm bài viết có debounce.
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { isListedCategory } from '../../api/category.api';
import { feedApi } from '../../api/feed.api';
import type { FeedCategory, FeedPost } from '../../api/feed.models';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PostCard } from '../../components/feed/PostCard';
import { Button, EmptyState, Screen, shared } from '../../components/ui';
import { SearchBar } from '../../design/SearchBar';
import { ListSkeleton } from '../../design/Skeleton';
import { COMPACT_FONT_SCALE, ev, space } from '../../design/tokens';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useFeedList } from '../../hooks/useFeedList';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { spacing } from '../../theme';

export function SearchScreen({ navigation }: FeedRootProps<'Search'>) {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), 450);
  const enabled = debounced.length > 0;

  const list = useFeedList(
    (page, signal) => feedApi.list({ page, search: debounced }, signal),
    debounced,
    { enabled },
  );

  // Before the first keystroke: the listed categories as shortcuts.
  const [categories, setCategories] = useState<FeedCategory[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    feedApi
      .categories(controller.signal)
      .then(all => setCategories(all.filter(isListedCategory)))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const openPost = useCallback(
    (post: FeedPost) => navigation.navigate('PostDetail', { slug: post.slug }),
    [navigation],
  );

  return (
    <Screen bottom>
      <View style={styles.bar}>
        <Text accessibilityRole="header" style={styles.hiddenTitle}>
          Tìm bài viết
        </Text>
        <SearchBar
          label="Từ khoá"
          placeholder="Tìm theo tiêu đề hoặc nội dung"
          value={query}
          onChangeText={setQuery}
          autoFocus
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hủy tìm kiếm"
          onPress={navigation.goBack}
          hitSlop={8}
          style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
        >
          <Text
            maxFontSizeMultiplier={COMPACT_FONT_SCALE}
            style={styles.cancelText}
          >
            Hủy
          </Text>
        </Pressable>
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
            <Text accessibilityLiveRegion="polite" style={styles.count}>
              {list.total} kết quả cho “{debounced}”
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          !enabled ? (
            <View style={styles.start}>
              {categories.length > 0 && (
                <>
                  <Text style={styles.section}>Tìm theo chuyên mục</Text>
                  <View style={styles.chips}>
                    {categories.map(category => (
                      <Pressable
                        key={category.id}
                        accessibilityRole="link"
                        accessibilityLabel={`Chuyên mục ${category.name}`}
                        onPress={() =>
                          navigation.navigate('CategoryPosts', {
                            category: {
                              id: category.id,
                              name: category.name,
                              slug: category.slug,
                            },
                          })
                        }
                        style={({ pressed }) => [
                          styles.chip,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                          style={styles.chipText}
                        >
                          {category.name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </>
              )}
              <Text style={styles.hint}>
                Gõ vài từ trong tiêu đề hoặc nội dung. Kết quả hiện ngay khi bạn
                ngừng gõ.
              </Text>
            </View>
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
    gap: 12,
    paddingHorizontal: spacing.gutter,
    paddingTop: space.xs,
    paddingBottom: 10,
  },
  hiddenTitle: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  cancel: { minHeight: 44, justifyContent: 'center' },
  cancelText: { fontSize: 17, color: ev.ink },
  pressed: { opacity: 0.55 },
  count: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: ev.muted,
    paddingTop: 4,
    paddingBottom: 8,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  start: { paddingTop: space.lg },
  section: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: ev.muted,
    marginBottom: 10,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: '#D1D1D6',
    justifyContent: 'center',
  },
  chipText: { fontSize: 15, fontWeight: '600', color: ev.ink },
  hint: { fontSize: 15, lineHeight: 21, color: ev.muted, marginTop: 28 },
});

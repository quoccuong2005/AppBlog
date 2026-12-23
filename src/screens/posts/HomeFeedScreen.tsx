// [TV2] Trang chủ: danh mục, sắp xếp, bài ghim, cuộn vô tận, kéo làm mới.
import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { feedApi } from '../../api/feed.api';
import { isListedCategory } from '../../api/category.api';
import type {
  CategoryRef,
  FeedCategory,
  FeedPost,
  FeedSort,
} from '../../api/feed.models';
import { useAuth } from '../../auth/AuthContext';
import { FeedFooter } from '../../components/feed/FeedFooter';
import { PinnedBanner } from '../../components/feed/PinnedBanner';
import {
  EmptyState,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import {
  HOME_ALL,
  HomeCategoryChips,
  HomeHeader,
  HomePostCard,
  HomeSectionBar,
} from '../../components/home/HomeFeedParts';
import { FadeIn } from '../../design/Motion';
import { ListSkeleton } from '../../design/Skeleton';
import { useFeedList } from '../../hooks/useFeedList';
import { useReloadOnFeedChange } from '../../hooks/useFeedSync';
import type { RootStackParams } from '../../navigation/types';
import { colors } from '../../theme';

/**
 * The public feed. A user's Trang chủ tab; for an admin it is the stack
 * screen `ReaderHome` ("Xem blog như người đọc"), which adds a back button.
 */
export function HomeFeedScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const back = navigation.getState()?.type === 'stack';
  const { state } = useAuth();
  const [categories, setCategories] = useState<FeedCategory[]>([]);
  const [selected, setSelected] = useState<CategoryRef>(HOME_ALL);
  const [sort, setSort] = useState<FeedSort>('newest');

  // Làm mới danh mục mỗi lần quay lại (VD: sau khi TV3 tạo danh mục trong form viết bài).
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      feedApi
        .categories(controller.signal)
        .then(all => {
          // Chỉ hiện danh mục đã có bài được Admin duyệt.
          const list = all.filter(isListedCategory);
          setCategories(list);
          // Danh mục đang chọn không còn -> quay về "Tất cả".
          setSelected(current =>
            current.id === null || list.some(c => c.id === current.id)
              ? current
              : HOME_ALL,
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
  const regular = useMemo(
    () => (showAll ? list.items.filter(post => !post.is_pinned) : list.items),
    [list.items, showAll],
  );
  const data = regular;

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
        renderItem={({ item, index }) => (
          <FadeIn index={index}>
            <HomePostCard
              post={item}
              onPress={openPost}
              onPressCategory={openCategory}
            />
          </FadeIn>
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <HomeHeader
              userName={state.user?.name}
              onSearch={() => navigation.navigate('Search')}
              onBack={back ? navigation.goBack : undefined}
            />
            <HomeCategoryChips
              categories={categories}
              selectedId={selected.id}
              onSelect={setSelected}
            />
            <PinnedBanner posts={pinned} onPress={openPost} />
            <HomeSectionBar
              title={showAll ? 'Bài viết' : selected.name}
              sort={sort}
              onSort={setSort}
            />
            {list.error && list.items.length > 0 && (
              <Notice message={list.error} />
            )}
          </View>
        }
        ListEmptyComponent={
          list.loading ? (
            <ListSkeleton variant="post" count={4} label="Đang tải bài viết" />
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
  header: { gap: 14, paddingBottom: 4 },
});

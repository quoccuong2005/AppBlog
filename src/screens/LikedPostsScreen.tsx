import React, { useCallback, useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { likedPostApi } from '../api/likedPost.api';
import type { FeedPost } from '../api/feed.models';
import { PostCard } from '../components/feed/PostCard';
import {
  Button,
  EmptyState,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../components/ui';
import { ListSkeleton } from '../design/Skeleton';
import { space } from '../design/tokens';
import { usePagedList } from '../hooks/usePagedList';
import type { RootStackParams } from '../navigation/types';
import { colors } from '../theme';

const LIKED_PAGE_SIZE = 10;

export function LikedPostsScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParams>>();
  const load = useCallback(
    (page: number, limit: number, _query: string, signal: AbortSignal) =>
      likedPostApi.list(page, limit, signal),
    [],
  );
  // Backend default for liked-posts is 10 (d20f099); request it explicitly.
  const list = usePagedList(load, '', LIKED_PAGE_SIZE);
  const reloadRef = useRef(list.reload);
  reloadRef.current = list.reload;
  const seen = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (seen.current) reloadRef.current();
      else seen.current = true;
    }, []),
  );
  return (
    <Screen title="Bài viết đã thích" back={navigation.goBack} bottom>
      <FlatList
        data={list.items}
        keyExtractor={item => String(item.id)}
        style={shared.contentWidth}
        contentContainerStyle={shared.feedList}
        refreshing={list.mode === 'refreshing'}
        onRefresh={list.reload}
        onEndReached={list.loadMore}
        onEndReachedThreshold={0.4}
        ListHeaderComponent={
          list.error ? (
            <View style={styles.header}>
              <Notice message={list.error} />
              <TextButton
                label="Thử lại"
                icon="refresh-cw"
                onPress={list.retry}
              />
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          list.mode === 'loading' ? (
            <ListSkeleton
              variant="post"
              count={4}
              label="Đang tải bài viết đã thích"
            />
          ) : list.error ? undefined : (
            <EmptyState
              icon="heart"
              title="Chưa có bài viết đã thích"
              detail="Nhấn Thích ở cuối bài viết để lưu lại những bài bạn muốn đọc lại."
              action={
                <Button
                  label="Khám phá bài viết"
                  icon="compass"
                  variant="secondary"
                  onPress={() =>
                    navigation.navigate('Main', { screen: 'Home' })
                  }
                />
              }
            />
          )
        }
        ListFooterComponent={
          list.mode === 'more' ? (
            <ActivityIndicator
              accessibilityLabel="Đang tải thêm"
              color={colors.accent}
              style={styles.footer}
            />
          ) : list.failedMode === 'more' ? (
            <View style={styles.footerRetry}>
              <TextButton
                label="Thử tải thêm"
                icon="refresh-cw"
                onPress={list.retryMore}
              />
            </View>
          ) : undefined
        }
        renderItem={({ item }: { item: FeedPost }) => (
          <PostCard
            post={item}
            onPress={post =>
              navigation.navigate('PostDetail', { slug: post.slug })
            }
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: space.xxs, paddingBottom: space.xs },
  footer: { paddingVertical: space.md },
  footerRetry: { alignItems: 'center' },
});

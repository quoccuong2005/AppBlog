// [TV2] Tab khám phá danh mục.
import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { errorMessage } from '../../api/client';
import { feedApi } from '../../api/feed.api';
import type { FeedCategory } from '../../api/feed.models';
import { LoadingRows } from '../../components/LoadingRows';
import {
  Brand,
  EmptyState,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import type { FeedTabProps } from '../../navigation/feedTypes';
import { colors, type } from '../../theme';

const TINTS = [
  colors.violetWash,
  colors.roseWash,
  colors.amberBg,
  colors.successBg,
];

export function BrowseCategoriesScreen({
  navigation,
}: FeedTabProps<'Categories'>) {
  const [categories, setCategories] = useState<FeedCategory[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    if (isRefresh) {
      setRefreshing(true);
    }
    try {
      const list = await feedApi.categories(controller.signal);
      if (!controller.signal.aborted) {
        setCategories(list);
        setError('');
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(errorMessage(failure));
      }
    } finally {
      if (request.current === controller) {
        setRefreshing(false);
      }
    }
  }, []);

  // Tải lại mỗi lần mở tab để thấy danh mục mới tạo.
  useFocusEffect(
    useCallback(() => {
      load();
      return () => request.current?.abort();
    }, [load]),
  );

  return (
    <Screen>
      <FlatList
        data={categories ?? []}
        numColumns={2}
        style={shared.contentWidth}
        contentContainerStyle={shared.list}
        columnWrapperStyle={styles.row}
        keyExtractor={category => String(category.id)}
        ListHeaderComponent={
          <View style={styles.header}>
            <Brand />
            <Text accessibilityRole="header" style={type.display}>
              Chuyên mục
            </Text>
            {error && (
              <>
                <Notice message={error} />
                <TextButton label="Thử lại" onPress={() => load()} />
              </>
            )}
          </View>
        }
        ListEmptyComponent={
          categories === null ? (
            error ? undefined : (
              <LoadingRows />
            )
          ) : (
            <EmptyState icon="grid" title="Chưa có danh mục" />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
            colors={[colors.accent]}
            tintColor={colors.accent}
          />
        }
        renderItem={({ item, index }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${item.post_count} bài viết`}
            onPress={() =>
              navigation.navigate('CategoryPosts', {
                category: { id: item.id, name: item.name, slug: item.slug },
              })
            }
            style={({ pressed }) => [
              shared.card,
              styles.card,
              { backgroundColor: TINTS[index % TINTS.length] },
              pressed && styles.pressed,
            ]}
          >
            <Text style={type.title} numberOfLines={2}>
              {item.name}
            </Text>
            {item.description && (
              <Text style={type.small} numberOfLines={2}>
                {item.description}
              </Text>
            )}
            <View style={shared.grow} />
            <Text style={styles.count}>{item.post_count} bài viết</Text>
          </Pressable>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 14, paddingTop: 16, paddingBottom: 6 },
  row: { gap: 10 },
  card: { flex: 1, minHeight: 124, gap: 4, borderColor: colors.lavender },
  pressed: { opacity: 0.8 },
  count: { fontSize: 12, fontWeight: '800', color: colors.accentDark },
});

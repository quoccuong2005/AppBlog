// [TV2] Tab khám phá danh mục.
import React, { useCallback, useMemo, useRef, useState } from 'react';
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
  EmptyState,
  Icon,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { FadeIn } from '../../design/Motion';
import { PageHeader } from '../../design/PageHeader';
import {
  COMPACT_FONT_SCALE,
  HEADING_FONT_SCALE,
  ev,
  space,
  text,
} from '../../design/tokens';
import type { FeedTabProps } from '../../navigation/feedTypes';
import { colors } from '../../theme';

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

  // Categories with posts first; the original order is kept inside each group.
  const sorted = useMemo(
    () =>
      (categories ?? [])
        .map((category, index) => ({ category, index }))
        .sort(
          (a, b) =>
            Number(b.category.post_count > 0) -
              Number(a.category.post_count > 0) || a.index - b.index,
        )
        .map(entry => entry.category),
    [categories],
  );
  const totalPosts = sorted.reduce((sum, c) => sum + c.post_count, 0);
  const subtitle =
    categories && categories.length > 0
      ? `${categories.length} chuyên mục, ${totalPosts} bài viết`
      : 'Chọn một chủ đề để đọc';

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
        data={sorted}
        style={shared.contentWidth}
        contentContainerStyle={[shared.list, styles.list]}
        keyExtractor={category => String(category.id)}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageHeader title="Chuyên mục" subtitle={subtitle} />
            {error ? (
              <View style={styles.error}>
                <Notice message={error} />
                <TextButton
                  label="Thử lại"
                  icon="refresh-cw"
                  onPress={() => load()}
                />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          categories === null ? (
            error ? undefined : (
              <LoadingRows count={5} />
            )
          ) : (
            <EmptyState
              icon="grid"
              title="Chưa có chuyên mục"
              detail="Chuyên mục sẽ xuất hiện khi có người tạo trong lúc viết bài."
            />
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
        renderItem={({ item, index }) => {
          const empty = item.post_count === 0;
          return (
            <FadeIn index={index}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${item.post_count} bài viết`}
                accessibilityHint="Mở danh sách bài viết của chuyên mục"
                onPress={() =>
                  navigation.navigate('CategoryPosts', {
                    category: { id: item.id, name: item.name, slug: item.slug },
                  })
                }
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={styles.rowText}>
                  <Text
                    maxFontSizeMultiplier={HEADING_FONT_SCALE}
                    style={[text.body, empty && styles.nameEmpty]}
                  >
                    {item.name}
                  </Text>
                  {item.description ? (
                    <Text numberOfLines={2} style={text.caption}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
                <Text
                  maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                  style={styles.count}
                >
                  {empty ? 'Chưa có bài' : item.post_count}
                </Text>
                <Icon name="chevron-right" size={18} color="#C4C4C7" />
              </Pressable>
            </FadeIn>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  header: { gap: space.sm, paddingBottom: space.xs },
  error: { gap: space.xxs },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  pressed: { opacity: 0.55 },
  rowText: { flex: 1, gap: 2 },
  nameEmpty: { color: ev.muted },
  count: {
    fontSize: 17,
    color: ev.muted,
    fontVariant: ['tabular-nums'],
  },
});

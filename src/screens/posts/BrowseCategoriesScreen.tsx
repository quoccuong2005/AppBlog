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
import { isListedCategory } from '../../api/category.api';
import type { FeedCategory } from '../../api/feed.models';
import { LoadingRows } from '../../components/LoadingRows';
import {
  EmptyState,
  Notice,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { FadeIn } from '../../design/Motion';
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
        // Danh mục chỉ được coi là đã tạo khi có bài được Admin duyệt.
        setCategories(list.filter(isListedCategory));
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

  const sorted = useMemo(() => categories ?? [], [categories]);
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
            <View style={styles.titleBlock}>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={HEADING_FONT_SCALE}
                style={styles.pageTitle}
              >
                Chuyên mục
              </Text>
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={styles.pageSubtitle}
              >
                {subtitle}
              </Text>
            </View>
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
              detail="Chuyên mục sẽ xuất hiện khi có bài viết được Admin duyệt."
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
                <View style={styles.tile}>
                  <Text allowFontScaling={false} style={styles.tileText}>
                    {Array.from(item.name.trim())[0]?.toLocaleUpperCase('vi') ??
                      '#'}
                  </Text>
                </View>
                <View style={styles.rowText}>
                  <Text
                    maxFontSizeMultiplier={HEADING_FONT_SCALE}
                    style={styles.name}
                  >
                    {item.name}
                  </Text>
                  <Text
                    maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                    style={styles.count}
                  >
                    {`${item.post_count} bài viết`}
                  </Text>
                  {item.description ? (
                    <Text numberOfLines={2} style={text.caption}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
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
  header: { gap: space.sm, paddingBottom: space.xxs },
  titleBlock: { paddingTop: space.sm, gap: 4 },
  pageTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    color: ev.ink,
  },
  pageSubtitle: { fontSize: 15, lineHeight: 20, color: ev.muted },
  error: { gap: space.xxs },
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D1D1D6',
  },
  pressed: { opacity: 0.55 },
  tile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: ev.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileText: { fontSize: 18, fontWeight: '800', color: ev.ink },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: ev.ink },
  count: {
    fontSize: 14,
    lineHeight: 19,
    color: ev.muted,
    fontVariant: ['tabular-nums'],
  },
});

// [TV2] Thanh lướt danh mục. "Tất cả bài viết" dùng id = null, tách riêng khỏi danh mục thật.
import React from 'react';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';
import type { CategoryRef, FeedCategory } from '../../api/feed.models';
import { colors } from '../../theme';

export const ALL_CATEGORY: CategoryRef = {
  id: null,
  name: 'Tất cả bài viết',
  slug: null,
};

export function CategoriesBar({
  categories,
  selectedId,
  onSelect,
}: {
  categories: FeedCategory[];
  selectedId: number | null;
  onSelect: (category: CategoryRef) => void;
}) {
  const data: (CategoryRef & { post_count?: number })[] = [
    ALL_CATEGORY,
    ...categories,
  ];
  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={item => String(item.id ?? 'all')}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      renderItem={({ item }) => {
        const active = item.id === selectedId;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() =>
              onSelect({ id: item.id, name: item.name, slug: item.slug })
            }
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text
              maxFontSizeMultiplier={1.6}
              style={[styles.text, active && styles.textActive]}
            >
              {item.name}
              {item.id !== null && item.post_count !== undefined
                ? ` (${item.post_count})`
                : ''}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { gap: 8, paddingVertical: 2 },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  text: { fontSize: 14, color: colors.ink, fontWeight: '600' },
  textActive: { color: colors.surface },
});

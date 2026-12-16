// [TV2] Banner bài viết được ghim (is_pinned).
import React from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import type { FeedPost } from '../../api/feed.models';
import { colors, spacing, type } from '../../theme';
import { Icon } from '../ui';
import { PostImage } from './PostImage';

const GAP = 12;

export function PinnedBanner({
  posts,
  onPress,
}: {
  posts: FeedPost[];
  onPress: (post: FeedPost) => void;
}) {
  const { width } = useWindowDimensions();
  if (!posts.length) {
    return null;
  }
  const full = Math.min(width, spacing.pageMaxWidth) - spacing.gutter * 2;
  const itemWidth = posts.length > 1 ? full * 0.88 : full;
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <Icon name="bookmark" size={16} color={colors.amber} />
        <Text accessibilityRole="header" style={type.label}>
          Bài viết nổi bật
        </Text>
      </View>
      <FlatList
        horizontal
        data={posts}
        keyExtractor={post => `pin-${post.id}`}
        showsHorizontalScrollIndicator={false}
        snapToInterval={itemWidth + GAP}
        decelerationRate="fast"
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Bài nổi bật: ${item.title}`}
            onPress={() => onPress(item)}
            style={[styles.item, { width: itemWidth }]}
          >
            <PostImage uri={item.thumbnail} style={StyleSheet.absoluteFill} />
            <View style={styles.shade} />
            <View style={styles.caption}>
              {item.category_name && (
                <Text style={styles.category}>{item.category_name}</Text>
              )}
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  list: { gap: GAP },
  item: {
    height: 164,
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: colors.hero,
  },
  shade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(29, 19, 55, 0.55)',
  },
  caption: { padding: 16, gap: 3 },
  category: { color: colors.lilac, fontSize: 12, fontWeight: '700' },
  title: {
    color: colors.surface,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '800',
  },
});

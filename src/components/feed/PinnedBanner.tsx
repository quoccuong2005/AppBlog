// [TV2] Banner bài viết được ghim (is_pinned).
// Direction A: pinned posts are quiet full-width rows on a faint violet wash,
// each labelled "Đã ghim", above the regular list.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FeedPost } from '../../api/feed.models';
import { COMPACT_FONT_SCALE, ev, space, text } from '../../design/tokens';
import { spacing } from '../../theme';
import { timeAgo } from '../../utils/postFormat';
import { Icon } from '../ui';

export function PinnedBanner({
  posts,
  onPress,
}: {
  posts: FeedPost[];
  onPress: (post: FeedPost) => void;
}) {
  if (!posts.length) {
    return null;
  }
  return (
    <View style={styles.wrap}>
      {posts.map(post => (
        <Pressable
          key={`pin-${post.id}`}
          accessibilityRole="button"
          accessibilityLabel={`Bài đã ghim: ${post.title}`}
          onPress={() => onPress(post)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <View style={styles.label}>
            <Icon name="bookmark" size={13} color={ev.accent} />
            <Text
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={styles.labelText}
            >
              Đã ghim
            </Text>
          </View>
          <Text style={styles.title} numberOfLines={3}>
            {post.title}
          </Text>
          <Text style={text.caption} numberOfLines={1}>
            {[post.author_name ?? 'Ẩn danh', timeAgo(post.created_at)].join(
              ', ',
            )}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Full-bleed inside the padded list header.
  wrap: {
    marginHorizontal: -spacing.gutter,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: '#D1D1D6',
  },
  row: {
    backgroundColor: ev.violetWash,
    paddingHorizontal: spacing.gutter,
    paddingVertical: space.sm + 2,
    gap: 3,
  },
  pressed: { backgroundColor: ev.lavender },
  label: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  labelText: { fontSize: 13, fontWeight: '600', color: ev.accent },
  title: { ...text.title, marginTop: 1 },
});

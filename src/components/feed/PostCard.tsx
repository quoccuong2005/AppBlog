// [TV2] Thẻ bài viết trong danh sách.
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { CategoryRef, FeedPost } from '../../api/feed.models';
import { colors, type } from '../../theme';
import { compactNumber, timeAgo } from '../../utils/postFormat';
import { Avatar, Icon, shared } from '../ui';
import { isImageUrl, PostImage } from './PostImage';

function PostCardBase({
  post,
  onPress,
  onPressCategory,
}: {
  post: FeedPost;
  onPress: (post: FeedPost) => void;
  onPressCategory?: (category: CategoryRef) => void;
}) {
  const author = post.author_name ?? 'Ẩn danh';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={post.title}
      onPress={() => onPress(post)}
      style={({ pressed }) => [
        shared.card,
        styles.card,
        pressed && styles.pressed,
      ]}
    >
      {isImageUrl(post.thumbnail) && (
        <PostImage uri={post.thumbnail} style={styles.thumb} />
      )}
      <View style={styles.body}>
        {(post.category_name || post.is_pinned) && (
          <View style={styles.meta}>
            {post.category_name && (
              <Pressable
                hitSlop={8}
                disabled={!onPressCategory || !post.category_slug}
                onPress={() =>
                  onPressCategory?.({
                    id: post.category_id,
                    name: post.category_name ?? '',
                    slug: post.category_slug,
                  })
                }
              >
                <Text style={styles.category}>{post.category_name}</Text>
              </Pressable>
            )}
            {post.is_pinned && (
              <View style={styles.pinned}>
                <Icon name="bookmark" size={12} color={colors.amber} />
                <Text style={styles.pinnedText}>Đã ghim</Text>
              </View>
            )}
          </View>
        )}
        <Text style={type.title} numberOfLines={2}>
          {post.title}
        </Text>
        {post.excerpt && post.excerpt !== post.title && (
          <Text style={type.muted} numberOfLines={2}>
            {post.excerpt}
          </Text>
        )}
        <View style={styles.footer}>
          <Avatar name={author} uri={post.author_avatar} size={22} />
          <Text style={[type.small, styles.author]} numberOfLines={1}>
            {author}
          </Text>
          <Text style={type.small}>· {timeAgo(post.created_at)}</Text>
          <View style={shared.grow} />
          <Icon name="eye" size={13} color={colors.soft} />
          <Text style={type.small}>{compactNumber(post.view_count)}</Text>
          {post.comment_count !== null && <>
            <Icon name="message-circle" size={13} color={colors.soft} />
            <Text style={type.small}>{compactNumber(post.comment_count)}</Text>
          </>}
        </View>
      </View>
    </Pressable>
  );
}

export const PostCard = memo(PostCardBase);

const styles = StyleSheet.create({
  card: { padding: 0, overflow: 'hidden' },
  pressed: { opacity: 0.8 },
  thumb: { width: '100%', aspectRatio: 16 / 9 },
  body: { padding: 16, gap: 6 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  category: {
    color: colors.accentDark,
    backgroundColor: colors.lavender,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  pinned: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pinnedText: { color: colors.amber, fontSize: 12, fontWeight: '700' },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
  },
  author: { color: colors.ink, fontWeight: '600', maxWidth: 120 },
});

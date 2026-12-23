// Threads-style post-list building blocks: compact brand header, category
// pills with the sort pill, and the post row (avatar, byline, title, excerpt,
// cover, like and comment actions).
// `HomePostCard` is the single post row of the app (feed/PostCard re-exports it).
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import type {
  CategoryRef,
  FeedCategory,
  FeedPost,
  FeedSort,
} from '../../api/feed.models';
import { compactNumber, plainExcerpt, timeAgo } from '../../utils/postFormat';
import { feedApi } from '../../api/feed.api';
import { errorMessage } from '../../api/client';
import { useRequireSignIn } from '../../auth/useRequireSignIn';
import { Avatar, Icon, IconButton } from '../ui';
import { LogoMark } from '../LogoMark';
import { isImageUrl, PostImage } from '../feed/PostImage';
import { useLargeText } from '../../design/useLargeText';
import { useReducedMotion } from '../../design/useReducedMotion';
import {
  COMPACT_FONT_SCALE,
  HEADING_FONT_SCALE,
  ev,
  text,
} from '../../design/tokens';
import { spacing } from '../../theme';

const SEPARATOR = '#D1D1D6';

/* ------------------------------------------------------------------ header */

export function HomeHeader({
  onSearch,
  onBack,
}: {
  onSearch: () => void;
  /** Shown when the feed is pushed on a stack (admin "Xem blog"). */
  onBack?: () => void;
}) {
  return (
    <View style={styles.toolbar}>
      {onBack && (
        <View style={styles.toolbarBack}>
          <IconButton label="Quay lại" name="chevron-left" onPress={onBack} />
        </View>
      )}
      <View style={[styles.brandRow, styles.grow]}>
        <LogoMark size={28} />
        <Text
          accessibilityRole="header"
          style={styles.brand}
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
        >
          AppBlog
        </Text>
      </View>
      <IconButton label="Tìm kiếm" name="search" onPress={onSearch} />
    </View>
  );
}

/* ---------------------------------------------------------- category chips */

export const HOME_ALL: CategoryRef = { id: null, name: 'Tất cả', slug: null };

/**
 * Category pills: the selected one is filled ink, the rest outlined. The
 * strip scrolls so the selected pill stays in view; `trailing` (the sort
 * pill) sits at the end of the same row.
 */
export function HomeCategoryChips({
  categories,
  selectedId,
  onSelect,
  trailing,
}: {
  categories: FeedCategory[];
  selectedId: number | null;
  onSelect: (category: CategoryRef) => void;
  trailing?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const tabs = useMemo<Array<CategoryRef & { count?: number }>>(
    () => [
      HOME_ALL,
      ...categories.map(c => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        count: c.post_count,
      })),
    ],
    [categories],
  );

  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const layouts = useRef<Record<string, number>>({});
  const key = String(selectedId ?? 'all');

  useEffect(() => {
    const x = layouts.current[key];
    if (x !== undefined) {
      scroll.current?.scrollTo({
        x: Math.max(0, x - spacing.gutter),
        animated: !reduced,
      });
    }
  }, [key, reduced]);

  return (
    <View style={styles.chipsWrap}>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        accessibilityLabel="Danh mục"
      >
        {tabs.map(tab => {
          const id = String(tab.id ?? 'all');
          const active = tab.id === selectedId;
          return (
            <Pressable
              key={id}
              onLayout={(event: LayoutChangeEvent) => {
                layouts.current[id] = event.nativeEvent.layout.x;
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={
                tab.count === undefined
                  ? 'Tất cả bài viết'
                  : `${tab.name}, ${tab.count} bài viết`
              }
              onPress={() =>
                onSelect({ id: tab.id, name: tab.name, slug: tab.slug })
              }
              hitSlop={{ top: 5, bottom: 5 }}
              style={({ pressed }) => [
                styles.chip,
                active && styles.chipActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={[styles.chipText, active && styles.chipTextActive]}
              >
                {tab.name}
              </Text>
            </Pressable>
          );
        })}
        {trailing}
      </ScrollView>
    </View>
  );
}

/* ----------------------------------------------------------------- sorting */

const SORTS: Array<{ key: FeedSort; label: string }> = [
  { key: 'newest', label: 'Mới nhất' },
  { key: 'popular', label: 'Phổ biến' },
  { key: 'oldest', label: 'Cũ nhất' },
];

/** Sort pill: opens the native iOS menu of the three sorts. */
export function HomeSortChip({
  sort,
  onSort,
}: {
  sort: FeedSort;
  onSort: (sort: FeedSort) => void;
}) {
  const current = SORTS.find(option => option.key === sort) ?? SORTS[0];

  const openMenu = () => {
    if (Platform.OS !== 'ios') {
      const next = SORTS[(SORTS.indexOf(current) + 1) % SORTS.length];
      onSort(next.key);
      return;
    }
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: 'Sắp xếp bài viết',
        options: [...SORTS.map(option => option.label), 'Hủy'],
        cancelButtonIndex: SORTS.length,
        tintColor: ev.accent,
      },
      index => {
        if (index < SORTS.length) {
          onSort(SORTS[index].key);
        }
      },
    );
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Sắp xếp: ${current.label}`}
      accessibilityHint="Mở danh sách cách sắp xếp bài viết"
      onPress={openMenu}
      hitSlop={{ top: 5, bottom: 5 }}
      style={({ pressed }) => [
        styles.chip,
        styles.sortChip,
        pressed && styles.pressed,
      ]}
    >
      <Text maxFontSizeMultiplier={COMPACT_FONT_SCALE} style={styles.chipText}>
        {current.label}
      </Text>
      <Icon name="chevron-down" size={15} color={ev.ink} />
    </Pressable>
  );
}

/* --------------------------------------------------------------- post row */

type CardProps = {
  post: FeedPost;
  onPress: (post: FeedPost) => void;
  onPressCategory?: (category: CategoryRef) => void;
};

function cardHint(post: FeedPost, excerpt: string): string {
  const parts = [
    post.author_name ?? 'Ẩn danh',
    post.category_name,
    timeAgo(post.created_at),
    excerpt,
  ];
  return parts.filter(Boolean).join(', ');
}

type LikeState = { liked: boolean; likes: number };

/**
 * Like from the list: optimistic, one request at a time, rolled back with an
 * alert when the server refuses. Guests get the sign-in sheet instead. The
 * local value follows the post again whenever the list reloads it.
 */
function useCardLike(post: FeedPost) {
  const requireSignIn = useRequireSignIn();
  const [local, setLocal] = useState<LikeState | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    setLocal(null);
  }, [post.id, post.is_liked, post.likes_count]);

  const value = local ?? { liked: post.is_liked, likes: post.likes_count };
  const toggle = async () => {
    if (busy.current || !requireSignIn('Đăng nhập để thích bài viết.')) {
      return;
    }
    busy.current = true;
    const previous = value;
    const liked = !previous.liked;
    setLocal({
      liked,
      likes: Math.max(0, previous.likes + (liked ? 1 : -1)),
    });
    try {
      const result = await feedApi.toggleLike(post.id);
      if (mounted.current) {
        setLocal(current => ({
          liked: result.liked ?? current?.liked ?? liked,
          likes: result.likes ?? current?.likes ?? previous.likes,
        }));
      }
    } catch (failure) {
      if (mounted.current) {
        setLocal(previous);
      }
      Alert.alert('Không thể thích bài viết', errorMessage(failure));
    } finally {
      busy.current = false;
    }
  };
  return { ...value, toggle };
}

function HomePostCardBase({ post, onPress, onPressCategory }: CardProps) {
  const large = useLargeText();
  const author = post.author_name ?? 'Ẩn danh';
  const hasImage = isImageUrl(post.thumbnail);
  const category = post.category_name;
  const excerpt = useMemo(() => plainExcerpt(post.excerpt), [post.excerpt]);
  const like = useCardLike(post);
  const canOpenCategory = Boolean(
    onPressCategory && post.category_slug && category,
  );
  const time = timeAgo(post.created_at);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={post.title}
      accessibilityHint={cardHint(post, excerpt)}
      // The row is one VoiceOver element on iOS, so its inner buttons are
      // offered as actions (swipe up/down) instead.
      accessibilityActions={
        post.like_known
          ? [
              { name: 'like', label: like.liked ? 'Bỏ thích' : 'Thích' },
              { name: 'comments', label: 'Xem bình luận' },
            ]
          : [{ name: 'comments', label: 'Xem bình luận' }]
      }
      onAccessibilityAction={event => {
        if (event.nativeEvent.actionName === 'like') {
          like.toggle();
        } else {
          onPress(post);
        }
      }}
      onPress={() => onPress(post)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <Avatar name={author} uri={post.author_avatar} size={36} />
      <View style={styles.rowBody}>
        {post.is_pinned && (
          <View style={styles.pin}>
            <Icon name="bookmark" size={12} color={ev.muted} />
            <Text
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={styles.pinText}
            >
              Đã ghim
            </Text>
          </View>
        )}
        <View style={styles.byline}>
          <Text
            maxFontSizeMultiplier={COMPACT_FONT_SCALE}
            style={styles.author}
            numberOfLines={1}
          >
            {author}
          </Text>
          {category ? (
            <Pressable
              hitSlop={10}
              disabled={!canOpenCategory}
              accessibilityRole="link"
              accessibilityLabel={`Mở danh mục ${category}`}
              onPress={() =>
                onPressCategory?.({
                  id: post.category_id,
                  name: category,
                  slug: post.category_slug,
                })
              }
              style={styles.categoryLink}
            >
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={styles.bylineMuted}
                numberOfLines={1}
              >
                {`› ${category}`}
              </Text>
            </Pressable>
          ) : null}
          {time ? (
            <Text
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={[styles.bylineMuted, styles.time]}
              numberOfLines={1}
            >
              {time}
            </Text>
          ) : null}
        </View>
        <Text
          style={styles.title}
          numberOfLines={large ? undefined : 3}
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
        >
          {post.title}
        </Text>
        {excerpt ? (
          <Text style={styles.excerpt} numberOfLines={large ? 4 : 2}>
            {excerpt}
          </Text>
        ) : null}
        {hasImage && <PostImage uri={post.thumbnail} style={styles.cover} />}
        <View style={styles.actions}>
          {post.like_known && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Thích, ${like.likes} lượt`}
              accessibilityState={{ selected: like.liked }}
              onPress={like.toggle}
              hitSlop={6}
              style={({ pressed }) => [
                styles.action,
                pressed && styles.pressed,
              ]}
            >
              <Icon
                name="heart"
                size={19}
                color={like.liked ? ev.danger : ev.muted}
              />
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={[styles.actionText, like.liked && styles.actionLiked]}
              >
                {compactNumber(like.likes)}
              </Text>
            </Pressable>
          )}
          {post.comment_count !== null && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Bình luận, ${post.comment_count}`}
              onPress={() => onPress(post)}
              hitSlop={6}
              style={({ pressed }) => [
                styles.action,
                pressed && styles.pressed,
              ]}
            >
              <Icon name="message-circle" size={19} color={ev.muted} />
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={styles.actionText}
              >
                {compactNumber(post.comment_count)}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export const HomePostCard = memo(HomePostCardBase);

/* ------------------------------------------------------------------ styles */

const styles = StyleSheet.create({
  grow: { flex: 1 },
  pressed: { opacity: 0.55 },

  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: -12,
    minHeight: 48,
  },
  toolbarBack: { marginLeft: -12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: ev.ink,
    letterSpacing: -0.5,
  },

  // Full-bleed pill strip with a hairline under it.
  chipsWrap: {
    marginHorizontal: -spacing.gutter,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEPARATOR,
  },
  chips: { paddingHorizontal: spacing.gutter, gap: 8 },
  chip: {
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: SEPARATOR,
    backgroundColor: ev.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: ev.ink, borderColor: ev.ink },
  chipText: { fontSize: 15, fontWeight: '600', color: ev.ink },
  chipTextActive: { color: ev.surface },
  sortChip: { flexDirection: 'row', gap: 4, paddingHorizontal: 12 },

  row: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 14,
    paddingBottom: 6,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEPARATOR,
  },
  rowPressed: { backgroundColor: ev.highlight },
  rowBody: { flex: 1, minWidth: 0, gap: 3 },
  pin: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pinText: { fontSize: 13, fontWeight: '600', color: ev.muted },
  byline: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  author: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: ev.ink,
    flexShrink: 0,
    maxWidth: '55%',
  },
  categoryLink: { flexShrink: 1 },
  bylineMuted: { fontSize: 15, lineHeight: 20, color: ev.muted },
  time: { flexShrink: 0 },
  title: { ...text.title, fontWeight: '700', marginTop: 1 },
  excerpt: { fontSize: 15, lineHeight: 20, color: '#3A3A3C' },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    marginTop: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: SEPARATOR,
  },
  actions: { flexDirection: 'row', gap: 10, marginLeft: -8, marginTop: 2 },
  action: {
    minHeight: 40,
    minWidth: 44,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionText: { fontSize: 14, color: ev.muted, fontVariant: ['tabular-nums'] },
  actionLiked: { color: ev.danger },
});

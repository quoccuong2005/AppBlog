// Direction A (minimal iOS) post-list building blocks: large-title header,
// text category tabs with a sliding underline, the sort menu and the post row.
// `HomePostCard` is the single post row of the app (feed/PostCard re-exports it).
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Animated,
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
import { compactNumber, timeAgo } from '../../utils/postFormat';
import { Icon, IconButton, type IconName } from '../ui';
import { isImageUrl, PostImage } from '../feed/PostImage';
import { useLargeText } from '../../design/useLargeText';
import { useReducedMotion } from '../../design/useReducedMotion';
import {
  COMPACT_FONT_SCALE,
  HEADING_FONT_SCALE,
  ev,
  space,
  text,
} from '../../design/tokens';
import { spacing } from '../../theme';

const SEPARATOR = '#D1D1D6';

/* ------------------------------------------------------------------ header */

export function greetingFor(hour: number): string {
  if (hour < 11) {
    return 'Chào buổi sáng';
  }
  if (hour < 18) {
    return 'Chào buổi chiều';
  }
  return 'Chào buổi tối';
}

export function HomeHeader({
  userName,
  onSearch,
  onBack,
}: {
  userName?: string | null;
  onSearch: () => void;
  /** Shown when the feed is pushed on a stack (admin "Xem blog"). */
  onBack?: () => void;
}) {
  const greeting = greetingFor(new Date().getHours());
  return (
    <View>
      <View style={styles.toolbar}>
        {onBack && (
          <View style={styles.toolbarBack}>
            <IconButton label="Quay lại" name="chevron-left" onPress={onBack} />
          </View>
        )}
        <IconButton label="Tìm kiếm" name="search" onPress={onSearch} />
      </View>
      <Text
        accessibilityRole="header"
        style={text.largeTitle}
        maxFontSizeMultiplier={HEADING_FONT_SCALE}
      >
        Trang chủ
      </Text>
      <Text style={styles.greeting} maxFontSizeMultiplier={COMPACT_FONT_SCALE}>
        {userName ? `${greeting}, ${userName}` : greeting}
      </Text>
    </View>
  );
}

/* ---------------------------------------------------------- category tabs */

export const HOME_ALL: CategoryRef = { id: null, name: 'Tất cả', slug: null };

type TabLayout = { x: number; width: number };
const INDICATOR_BASE = 100;

/**
 * Text tabs for categories. The violet underline slides and stretches to the
 * selected tab (native-driver translate + scale; it jumps with Reduce Motion),
 * and the strip scrolls so the selected tab stays in view.
 */
export function HomeCategoryChips({
  categories,
  selectedId,
  onSelect,
}: {
  categories: FeedCategory[];
  selectedId: number | null;
  onSelect: (category: CategoryRef) => void;
}) {
  const reduced = useReducedMotion();
  // Categories with posts first (stable for equal counts).
  const tabs = useMemo<Array<CategoryRef & { count?: number }>>(() => {
    const sorted = categories
      .map((category, index) => ({ category, index }))
      .sort(
        (a, b) =>
          Number(b.category.post_count > 0) -
            Number(a.category.post_count > 0) || a.index - b.index,
      )
      .map(entry => entry.category);
    return [
      HOME_ALL,
      ...sorted.map(c => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        count: c.post_count,
      })),
    ];
  }, [categories]);

  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [layouts, setLayouts] = useState<Record<string, TabLayout>>({});
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleX = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const key = String(selectedId ?? 'all');
  const target = layouts[key];

  useEffect(() => {
    if (!target) {
      return;
    }
    const x = target.x + target.width / 2 - INDICATOR_BASE / 2;
    const scale = target.width / INDICATOR_BASE;
    scroll.current?.scrollTo({
      x: Math.max(0, target.x - spacing.gutter),
      animated: !reduced && placed.current,
    });
    if (reduced || !placed.current) {
      translateX.setValue(x);
      scaleX.setValue(scale);
      placed.current = true;
      return;
    }
    const animation = Animated.parallel([
      Animated.spring(translateX, {
        toValue: x,
        friction: 9,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scaleX, {
        toValue: scale,
        friction: 9,
        tension: 90,
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [target, reduced, translateX, scaleX]);

  const onTabLayout = (id: string) => (event: LayoutChangeEvent) => {
    const { x, width } = event.nativeEvent.layout;
    setLayouts(current =>
      current[id]?.x === x && current[id]?.width === width
        ? current
        : { ...current, [id]: { x, width } },
    );
  };

  return (
    <View style={styles.tabsWrap}>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
        accessibilityLabel="Danh mục"
      >
        {tabs.map(tab => {
          const id = String(tab.id ?? 'all');
          const active = tab.id === selectedId;
          const empty = tab.count === 0;
          return (
            <Pressable
              key={id}
              onLayout={onTabLayout(id)}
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
              style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
            >
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={[
                  styles.tabText,
                  active && styles.tabTextActive,
                  empty && !active && styles.tabTextEmpty,
                ]}
              >
                {tab.name}
              </Text>
            </Pressable>
          );
        })}
        {target && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.indicator,
              { transform: [{ translateX }, { scaleX }] },
            ]}
          />
        )}
      </ScrollView>
    </View>
  );
}

/* ------------------------------------------------------ section + sorting */

const SORTS: Array<{ key: FeedSort; label: string }> = [
  { key: 'newest', label: 'Mới nhất' },
  { key: 'popular', label: 'Phổ biến' },
  { key: 'oldest', label: 'Cũ nhất' },
];

/** Section title with the sort control: a native iOS menu of the three sorts. */
export function HomeSectionBar({
  title,
  sort,
  onSort,
}: {
  title: string;
  sort: FeedSort;
  onSort: (sort: FeedSort) => void;
}) {
  const large = useLargeText();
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
    <View style={[styles.section, large && styles.sectionStacked]}>
      <Text
        accessibilityRole="header"
        style={[text.headline, styles.grow]}
        numberOfLines={large ? undefined : 1}
        maxFontSizeMultiplier={HEADING_FONT_SCALE}
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sắp xếp: ${current.label}`}
        accessibilityHint="Mở danh sách cách sắp xếp bài viết"
        onPress={openMenu}
        hitSlop={8}
        style={({ pressed }) => [styles.sortButton, pressed && styles.dim]}
      >
        <Text
          maxFontSizeMultiplier={COMPACT_FONT_SCALE}
          style={styles.sortText}
        >
          {current.label}
        </Text>
        <Icon name="chevron-down" size={16} color={ev.accent} />
      </Pressable>
    </View>
  );
}

/* --------------------------------------------------------------- post row */

type CardProps = {
  post: FeedPost;
  onPress: (post: FeedPost) => void;
  onPressCategory?: (category: CategoryRef) => void;
};

function cardHint(post: FeedPost): string {
  const parts = [
    post.category_name,
    post.author_name ?? 'Ẩn danh',
    timeAgo(post.created_at),
    `${post.likes_count} lượt thích`,
  ];
  if (post.comment_count !== null) {
    parts.push(`${post.comment_count} bình luận`);
  }
  return parts.filter(Boolean).join(', ');
}

function Stat({ icon, value }: { icon: IconName; value: number }) {
  return (
    <View style={styles.stat}>
      <Icon name={icon} size={12} color={ev.muted} />
      <Text maxFontSizeMultiplier={COMPACT_FONT_SCALE} style={styles.metaText}>
        {compactNumber(value)}
      </Text>
    </View>
  );
}

function HomePostCardBase({ post, onPress, onPressCategory }: CardProps) {
  const large = useLargeText();
  const author = post.author_name ?? 'Ẩn danh';
  const hasImage = isImageUrl(post.thumbnail);
  const category = post.category_name;
  const canOpenCategory = Boolean(
    onPressCategory && post.category_slug && category,
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={post.title}
      accessibilityHint={cardHint(post)}
      onPress={() => onPress(post)}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowText}>
        <View style={styles.kicker}>
          {post.is_pinned && (
            <View style={styles.pin}>
              <Icon name="bookmark" size={12} color={ev.accent} />
              <Text style={styles.pinText}>Đã ghim</Text>
            </View>
          )}
          {category && (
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
            >
              <Text
                maxFontSizeMultiplier={COMPACT_FONT_SCALE}
                style={text.overline}
                numberOfLines={1}
              >
                {category}
              </Text>
            </Pressable>
          )}
        </View>
        <Text
          style={styles.title}
          numberOfLines={large ? undefined : 3}
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
        >
          {post.title}
        </Text>
        <View style={styles.meta}>
          <Text
            maxFontSizeMultiplier={COMPACT_FONT_SCALE}
            style={[styles.metaText, styles.author]}
            numberOfLines={1}
          >
            {author}
          </Text>
          <Text
            maxFontSizeMultiplier={COMPACT_FONT_SCALE}
            style={styles.metaText}
            numberOfLines={1}
          >
            {timeAgo(post.created_at)}
          </Text>
          <Stat icon="heart" value={post.likes_count} />
          {post.comment_count !== null && (
            <Stat icon="message-circle" value={post.comment_count} />
          )}
        </View>
      </View>
      {hasImage && !large && (
        <PostImage uri={post.thumbnail} style={styles.thumb} />
      )}
    </Pressable>
  );
}

export const HomePostCard = memo(HomePostCardBase);

/* ------------------------------------------------------------------ styles */

const styles = StyleSheet.create({
  grow: { flex: 1 },
  dim: { opacity: 0.5 },
  pressed: { opacity: 0.55 },

  toolbar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginRight: -12,
    minHeight: 44,
  },
  toolbarBack: { flex: 1, marginLeft: -12 },
  greeting: { ...text.caption, fontSize: 15, lineHeight: 20, marginTop: 2 },

  // Full-bleed tab strip with a hairline under it.
  tabsWrap: {
    marginHorizontal: -spacing.gutter,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEPARATOR,
  },
  tabs: { paddingHorizontal: spacing.gutter, gap: 22 },
  tab: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: { fontSize: 15, fontWeight: '500', color: ev.muted },
  tabTextActive: { fontWeight: '600', color: ev.ink },
  tabTextEmpty: { color: ev.soft },
  indicator: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: INDICATOR_BASE,
    height: 2,
    borderRadius: 1,
    backgroundColor: ev.accent,
  },

  section: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  sectionStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  sortButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  sortText: { fontSize: 15, color: ev.accent },

  row: {
    flexDirection: 'row',
    gap: 14,
    paddingBottom: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: SEPARATOR,
  },
  rowPressed: { opacity: 0.6 },
  rowText: { flex: 1, gap: 3 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  pin: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  pinText: { fontSize: 13, fontWeight: '600', color: ev.accent },
  title: { ...text.title },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 10,
    rowGap: 2,
    marginTop: 3,
  },
  metaText: {
    fontSize: 13,
    lineHeight: 18,
    color: ev.muted,
    fontVariant: ['tabular-nums'],
  },
  author: { flexShrink: 1, maxWidth: '60%' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  thumb: { width: 76, height: 76, borderRadius: 10 },
});

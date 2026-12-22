// [TV2] Chi tiết bài viết: nội dung HTML, tác giả, lượt xem, Like (Optimistic UI),
// báo cáo bài viết, menu 3 chấm cho Admin (ghim / khoá bình luận / ẩn / xoá).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import RenderHtml, { type MixedStyleRecord } from 'react-native-render-html';
import { adminPostApi } from '../../api/adminPost.api';
import { errorMessage, statusOf } from '../../api/client';
import { feedApi } from '../../api/feed.api';
import type { FeedPost } from '../../api/feed.models';
import { useAuth } from '../../auth/AuthContext';
import {
  ActionSheet,
  type SheetAction,
} from '../../components/feed/ActionSheet';
import { isImageUrl, PostImage } from '../../components/feed/PostImage';
import { ReasonSheet } from '../../components/feed/ReasonSheet';
import { CommentSection } from '../../components/comments/CommentSection';
import { LoadingRows } from '../../components/LoadingRows';
import {
  Avatar,
  EmptyState,
  Icon,
  IconButton,
  Screen,
  shared,
  TextButton,
} from '../../components/ui';
import { invalidateFeed } from '../../hooks/useFeedSync';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { colors, spacing, type } from '../../theme';
import {
  compactNumber,
  formatDate,
  STATUS_LABEL,
  toHtml,
} from '../../utils/postFormat';

const REPORT_PRESETS = [
  'Spam / quảng cáo',
  'Nội dung phản cảm',
  'Thông tin sai lệch',
  'Vi phạm bản quyền',
  'Ngôn từ thù ghét',
];

type AdminToggle = (id: number) => Promise<Partial<FeedPost>>;

export function PostDetailScreen({
  route,
  navigation,
}: FeedRootProps<'PostDetail'>) {
  const { slug, postId, fallbackPost, focusCommentId } = route.params;
  const { width } = useWindowDimensions();
  const { state } = useAuth();
  const isAdmin = state.user?.role === 'admin';

  const [post, setPost] = useState<FeedPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [commentsRefreshKey, setCommentsRefreshKey] = useState(0);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrolledCommentId = useRef<number | undefined>(undefined);
  const scrollToComment = useCallback((view: React.ComponentRef<typeof View>) => {
    const scroll = scrollRef.current;
    const content = scroll?.getInnerViewRef();
    if (focusCommentId === undefined || !scroll || !content || scrolledCommentId.current === focusCommentId) {
      return;
    }
    view.measureLayout(content, (_x, y) => {
      if (scrollRef.current === scroll && scrolledCommentId.current !== focusCommentId) {
        scrolledCommentId.current = focusCommentId;
        scroll.scrollTo({ y: Math.max(0, y - 12), animated: true });
      }
    }, () => {});
  }, [focusCommentId]);
  const likeBusy = useRef(false);
  const postRef = useRef(post);
  postRef.current = post;

  const load = useCallback(
    async (isRefresh = false, signal?: AbortSignal) => {
      if (isRefresh) {
        setRefreshing(true);
      }
      try {
        const next =
          postId === undefined
            ? await feedApi.get(slug, signal)
            : await feedApi.getApprovedPostById(postId, signal);
        if (!signal?.aborted) {
          setPost(next);
          setError('');
        }
      } catch (failure) {
        if (signal?.aborted) {
          return;
        }
        if (fallbackPost) {
          // Bài chưa duyệt / đã ẩn không đọc được qua API công khai -> dùng dữ liệu admin.
          setPost(current => current ?? fallbackPost);
        } else if (isRefresh && postRef.current) {
          Alert.alert('Không làm mới được', errorMessage(failure));
        } else {
          setError(
            statusOf(failure) === 404
              ? 'Bài viết không tồn tại hoặc đã bị ẩn.'
              : errorMessage(failure),
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [slug, postId, fallbackPost],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(false, controller.signal);
    return () => controller.abort();
  }, [load]);

  // ---- Like với Optimistic UI ----
  const onLike = async () => {
    if (!post || likeBusy.current) {
      return;
    }
    likeBusy.current = true;
    const previous = { is_liked: post.is_liked, likes_count: post.likes_count };
    const liked = !previous.is_liked;
    setPost(
      current =>
        current && {
          ...current,
          is_liked: liked,
          likes_count: Math.max(0, previous.likes_count + (liked ? 1 : -1)),
        },
    );
    try {
      const result = await feedApi.toggleLike(post.id);
      setPost(
        current =>
          current && {
            ...current,
            is_liked: result.liked ?? current.is_liked,
            likes_count: result.likes ?? current.likes_count,
          },
      );
    } catch (failure) {
      setPost(current => current && { ...current, ...previous }); // hoàn tác
      Alert.alert('Không thể thích bài viết', errorMessage(failure));
    } finally {
      likeBusy.current = false;
    }
  };

  const onReport = async (reason: string) => {
    if (!post) {
      return;
    }
    await feedApi.report(post.id, reason); // lỗi -> ReasonSheet hiện thông báo
    setReportOpen(false);
    Alert.alert(
      'Đã gửi báo cáo',
      'Cảm ơn bạn! Quản trị viên sẽ xem xét báo cáo này.',
    );
  };

  // ---- Quick Actions cho Admin ----
  const runAdmin = async (
    action: AdminToggle,
    patchLocal: (current: FeedPost) => Partial<FeedPost>,
    affectsFeed = true,
  ) => {
    if (!post) {
      return;
    }
    try {
      const confirmed = await action(post.id);
      setPost(
        current =>
          current && { ...current, ...patchLocal(current), ...confirmed },
      );
      if (affectsFeed) {
        invalidateFeed();
      }
    } catch (failure) {
      Alert.alert('Thao tác thất bại', errorMessage(failure));
    }
  };

  const confirmDelete = () =>
    Alert.alert('Xoá bài viết?', 'Thao tác này không thể hoàn tác.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          if (!post) {
            return;
          }
          try {
            await adminPostApi.remove(post.id);
            invalidateFeed();
            navigation.goBack();
          } catch (failure) {
            Alert.alert('Xoá thất bại', errorMessage(failure));
          }
        },
      },
    ]);

  const adminActions: SheetAction[] = post
    ? [
        {
          key: 'pin',
          icon: 'bookmark',
          label: post.is_pinned ? 'Bỏ ghim bài viết' : 'Ghim lên đầu trang chủ',
          onPress: () =>
            runAdmin(adminPostApi.togglePin, current => ({
              is_pinned: !current.is_pinned,
            })),
        },
        {
          key: 'lock',
          icon: post.comment_locked ? 'unlock' : 'lock',
          label: post.comment_locked ? 'Mở khoá bình luận' : 'Khoá bình luận',
          onPress: () =>
            runAdmin(
              adminPostApi.toggleLockComments,
              current => ({ comment_locked: !current.comment_locked }),
              false,
            ),
        },
        {
          key: 'hide',
          icon: post.status === 'hidden' ? 'eye' : 'eye-off',
          label:
            post.status === 'hidden'
              ? 'Hiện lại bài viết'
              : 'Ẩn bài viết vi phạm',
          destructive: post.status !== 'hidden',
          onPress: () =>
            runAdmin(adminPostApi.toggleHide, current => ({
              status: current.status === 'hidden' ? 'approved' : 'hidden',
            })),
        },
        {
          key: 'delete',
          icon: 'trash-2',
          label: 'Xoá bài viết',
          destructive: true,
          onPress: confirmDelete,
        },
      ]
    : [];

  const topBar = (
    <View style={[shared.contentWidth, styles.topBar]}>
      <IconButton
        label="Quay lại"
        name="arrow-left"
        onPress={navigation.goBack}
      />
      <View style={shared.grow} />
      {isAdmin && post && (
        <IconButton
          label="Menu quản trị"
          name="more-vertical"
          onPress={() => setMenuOpen(true)}
        />
      )}
    </View>
  );

  if (loading || error || !post) {
    return (
      <Screen bottom>
        {topBar}
        <View style={[shared.contentWidth, shared.horizontal]}>
          {loading ? (
            <LoadingRows />
          ) : (
            <EmptyState
              icon="alert-circle"
              title={error || 'Không tải được bài viết'}
              action={
                <TextButton
                  label="Thử lại"
                  onPress={() => {
                    setLoading(true);
                    load();
                  }}
                />
              }
            />
          )}
        </View>
      </Screen>
    );
  }

  const author = post.author_name ?? 'Ẩn danh';
  const authorId = post.author_id;
  const contentWidth =
    Math.min(width, spacing.pageMaxWidth) - spacing.gutter * 2;

  return (
    <Screen bottom>
      {topBar}
      <ScrollView
        ref={scrollRef}
        style={shared.grow}
        contentContainerStyle={[shared.contentWidth, styles.scroll]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              load(true);
              setCommentsRefreshKey(key => key + 1);
            }}
            colors={[colors.accent]}
            tintColor={colors.accent}
          />
        }
      >
        {isImageUrl(post.thumbnail) && (
          <PostImage uri={post.thumbnail} style={styles.cover} />
        )}
        <View style={styles.badges}>
          {post.category_name && (
            <Pressable
              accessibilityRole="link"
              disabled={!post.category_slug}
              onPress={() =>
                navigation.push('CategoryPosts', {
                  category: {
                    id: post.category_id,
                    name: post.category_name ?? '',
                    slug: post.category_slug,
                  },
                })
              }
            >
              <Text style={[styles.badge, styles.category]}>
                {post.category_name}
              </Text>
            </Pressable>
          )}
          {post.is_pinned && (
            <Text style={[styles.badge, styles.pinned]}>Đã ghim</Text>
          )}
          {post.comment_locked && (
            <Text style={[styles.badge, styles.locked]}>Khoá bình luận</Text>
          )}
          {isAdmin && post.status && post.status !== 'approved' && (
            <Text style={[styles.badge, styles.status]}>
              {STATUS_LABEL[post.status]}
            </Text>
          )}
        </View>

        <Text accessibilityRole="header" style={type.heading}>
          {post.title}
        </Text>

        <Pressable
          accessibilityRole={authorId === null ? undefined : 'link'}
          accessibilityLabel={
            authorId === null ? undefined : `Xem hồ sơ ${author}`
          }
          disabled={authorId === null}
          onPress={() => {
            if (authorId !== null) {
              navigation.push('AuthorProfile', { userId: authorId });
            }
          }}
          style={({ pressed }) => [shared.row, pressed && styles.authorPressed]}
        >
          <Avatar name={author} uri={post.author_avatar} size={40} />
          <View style={shared.grow}>
            <Text style={type.label}>{author}</Text>
            <Text style={type.small}>
              {formatDate(post.created_at)} · {compactNumber(post.view_count)}{' '}
              lượt xem
            </Text>
          </View>
          {authorId !== null && (
            <Icon name="chevron-right" size={18} color={colors.muted} />
          )}
        </Pressable>

        <RenderHtml
          contentWidth={contentWidth}
          source={{ html: toHtml(post.content ?? post.excerpt ?? '') }}
          baseStyle={htmlBase}
          tagsStyles={tagsStyles}
          enableExperimentalMarginCollapsing
        />

        {post.author_bio && (
          <View style={[shared.card, styles.bio]}>
            <Text style={type.label}>Về tác giả</Text>
            <Text style={type.muted}>{post.author_bio}</Text>
          </View>
        )}

        <CommentSection key={post.id} postId={post.id} postAuthorId={post.author_id} commentLocked={post.comment_locked}
          focusCommentId={focusCommentId}
          onFocusedLayout={scrollToComment}
          refreshKey={commentsRefreshKey}
          onCountChange={count => setPost(current => current && current.comment_count !== count ? {...current, comment_count: count} : current)} />
      </ScrollView>

      <View style={styles.actionBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={post.is_liked ? 'Bỏ thích' : 'Thích'}
          accessibilityState={{ selected: post.is_liked }}
          onPress={onLike}
          style={[styles.action, post.is_liked && styles.liked]}
        >
          <Icon
            name="heart"
            size={18}
            color={post.is_liked ? colors.danger : colors.ink}
          />
          <Text style={[type.label, post.is_liked && styles.likedText]}>
            {compactNumber(post.likes_count)} Thích
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Báo cáo bài viết"
          onPress={() => setReportOpen(true)}
          style={styles.action}
        >
          <Icon name="flag" size={18} color={colors.ink} />
          <Text style={type.label}>Báo cáo</Text>
        </Pressable>
      </View>

      <ReasonSheet
        visible={reportOpen}
        title="Báo cáo bài viết"
        description="Hãy cho chúng tôi biết bài viết này vi phạm điều gì."
        presets={REPORT_PRESETS}
        confirmLabel="Gửi báo cáo"
        onCancel={() => setReportOpen(false)}
        onSubmit={onReport}
      />
      <ActionSheet
        visible={menuOpen}
        title="Quản trị bài viết"
        actions={adminActions}
        onClose={() => setMenuOpen(false)}
      />
    </Screen>
  );
}

const htmlBase = { fontSize: 16, lineHeight: 26, color: colors.ink };

const tagsStyles: MixedStyleRecord = {
  p: { marginTop: 0, marginBottom: 12 },
  h1: { fontSize: 24, fontWeight: '800', color: colors.ink },
  h2: { fontSize: 20, fontWeight: '700', color: colors.ink },
  h3: { fontSize: 18, fontWeight: '700', color: colors.ink },
  a: { color: colors.accentDark, textDecorationLine: 'none' },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingLeft: 12,
    marginLeft: 0,
    color: colors.muted,
  },
  pre: {
    backgroundColor: colors.hero,
    color: colors.lilac,
    padding: 12,
    borderRadius: 10,
    fontSize: 13,
  },
  code: { backgroundColor: colors.lavender, fontSize: 13 },
  img: { borderRadius: 10 },
};

const styles = StyleSheet.create({
  topBar: {
    minHeight: 56,
    paddingHorizontal: spacing.gutter,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  scroll: { paddingHorizontal: spacing.gutter, paddingBottom: 28, gap: 16 },
  authorPressed: { opacity: 0.7 },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 20 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    overflow: 'hidden',
  },
  category: { color: colors.accentDark, backgroundColor: colors.lavender },
  pinned: { color: colors.amber, backgroundColor: colors.amberBg },
  locked: { color: colors.muted, backgroundColor: colors.line },
  status: { color: colors.danger, backgroundColor: colors.dangerBg },
  bio: { gap: 4 },
  comments: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
  },
  actionBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: spacing.gutter,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    backgroundColor: colors.surface,
  },
  action: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.violetWash,
  },
  liked: { backgroundColor: colors.dangerBg },
  likedText: { color: colors.danger },
});

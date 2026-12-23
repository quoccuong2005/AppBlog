// [TV2] Chi tiết bài viết: nội dung HTML, tác giả, lượt xem, Like (Optimistic UI),
// báo cáo bài viết, menu 3 chấm cho Admin (ghim / khoá bình luận / ẩn / xoá).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionSheetIOS,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { adminPostApi } from '../../api/adminPost.api';
import { errorMessage, statusOf } from '../../api/client';
import { feedApi } from '../../api/feed.api';
import type { FeedPost, PostStatus } from '../../api/feed.models';
import { useAuth } from '../../auth/AuthContext';
import { useRequireSignIn } from '../../auth/useRequireSignIn';
import {
  ActionSheet,
  type SheetAction,
} from '../../components/feed/ActionSheet';
import { isImageUrl, PostImage } from '../../components/feed/PostImage';
import { ReasonSheet } from '../../components/feed/ReasonSheet';
import {
  CommentDock,
  CommentThreadView,
  useCommentThread,
  type CommentThread,
} from '../../components/comments/CommentSection';
import { PostContent } from '../../components/PostContent';
import {
  Avatar,
  Button,
  EmptyState,
  Icon,
  IconButton,
  type IconName,
  Screen,
  shared,
} from '../../components/ui';
import { StatusBadge, type BadgeTone } from '../../design/Badge';
import { Burst, FadeIn, Pop } from '../../design/Motion';
import { ArticleSkeleton } from '../../design/Skeleton';
import { ev, HEADING_FONT_SCALE, space, text } from '../../design/tokens';
import { invalidateFeed } from '../../hooks/useFeedSync';
import type { FeedRootProps } from '../../navigation/feedTypes';
import { colors, spacing } from '../../theme';
import { compactNumber, STATUS_LABEL, timeAgo } from '../../utils/postFormat';

/**
 * Owns the comment thread so the list (inside the article scroll) and the
 * composer pinned under it share one draft; lifts the composer above the
 * keyboard.
 */
function PostThread({
  postId,
  commentLocked,
  refreshKey,
  onCountChange,
  onSignIn,
  children,
}: {
  postId: number;
  commentLocked: boolean;
  refreshKey: number;
  onCountChange: (count: number) => void;
  onSignIn: () => void;
  children: (thread: CommentThread) => React.ReactNode;
}) {
  const thread = useCommentThread({
    postId,
    commentLocked,
    refreshKey,
    onCountChange,
  });
  return (
    <KeyboardAvoidingView
      style={shared.grow}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {children(thread)}
      <CommentDock thread={thread} onSignIn={onSignIn} />
    </KeyboardAvoidingView>
  );
}

const REPORT_PRESETS = [
  'Spam / quảng cáo',
  'Nội dung phản cảm',
  'Thông tin sai lệch',
  'Vi phạm bản quyền',
  'Ngôn từ thù ghét',
];

const ADMIN_STATUS_META: Record<
  PostStatus,
  { tone: BadgeTone; icon: IconName }
> = {
  pending: { tone: 'warning', icon: 'clock' },
  approved: { tone: 'success', icon: 'check-circle' },
  rejected: { tone: 'danger', icon: 'x-circle' },
  hidden: { tone: 'neutral', icon: 'eye-off' },
};

type AdminToggle = (id: number) => Promise<Partial<FeedPost>>;

export function PostDetailScreen({
  route,
  navigation,
}: FeedRootProps<'PostDetail'>) {
  const { slug, postId, fallbackPost } = route.params;
  const { width } = useWindowDimensions();
  const { state } = useAuth();
  const requireSignIn = useRequireSignIn();
  const isAdmin = state.user?.role === 'admin';

  const [post, setPost] = useState<FeedPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const commentsY = useRef(0);
  const [commentsRefreshKey, setCommentsRefreshKey] = useState(0);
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
    if (
      !post ||
      likeBusy.current ||
      !requireSignIn('Đăng nhập để thích bài viết.')
    ) {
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
        {
          key: 'report',
          icon: 'flag',
          label: 'Báo cáo bài viết',
          // Opens after this sheet's fade-out: iOS cannot present a second
          // modal while the first one is still dismissing.
          onPress: () => setTimeout(() => setReportOpen(true), 350),
        },
      ]
    : [];

  // Readers report from the ⋯ menu (native sheet, so the report sheet opens
  // only after it is gone); admins get their moderation sheet there.
  const openMenu = () => {
    if (!post) {
      return;
    }
    if (isAdmin) {
      setMenuOpen(true);
      return;
    }
    const report = () => {
      if (requireSignIn('Đăng nhập để báo cáo bài viết.')) {
        setReportOpen(true);
      }
    };
    if (Platform.OS !== 'ios') {
      report();
      return;
    }
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ['Báo cáo bài viết', 'Hủy'],
        destructiveButtonIndex: 0,
        cancelButtonIndex: 1,
      },
      index => {
        if (index === 0) {
          report();
        }
      },
    );
  };

  const topBar = (
    <View style={[shared.contentWidth, styles.topBar]}>
      <IconButton
        label="Quay lại"
        name="chevron-left"
        onPress={navigation.goBack}
      />
      <View style={styles.barTitle} accessibilityRole="header">
        <Text style={styles.barTitleText} maxFontSizeMultiplier={1.4}>
          Bài viết
        </Text>
        {post && (
          <Text style={styles.barSubtitle} maxFontSizeMultiplier={1.4}>
            {`${compactNumber(post.view_count)} lượt xem`}
          </Text>
        )}
      </View>
      {post ? (
        <IconButton
          label={isAdmin ? 'Menu quản trị' : 'Tùy chọn bài viết'}
          name="more-horizontal"
          onPress={openMenu}
        />
      ) : (
        <View style={styles.barSpacer} />
      )}
    </View>
  );

  if (loading || error || !post) {
    return (
      <Screen bottom>
        {topBar}
        <View style={[shared.contentWidth, shared.horizontal]}>
          {loading ? (
            <ArticleSkeleton label="Đang tải bài viết" />
          ) : (
            <EmptyState
              icon="alert-circle"
              tone="error"
              title={error || 'Không tải được bài viết'}
              action={
                <Button
                  label="Thử lại"
                  icon="refresh-cw"
                  variant="secondary"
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
  const showStatus = isAdmin && post.status && post.status !== 'approved';

  return (
    <Screen>
      {topBar}
      <PostThread
        key={post.id}
        postId={post.id}
        commentLocked={post.comment_locked}
        refreshKey={commentsRefreshKey}
        onSignIn={() => requireSignIn('Đăng nhập để bình luận.')}
        onCountChange={count =>
          setPost(current =>
            current && current.comment_count !== count
              ? { ...current, comment_count: count }
              : current,
          )
        }
      >
        {thread => (
          <ScrollView
            keyboardShouldPersistTaps="handled"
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
            <FadeIn style={styles.head}>
              <View style={styles.byline}>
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
                  hitSlop={6}
                  style={({ pressed }) => pressed && styles.pressed}
                >
                  <Avatar name={author} uri={post.author_avatar} size={40} />
                </Pressable>
                <View style={shared.grow}>
                  <Pressable
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    disabled={authorId === null}
                    onPress={() => {
                      if (authorId !== null) {
                        navigation.push('AuthorProfile', { userId: authorId });
                      }
                    }}
                    style={({ pressed }) => pressed && styles.pressed}
                  >
                    <Text style={styles.author} numberOfLines={1}>
                      {author}
                    </Text>
                  </Pressable>
                  <View style={styles.meta}>
                    <Text style={text.caption}>{timeAgo(post.created_at)}</Text>
                    {post.category_name && (
                      <Pressable
                        accessibilityRole="link"
                        accessibilityLabel={`Chuyên mục ${post.category_name}`}
                        disabled={!post.category_slug}
                        hitSlop={10}
                        onPress={() =>
                          navigation.push('CategoryPosts', {
                            category: {
                              id: post.category_id,
                              name: post.category_name ?? '',
                              slug: post.category_slug,
                            },
                          })
                        }
                        style={({ pressed }) => pressed && styles.pressed}
                      >
                        <Text style={text.caption} numberOfLines={1}>
                          {`· ${post.category_name}`}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              </View>

              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={HEADING_FONT_SCALE}
                style={styles.title}
              >
                {post.title}
              </Text>

              {(post.is_pinned || post.comment_locked || showStatus) && (
                <View style={styles.badges}>
                  {post.is_pinned && (
                    <StatusBadge
                      label="Đã ghim"
                      tone="warning"
                      icon="bookmark"
                    />
                  )}
                  {post.comment_locked && (
                    <StatusBadge label="Khoá bình luận" icon="lock" />
                  )}
                  {showStatus && post.status && (
                    <StatusBadge
                      label={STATUS_LABEL[post.status]}
                      tone={ADMIN_STATUS_META[post.status].tone}
                      icon={ADMIN_STATUS_META[post.status].icon}
                    />
                  )}
                </View>
              )}
            </FadeIn>

            {isImageUrl(post.thumbnail) && (
              <PostImage uri={post.thumbnail} style={styles.cover} />
            )}

            <PostContent
              content={post.content ?? post.excerpt ?? ''}
              width={contentWidth}
              bleed={spacing.gutter}
            />

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={post.is_liked ? 'Bỏ thích' : 'Thích'}
                accessibilityHint={`${post.likes_count} lượt thích`}
                accessibilityState={{ selected: post.is_liked }}
                onPress={onLike}
                hitSlop={4}
                style={({ pressed }) => [
                  styles.tool,
                  pressed && styles.pressed,
                ]}
              >
                <Burst active={!!post.is_liked}>
                  <Pop active={!!post.is_liked}>
                    <Icon
                      name="heart"
                      size={22}
                      color={post.is_liked ? ev.danger : ev.ink}
                    />
                  </Pop>
                </Burst>
                <Text
                  maxFontSizeMultiplier={HEADING_FONT_SCALE}
                  style={[styles.toolText, post.is_liked && styles.likedText]}
                >
                  {compactNumber(post.likes_count)}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Xem bình luận"
                accessibilityHint={
                  post.comment_count === null
                    ? undefined
                    : `${post.comment_count} bình luận`
                }
                onPress={() =>
                  scrollRef.current?.scrollTo({
                    y: Math.max(0, commentsY.current - space.sm),
                    animated: true,
                  })
                }
                hitSlop={4}
                style={({ pressed }) => [
                  styles.tool,
                  pressed && styles.pressed,
                ]}
              >
                <Icon name="message-circle" size={22} color={ev.ink} />
                {post.comment_count !== null && (
                  <Text
                    maxFontSizeMultiplier={HEADING_FONT_SCALE}
                    style={styles.toolText}
                  >
                    {compactNumber(post.comment_count)}
                  </Text>
                )}
              </Pressable>
            </View>

            {post.author_bio && (
              <View style={styles.bio}>
                <Avatar name={author} uri={post.author_avatar} size={44} />
                <View style={[shared.grow, styles.bioText]}>
                  <Text style={text.caption}>Về tác giả</Text>
                  <Text style={text.title}>{author}</Text>
                  <Text style={styles.bioBody}>{post.author_bio}</Text>
                </View>
              </View>
            )}

            <View
              onLayout={event => {
                commentsY.current = event.nativeEvent.layout.y;
              }}
            >
              <CommentThreadView
                thread={thread}
                postAuthorId={post.author_id}
                onSignIn={() => requireSignIn('Đăng nhập để bình luận.')}
                docked
              />
            </View>
          </ScrollView>
        )}
      </PostThread>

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

const styles = StyleSheet.create({
  topBar: {
    minHeight: 44,
    paddingHorizontal: spacing.gutter - 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: ev.hairline,
  },
  scroll: {
    paddingHorizontal: spacing.gutter,
    paddingTop: space.lg,
    paddingBottom: space.xxl,
    gap: space.lg,
  },
  head: { gap: space.sm },
  author: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: ev.ink },
  pressed: { opacity: 0.55 },
  title: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.3,
    fontWeight: '800',
    color: ev.ink,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  byline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 4,
  },
  // Cover runs edge to edge, like a photo in a native article view.
  cover: {
    width: undefined,
    marginHorizontal: -spacing.gutter,
    aspectRatio: 16 / 9,
  },
  bio: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.md,
    borderRadius: 12,
    backgroundColor: ev.neutralBg,
  },
  bioText: { gap: 2 },
  bioBody: { ...StyleSheet.flatten(text.body), color: ev.muted, marginTop: 4 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: -8,
    marginTop: -space.xs,
  },
  barTitle: { flex: 1, alignItems: 'center' },
  barTitleText: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
    color: ev.ink,
  },
  barSubtitle: { fontSize: 12, lineHeight: 16, color: ev.muted },
  barSpacer: { width: 44 },
  tool: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  toolText: {
    fontSize: 15,
    fontWeight: '600',
    color: ev.ink,
    fontVariant: ['tabular-nums'],
  },
  likedText: { color: ev.danger },
});

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Comment } from '../../api/comment.models';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { useCommentSocket } from '../../hooks/useCommentSocket';
import { useComments } from '../../hooks/useComments';
import { ListSkeleton } from '../../design/Skeleton';
import {
  ev,
  HEADING_FONT_SCALE,
  radius,
  space,
  text,
} from '../../design/tokens';
import { spacing } from '../../theme';
import { Icon, Notice, TextButton } from '../ui';
import { ReasonSheet } from '../feed/ReasonSheet';
import {
  CommentComposer,
  COMMENT_MAX_LENGTH,
  type ComposerTarget,
} from './CommentComposer';
import { CommentItem } from './CommentItem';

export function CommentSection({
  postId,
  postAuthorId = null,
  commentLocked,
  refreshKey = 0,
  onCountChange,
  onSignIn,
}: {
  postId: number;
  postAuthorId?: number | null;
  commentLocked: boolean;
  refreshKey?: number;
  onCountChange?: (count: number) => void;
  /** Guests: open sign-in so they can comment. */
  onSignIn?: () => void;
}) {
  const { state } = useAuth();
  const viewer = state.status === 'signedIn' ? state.user : null;
  const viewerId = viewer ? viewer.id : null;
  const isAdmin = state.status === 'signedIn' && state.user.role === 'admin';
  const comments = useComments(postId);
  // Realtime updates keep working; the connection state is not shown to readers.
  useCommentSocket(postId, {
    onNewComment: comments.handleNewComment,
    onUpdateComment: comments.handleUpdateComment,
    onDeleteComment: comments.handleDeleteComment,
    onShowComment: comments.handleShowComment,
    onReconnectSync: comments.syncFromRealtime,
  });
  const [draft, setDraft] = useState('');
  const [target, setTarget] = useState<Comment | null>(null);
  const [editing, setEditing] = useState<Comment | null>(null);
  const [reporting, setReporting] = useState<Comment | null>(null);
  const [actionError, setActionError] = useState('');

  const refreshComments = comments.refresh;
  useEffect(() => {
    if (refreshKey > 0) refreshComments();
  }, [refreshKey, refreshComments]); // parent pull-to-refresh
  useEffect(() => {
    if (comments.count !== null && comments.mode === 'ready' && !comments.error)
      onCountChange?.(comments.count);
  }, [comments.count, comments.mode, comments.error, onCountChange]);
  useEffect(() => {
    setDraft('');
    setTarget(null);
    setEditing(null);
    setActionError('');
  }, [postId]);

  const clearMode = () => {
    setTarget(null);
    setEditing(null);
    setDraft('');
  };
  const submit = async () => {
    const content = draft.trim();
    if (
      !content ||
      content.length > COMMENT_MAX_LENGTH ||
      comments.busy ||
      (commentLocked && !editing)
    )
      return;
    setActionError('');
    try {
      const completed = editing
        ? await comments.edit(editing.id, content)
        : await comments.create(content, target?.id);
      if (completed) clearMode();
    } catch (failure) {
      setActionError(errorMessage(failure));
    }
  };
  const perform = async (action: () => Promise<boolean>, title: string) => {
    setActionError('');
    try {
      await action();
    } catch (failure) {
      setActionError(`${title}: ${errorMessage(failure)}`);
    }
  };
  // Each PATCH toggles is_hidden; it is never retried automatically (outcome may be unknown).
  const toggleHide = (comment: Comment) => {
    const run = () =>
      perform(
        () => comments.toggleHide(comment.id),
        'Không thể đổi trạng thái bình luận',
      );
    if (comment.hidden) {
      run();
      return;
    }
    Alert.alert(
      'Ẩn bình luận?',
      isAdmin
        ? 'Bình luận sẽ không còn hiển thị công khai.'
        : 'Bình luận sẽ không còn hiển thị công khai. Sau khi ẩn, chỉ Admin có thể hiện lại từ Quản lý bình luận.',
      [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Ẩn', style: 'destructive', onPress: run },
      ],
    );
  };
  const remove = (comment: Comment) =>
    Alert.alert('Xóa bình luận?', 'Thao tác này không thể hoàn tác.', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () =>
          perform(() => comments.remove(comment.id), 'Không thể xóa bình luận'),
      },
    ]);

  // Replies and edits open the composer right under the comment they act on.
  const inlineFor = editing ?? target;
  // If the target disappears (deleted elsewhere), fall back to the top composer.
  const inlineMode =
    viewer !== null &&
    inlineFor !== null &&
    containsComment(comments.items, inlineFor.id);
  const composer = (mode: ComposerTarget) =>
    viewer ? (
      <CommentComposer
        value={draft}
        onChange={setDraft}
        onSubmit={submit}
        onCancel={clearMode}
        target={mode}
        busy={comments.busy}
        disabled={commentLocked && !editing}
        viewerName={viewer.name}
        viewerAvatar={viewer.avatar}
      />
    ) : null;
  const renderInline = (comment: Comment) =>
    inlineMode && inlineFor && String(inlineFor.id) === String(comment.id)
      ? composer(
          editing
            ? { kind: 'edit' }
            : { kind: 'reply', name: comment.authorName },
        )
      : null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View
          style={styles.titleRow}
          accessible
          accessibilityRole="header"
          accessibilityLabel={
            comments.count !== null
              ? `Bình luận (${comments.count})`
              : 'Bình luận'
          }
        >
          <Text
            maxFontSizeMultiplier={HEADING_FONT_SCALE}
            style={styles.heading}
          >
            Bình luận
          </Text>
        </View>
        {comments.hasLoaded && comments.count === null && (
          <Text
            style={text.caption}
          >{`Đã tải ${comments.loadedRoots}/${comments.total} bình luận gốc`}</Text>
        )}
      </View>
      {viewerId === null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đăng nhập để bình luận"
          accessibilityHint="Bạn cần tài khoản để bình luận và trả lời."
          onPress={() => onSignIn?.()}
          style={({ pressed }) => [
            styles.guest,
            pressed && styles.guestPressed,
          ]}
        >
          <Icon name="message-circle" size={18} color={ev.muted} />
          <Text style={styles.guestText} numberOfLines={1}>
            Đăng nhập để bình luận
          </Text>
          <Icon name="chevron-right" size={18} color={ev.soft} />
        </Pressable>
      ) : !commentLocked && !inlineMode ? (
        composer(null)
      ) : null}
      {commentLocked && (
        <View style={styles.infoRow}>
          <Icon name="lock" size={16} color={ev.muted} />
          <Text style={styles.infoText}>
            Bình luận đã bị khóa cho bài viết này.
          </Text>
        </View>
      )}
      {comments.mode === 'initial' && (
        <ListSkeleton variant="comment" count={2} label="Đang tải bình luận" />
      )}
      {comments.error ? (
        <View style={styles.errorBox}>
          <Notice message={comments.error} />
          <TextButton
            label="Thử lại bình luận"
            icon="refresh-cw"
            onPress={comments.retry}
          />
        </View>
      ) : null}
      {comments.mode !== 'initial' &&
        comments.items.length === 0 &&
        !comments.error && (
          <Text style={styles.emptyText}>
            Chưa có bình luận. Hãy là người đầu tiên.
          </Text>
        )}
      {comments.items.map(comment => (
        <CommentItem
          key={String(comment.id)}
          comment={comment}
          viewerId={viewerId}
          isAdmin={isAdmin}
          postAuthorId={postAuthorId}
          locked={commentLocked}
          busy={comments.busy}
          onReply={item => {
            setEditing(null);
            setTarget(item);
            setDraft('');
          }}
          onEdit={item => {
            setTarget(null);
            setEditing(item);
            setDraft(item.content);
          }}
          onDelete={remove}
          onHide={toggleHide}
          onReport={setReporting}
          renderInline={renderInline}
        />
      ))}
      {comments.mode === 'more' && (
        <ActivityIndicator
          accessibilityLabel="Đang tải thêm bình luận"
          color={ev.accent}
          style={styles.more}
        />
      )}
      {comments.hasNext && comments.mode !== 'more' && !comments.error && (
        <View style={styles.loadMore}>
          <TextButton
            label="Tải thêm bình luận"
            icon="chevron-down"
            onPress={comments.loadMore}
          />
        </View>
      )}
      {comments.mode === 'refresh' && (
        <Text style={text.caption}>Đang cập nhật bình luận...</Text>
      )}
      {actionError ? <Notice message={actionError} /> : null}
      <ReasonSheet
        visible={reporting !== null}
        title="Báo cáo bình luận"
        description="Nêu lý do báo cáo bình luận này."
        presets={['Spam / quảng cáo', 'Nội dung phản cảm', 'Ngôn từ thù ghét']}
        onCancel={() => setReporting(null)}
        onSubmit={async reason => {
          if (!reporting || !reason.trim())
            throw new Error('Vui lòng nhập lý do.');
          const completed = await comments.report(reporting.id, reason.trim());
          if (!completed)
            throw new Error('Đang xử lý thao tác khác. Vui lòng thử lại.');
          setReporting(null);
          Alert.alert('Đã gửi báo cáo', 'Cảm ơn bạn đã báo cáo bình luận.');
        }}
      />
    </View>
  );
}
function containsComment(items: Comment[], id: Comment['id']): boolean {
  return items.some(
    item => String(item.id) === String(id) || containsComment(item.replies, id),
  );
}

const styles = StyleSheet.create({
  // An 8-pt grey band sets the comments apart from the article, edge to edge.
  section: {
    gap: space.sm,
    marginTop: space.xs,
    marginHorizontal: -spacing.gutter,
    paddingHorizontal: spacing.gutter,
    paddingTop: 14,
    paddingBottom: space.lg,
    borderTopWidth: 8,
    borderTopColor: ev.highlight,
  },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: '700', color: ev.ink },
  headerRow: { gap: space.xxs },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  guest: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    backgroundColor: ev.neutralBg,
  },
  guestPressed: { backgroundColor: ev.hairline },
  guestText: { flex: 1, fontSize: 16, lineHeight: 22, color: ev.muted },
  errorBox: { gap: space.xxs },
  emptyText: {
    fontSize: 15,
    lineHeight: 20,
    color: ev.muted,
    paddingVertical: space.sm,
  },
  more: { paddingVertical: space.sm },
  loadMore: { alignItems: 'center' },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: ev.neutralBg,
  },
  infoText: { ...StyleSheet.flatten(text.body), flex: 1, color: ev.muted },
});

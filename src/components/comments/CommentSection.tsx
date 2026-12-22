import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import type { Comment } from '../../api/comment.models';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { useCommentSocket } from '../../hooks/useCommentSocket';
import { useComments } from '../../hooks/useComments';
import type { SocketStatus } from '../../socket/socket.models';
import { ListSkeleton } from '../../design/Skeleton';
import {
  ev,
  HEADING_FONT_SCALE,
  radius,
  space,
  text,
} from '../../design/tokens';
import { Icon, Notice, TextButton } from '../ui';
import { ReasonSheet } from '../feed/ReasonSheet';
import { CommentComposer, COMMENT_MAX_LENGTH } from './CommentComposer';
import { CommentItem } from './CommentItem';

const SOCKET_STATUS_META: Partial<
  Record<SocketStatus, { label: string; tone: 'muted' | 'ok' | 'warn' }>
> = {
  connecting: { label: 'Đang kết nối realtime...', tone: 'muted' },
  connected: { label: 'Đã kết nối realtime', tone: 'ok' },
  reconnecting: { label: 'Đang kết nối lại...', tone: 'warn' },
  unavailable: {
    label: 'Realtime tạm thời không khả dụng — vẫn có thể sử dụng bình luận.',
    tone: 'warn',
  },
};

export function CommentSection({
  postId,
  postAuthorId = null,
  commentLocked,
  refreshKey = 0,
  onCountChange,
}: {
  postId: number;
  postAuthorId?: number | null;
  commentLocked: boolean;
  refreshKey?: number;
  onCountChange?: (count: number) => void;
}) {
  const { state } = useAuth();
  const viewerId = state.status === 'signedIn' ? state.user.id : null;
  const isAdmin = state.status === 'signedIn' && state.user.role === 'admin';
  const comments = useComments(postId);
  const socketStatus = useCommentSocket(postId, {
    onNewComment: comments.handleNewComment,
    onUpdateComment: comments.handleUpdateComment,
    onDeleteComment: comments.handleDeleteComment,
    onShowComment: comments.handleShowComment,
    onReconnectSync: comments.syncFromRealtime,
  });
  const statusMeta = SOCKET_STATUS_META[socketStatus];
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

  const toneColor =
    statusMeta?.tone === 'ok'
      ? ev.success
      : statusMeta?.tone === 'warn'
      ? ev.amber
      : ev.soft;
  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
          style={text.headline}
        >
          {comments.count !== null
            ? `Bình luận (${comments.count})`
            : 'Bình luận'}
        </Text>
        {comments.hasLoaded && comments.count === null && (
          <Text
            style={text.caption}
          >{`Đã tải ${comments.loadedRoots}/${comments.total} bình luận gốc`}</Text>
        )}
        {statusMeta && (
          <View
            style={styles.status}
            accessible
            accessibilityLabel={`Trạng thái kết nối: ${statusMeta.label}`}
          >
            <View style={[styles.dot, { backgroundColor: toneColor }]} />
            <Text
              style={[
                styles.statusText,
                { color: statusMeta.tone === 'muted' ? ev.muted : toneColor },
              ]}
            >
              {statusMeta.label}
            </Text>
          </View>
        )}
      </View>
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
          <View style={styles.empty}>
            <Icon name="message-circle" size={20} color={ev.accent} />
            <Text style={styles.emptyText}>Chưa có bình luận.</Text>
          </View>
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
      {commentLocked && (
        <View style={styles.infoRow}>
          <Icon name="lock" size={16} color={ev.muted} />
          <Text style={styles.infoText}>
            Bình luận đã bị khóa cho bài viết này.
          </Text>
        </View>
      )}
      {viewerId === null ? (
        <View style={styles.infoRow}>
          <Icon name="log-in" size={16} color={ev.muted} />
          <Text style={styles.infoText}>Đăng nhập để bình luận.</Text>
        </View>
      ) : !commentLocked || editing ? (
        <CommentComposer
          value={draft}
          onChange={setDraft}
          onSubmit={submit}
          onCancel={clearMode}
          target={
            editing
              ? 'Đang sửa bình luận'
              : target
              ? `Đang trả lời ${target.authorName}`
              : null
          }
          busy={comments.busy}
          disabled={commentLocked && !editing}
        />
      ) : null}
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
const styles = StyleSheet.create({
  section: { gap: space.sm, marginTop: space.md, paddingBottom: space.lg },
  headerRow: { gap: space.xxs, marginBottom: space.xxs },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  statusText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    flexShrink: 1,
  },
  errorBox: { gap: space.xxs },
  empty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: ev.violetWash,
  },
  emptyText: { ...StyleSheet.flatten(text.body), color: ev.muted },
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

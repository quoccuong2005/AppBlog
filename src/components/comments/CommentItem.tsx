import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Comment } from '../../api/comment.models';
import type { EntityId } from '../../api/models';
import { FadeIn } from '../../design/Motion';
import { ev, space, text } from '../../design/tokens';
import { timeAgo } from '../../utils/postFormat';
import { Avatar, Icon, TextButton } from '../ui';

/**
 * Backend d20f099 allows replies at any depth. Indentation stops after this many
 * levels so deep threads keep a readable width on iPhone; deeper replies stay
 * in the thread and name the replied-to author.
 */
export const MAX_INDENT_DEPTH = 3;

export function CommentItem({
  comment,
  viewerId,
  isAdmin,
  postAuthorId = null,
  locked,
  busy = false,
  depth = 0,
  replyToName,
  onReply,
  onEdit,
  onDelete,
  onHide,
  onReport,
}: {
  comment: Comment;
  viewerId: EntityId | null;
  isAdmin: boolean;
  postAuthorId?: EntityId | null;
  locked: boolean;
  busy?: boolean;
  depth?: number;
  replyToName?: string;
  onReply: (comment: Comment) => void;
  onEdit: (comment: Comment) => void;
  onDelete: (comment: Comment) => void;
  onHide: (comment: Comment) => void;
  onReport: (comment: Comment) => void;
}) {
  const own =
    viewerId !== null &&
    comment.authorId !== null &&
    String(viewerId) === String(comment.authorId);
  const postOwner =
    viewerId !== null &&
    postAuthorId !== null &&
    String(viewerId) === String(postAuthorId);
  // PATCH /comments/:id/hide: comment author, post author or admin (contract d20f099).
  const canHide = viewerId !== null && (own || postOwner || isAdmin);
  const indentStyle =
    depth === 0
      ? null
      : depth <= MAX_INDENT_DEPTH
      ? styles.reply
      : styles.replyFlat;
  const isPostAuthor =
    postAuthorId !== null &&
    comment.authorId !== null &&
    String(postAuthorId) === String(comment.authorId);

  return (
    // New comments (including realtime ones) fade in once when they mount.
    <FadeIn offset={6}>
      <View style={[depth === 0 ? styles.card : styles.nested, indentStyle]}>
        <View style={styles.header}>
          <Avatar
            name={comment.authorName}
            uri={comment.authorAvatar}
            size={depth === 0 ? 36 : 30}
          />
          <View style={styles.grow}>
            <View style={styles.nameRow}>
              <Text style={text.label} numberOfLines={1}>
                {comment.authorName}
              </Text>
              {isPostAuthor && <Text style={styles.authorTag}>Tác giả</Text>}
            </View>
            <Text style={styles.time}>{timeAgo(comment.createdAt)}</Text>
          </View>
        </View>
        {depth > 0 && replyToName && (
          <View style={styles.replyTo}>
            <Icon name="corner-down-right" size={13} color={ev.soft} />
            <Text style={styles.replyToText}>{`Trả lời ${replyToName}`}</Text>
          </View>
        )}
        {comment.hidden ? (
          <View style={styles.hiddenRow}>
            <Icon name="eye-off" size={14} color={ev.soft} />
            <Text style={styles.hidden}>Bình luận đã bị ẩn.</Text>
          </View>
        ) : (
          <Text style={styles.body}>{comment.content}</Text>
        )}
        <View style={styles.actions}>
          {!locked && viewerId !== null && !comment.hidden && (
            <TextButton
              label="Trả lời"
              icon="corner-up-left"
              disabled={busy}
              onPress={() => onReply(comment)}
            />
          )}
          {own && !comment.hidden && (
            <TextButton
              label="Sửa"
              icon="edit-2"
              tone="muted"
              disabled={busy}
              onPress={() => onEdit(comment)}
            />
          )}
          {own && (
            <TextButton
              label="Xóa"
              icon="trash-2"
              tone="danger"
              disabled={busy}
              onPress={() => onDelete(comment)}
            />
          )}
          {canHide && (
            <TextButton
              label={comment.hidden ? 'Hiện' : 'Ẩn'}
              icon={comment.hidden ? 'eye' : 'eye-off'}
              tone="muted"
              disabled={busy}
              onPress={() => onHide(comment)}
            />
          )}
          {viewerId !== null && !own && !comment.hidden && (
            <TextButton
              label="Báo cáo"
              icon="flag"
              tone="muted"
              disabled={busy}
              onPress={() => onReport(comment)}
            />
          )}
        </View>
        {comment.replies.map(reply => (
          <CommentItem
            key={String(reply.id)}
            comment={reply}
            viewerId={viewerId}
            isAdmin={isAdmin}
            postAuthorId={postAuthorId}
            locked={locked}
            busy={busy}
            depth={depth + 1}
            replyToName={comment.authorName}
            onReply={onReply}
            onEdit={onEdit}
            onDelete={onDelete}
            onHide={onHide}
            onReport={onReport}
          />
        ))}
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.xs,
    paddingTop: space.md,
    paddingBottom: space.xxs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ev.line,
  },
  nested: { gap: space.xs, paddingTop: space.sm },
  reply: {
    marginLeft: space.md,
    paddingLeft: space.sm,
    borderLeftWidth: 2,
    borderLeftColor: ev.lavender,
  },
  replyFlat: { marginLeft: 0, paddingLeft: 0 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  grow: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  authorTag: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
    color: ev.accentDark,
    backgroundColor: ev.lavender,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    overflow: 'hidden',
  },
  time: { ...StyleSheet.flatten(text.caption), color: ev.soft },
  replyTo: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  replyToText: { fontSize: 13, lineHeight: 18, color: ev.soft },
  body: { ...StyleSheet.flatten(text.body) },
  hiddenRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  hidden: { fontSize: 15, lineHeight: 22, fontStyle: 'italic', color: ev.soft },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.md,
    marginLeft: -2,
  },
});

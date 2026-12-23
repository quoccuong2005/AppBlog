import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Comment } from '../../api/comment.models';
import type { EntityId } from '../../api/models';
import { FadeIn } from '../../design/Motion';
import { ev, space } from '../../design/tokens';
import { timeAgo } from '../../utils/postFormat';
import { ActionSheet, type SheetAction } from '../feed/ActionSheet';
import { Avatar, Icon, TextButton } from '../ui';

/**
 * Backend d20f099 allows replies at any depth. Indentation stops after this many
 * levels so deep threads keep a readable width on iPhone; deeper replies stay
 * in the thread and start with an @mention of the replied-to author.
 */
export const MAX_INDENT_DEPTH = 2;

const ROOT_AVATAR = 34;
const REPLY_AVATAR = 26;
const AVATAR_GAP = 10;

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
  renderInline,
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
  /** Content shown right under this comment (the reply / edit composer). */
  renderInline?: (comment: Comment) => React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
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
  const isPostAuthor =
    postAuthorId !== null &&
    comment.authorId !== null &&
    String(postAuthorId) === String(comment.authorId);
  const canReply = !locked && viewerId !== null && !comment.hidden;

  // Secondary actions live in the "…" menu; the rules match the old action row.
  const actions: SheetAction[] = [];
  if (own && !comment.hidden)
    actions.push({
      key: 'edit',
      label: 'Sửa',
      icon: 'edit-2',
      onPress: () => onEdit(comment),
    });
  if (canHide)
    actions.push({
      key: 'hide',
      label: comment.hidden ? 'Hiện' : 'Ẩn',
      icon: comment.hidden ? 'eye' : 'eye-off',
      onPress: () => onHide(comment),
    });
  if (viewerId !== null && !own && !comment.hidden)
    actions.push({
      key: 'report',
      label: 'Báo cáo',
      icon: 'flag',
      onPress: () => onReport(comment),
    });
  if (own)
    actions.push({
      key: 'delete',
      label: 'Xóa',
      icon: 'trash-2',
      destructive: true,
      onPress: () => onDelete(comment),
    });

  const avatarSize = depth === 0 ? ROOT_AVATAR : REPLY_AVATAR;
  const indentStyle =
    depth === 0
      ? null
      : depth <= MAX_INDENT_DEPTH
      ? depth === 1
        ? styles.replyFirst
        : styles.replyDeep
      : styles.replyFlat;
  const mention = depth >= 2 && replyToName ? `@${replyToName} ` : null;
  const time = timeAgo(comment.createdAt);

  return (
    // New comments (including realtime ones) fade in once when they mount.
    <FadeIn offset={6}>
      {actions.length > 0 && (
        <ActionSheet
          visible={menuOpen}
          title={`Bình luận của ${comment.authorName}`}
          actions={actions}
          onClose={() => setMenuOpen(false)}
        />
      )}
      <View style={[depth === 0 ? styles.root : styles.nested, indentStyle]}>
        <View style={styles.row}>
          <Avatar
            name={comment.authorName}
            uri={comment.authorAvatar}
            size={avatarSize}
          />
          <View style={styles.main}>
            <View style={styles.headRow}>
              <Text style={styles.name} numberOfLines={1}>
                {comment.authorName}
              </Text>
              {isPostAuthor && <Text style={styles.authorTag}>· Tác giả</Text>}
              {time ? (
                <Text style={styles.meta} numberOfLines={1}>
                  {`· ${time}`}
                </Text>
              ) : null}
              <View style={styles.headSpacer} />
              {actions.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Tùy chọn bình luận của ${comment.authorName}`}
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 8 }}
                  onPress={() => setMenuOpen(true)}
                  style={({ pressed }) => [
                    styles.more,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name="more-horizontal" size={18} color={ev.soft} />
                </Pressable>
              )}
            </View>
            {comment.hidden ? (
              <View style={styles.hiddenRow}>
                <Icon name="eye-off" size={14} color={ev.soft} />
                <Text style={styles.hidden}>Bình luận đã bị ẩn.</Text>
              </View>
            ) : (
              <Text style={styles.body}>
                {mention ? <Text style={styles.mention}>{mention}</Text> : null}
                <Text>{comment.content}</Text>
              </Text>
            )}
            {canReply && (
              <View style={styles.replyAction}>
                <TextButton
                  label="Trả lời"
                  tone="muted"
                  accessibilityLabel={`Trả lời ${comment.authorName}`}
                  disabled={busy}
                  onPress={() => onReply(comment)}
                />
              </View>
            )}
          </View>
        </View>
        {renderInline?.(comment)}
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
            renderInline={renderInline}
          />
        ))}
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  root: { paddingTop: space.md },
  nested: { paddingTop: space.sm },
  // Replies start under the parent's text column (avatar + gap), no rail.
  replyFirst: { marginLeft: ROOT_AVATAR + AVATAR_GAP },
  replyDeep: { marginLeft: REPLY_AVATAR + AVATAR_GAP },
  replyFlat: { marginLeft: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: AVATAR_GAP },
  main: { flex: 1, minWidth: 0 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  // The name gives way first so the role and time always stay visible.
  name: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: ev.ink,
  },
  authorTag: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: ev.accentDark,
  },
  meta: { flexShrink: 0, fontSize: 15, lineHeight: 20, color: ev.muted },
  headSpacer: { flex: 1 },
  more: {
    width: 28,
    height: 24,
    marginRight: -4,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: ev.pressedOverlay },
  body: {
    marginTop: 2,
    fontSize: 16,
    lineHeight: 22,
    color: ev.ink,
  },
  mention: { fontWeight: '600', color: ev.accentDark },
  hiddenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    marginTop: 2,
  },
  hidden: { fontSize: 15, lineHeight: 22, fontStyle: 'italic', color: ev.soft },
  replyAction: {
    alignSelf: 'flex-start',
    marginTop: space.xxs,
    marginLeft: -2,
  },
});

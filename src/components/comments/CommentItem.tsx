import React, {useRef} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {Comment} from '../../api/comment.models';
import type {EntityId} from '../../api/models';
import {timeAgo} from '../../utils/postFormat';
import {colors, type} from '../../theme';
import {Avatar, TextButton} from '../ui';

/**
 * Backend d20f099 allows replies at any depth. Indentation stops after this many
 * levels so deep threads keep a readable width on iPhone; deeper replies stay
 * in the thread and name the replied-to author.
 */
export const MAX_INDENT_DEPTH = 3;

export function CommentItem({comment, viewerId, isAdmin, postAuthorId = null, locked, busy = false, depth = 0, replyToName, focusCommentId, onFocusedLayout, onReply, onEdit, onDelete, onHide, onReport}: {
  comment: Comment; viewerId: EntityId | null; isAdmin: boolean; postAuthorId?: EntityId | null; locked: boolean; busy?: boolean;
  depth?: number; replyToName?: string;
  focusCommentId?: number; onFocusedLayout?: (view: React.ComponentRef<typeof View>) => void;
  onReply: (comment: Comment) => void; onEdit: (comment: Comment) => void; onDelete: (comment: Comment) => void;
  onHide: (comment: Comment) => void; onReport: (comment: Comment) => void;
}) {
  const own = viewerId !== null && comment.authorId !== null && String(viewerId) === String(comment.authorId);
  const postOwner = viewerId !== null && postAuthorId !== null && String(viewerId) === String(postAuthorId);
  // PATCH /comments/:id/hide: comment author, post author or admin (contract d20f099).
  const canHide = viewerId !== null && (own || postOwner || isAdmin);
  const indentStyle = depth === 0 ? null : depth <= MAX_INDENT_DEPTH ? styles.reply : styles.replyFlat;
  const highlighted = focusCommentId !== undefined && String(comment.id) === String(focusCommentId);
  const viewRef = useRef<React.ComponentRef<typeof View>>(null);
  return <View
    ref={highlighted ? viewRef : undefined}
    collapsable={!highlighted}
    onLayout={highlighted ? () => {
      if (viewRef.current) onFocusedLayout?.(viewRef.current);
    } : undefined}
    style={[styles.card, indentStyle, highlighted && styles.highlighted]}>
    {highlighted && <Text style={type.label}>Bình luận từ thông báo</Text>}
    <View style={styles.header}><Avatar name={comment.authorName} uri={comment.authorAvatar} size={32} /><View style={styles.grow}><Text style={type.label}>{comment.authorName}</Text><Text style={type.small}>{timeAgo(comment.createdAt)}</Text></View></View>
    {depth > 0 && replyToName && <Text style={type.small}>{`Trả lời ${replyToName}`}</Text>}
    <Text style={type.body}>{comment.hidden ? 'Bình luận đã bị ẩn.' : comment.content}</Text>
    <View style={styles.actions}>
      {!locked && viewerId !== null && !comment.hidden && <TextButton label="Trả lời" disabled={busy} onPress={() => onReply(comment)} />}
      {own && !comment.hidden && <TextButton label="Sửa" disabled={busy} onPress={() => onEdit(comment)} />}
      {own && <TextButton label="Xóa" disabled={busy} onPress={() => onDelete(comment)} />}
      {canHide && <TextButton label={comment.hidden ? 'Hiện' : 'Ẩn'} disabled={busy} onPress={() => onHide(comment)} />}
      {viewerId !== null && !own && !comment.hidden && <TextButton label="Báo cáo" disabled={busy} onPress={() => onReport(comment)} />}
    </View>
    {comment.replies.map(reply => <CommentItem key={String(reply.id)} comment={reply} viewerId={viewerId} isAdmin={isAdmin} postAuthorId={postAuthorId} locked={locked} busy={busy} depth={depth + 1} replyToName={comment.authorName} focusCommentId={focusCommentId} onFocusedLayout={onFocusedLayout} onReply={onReply} onEdit={onEdit} onDelete={onDelete} onHide={onHide} onReport={onReport} />)}
  </View>;
}
const styles = StyleSheet.create({card:{gap:8,paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.line},reply:{marginLeft:14,paddingLeft:10,borderLeftWidth:2,borderLeftColor:colors.line},replyFlat:{marginLeft:0,paddingLeft:0},highlighted:{backgroundColor:colors.lavender},header:{flexDirection:'row',alignItems:'center',gap:8},grow:{flex:1},actions:{flexDirection:'row',flexWrap:'wrap',gap:4}});

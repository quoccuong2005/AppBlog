import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import type {Comment} from '../../api/comment.models';
import type {EntityId} from '../../api/models';
import {timeAgo} from '../../utils/postFormat';
import {colors, type} from '../../theme';
import {Avatar, TextButton} from '../ui';

export function CommentItem({comment, viewerId, isAdmin, locked, depth = 0, onReply, onEdit, onDelete, onHide, onReport}: {
  comment: Comment; viewerId: EntityId | null; isAdmin: boolean; locked: boolean; depth?: number;
  onReply: (comment: Comment) => void; onEdit: (comment: Comment) => void; onDelete: (comment: Comment) => void;
  onHide: (comment: Comment) => void; onReport: (comment: Comment) => void;
}) {
  const own = viewerId !== null && comment.authorId !== null && String(viewerId) === String(comment.authorId);
  return <View style={[styles.card, depth > 0 && styles.reply]}>
    <View style={styles.header}><Avatar name={comment.authorName} uri={comment.authorAvatar} size={32} /><View><Text style={type.label}>{comment.authorName}</Text><Text style={type.small}>{timeAgo(comment.createdAt)}</Text></View></View>
    <Text style={type.body}>{comment.hidden ? 'Bình luận đã bị ẩn.' : comment.content}</Text>
    <View style={styles.actions}>
      {!locked && viewerId !== null && depth === 0 && !comment.hidden && <TextButton label="Trả lời" onPress={() => onReply(comment)} />}
      {own && !comment.hidden && <TextButton label="Sửa" onPress={() => onEdit(comment)} />}
      {own && <TextButton label="Xóa" onPress={() => onDelete(comment)} />}
      {isAdmin && <TextButton label={comment.hidden ? 'Hiện' : 'Ẩn'} onPress={() => onHide(comment)} />}
      {viewerId !== null && !own && !comment.hidden && <TextButton label="Báo cáo" onPress={() => onReport(comment)} />}
    </View>
    {comment.replies.map(reply => <CommentItem key={String(reply.id)} comment={reply} viewerId={viewerId} isAdmin={isAdmin} locked={locked} depth={depth + 1} onReply={onReply} onEdit={onEdit} onDelete={onDelete} onHide={onHide} onReport={onReport} />)}
  </View>;
}
const styles = StyleSheet.create({card:{gap:8,paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.line},reply:{marginLeft:18,paddingLeft:12,borderLeftWidth:2,borderLeftColor:colors.line},header:{flexDirection:'row',alignItems:'center',gap:8},actions:{flexDirection:'row',flexWrap:'wrap',gap:4}});

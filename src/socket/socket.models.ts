import { record, type EntityId } from '../api/models';

export type SocketStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'unavailable';

export interface NewCommentEvent {
  id: EntityId;
  content: string;
  parent_id: EntityId | null;
  created_at: string;
  user_name: string;
  user_avatar: string | null;
}

export interface UpdateCommentEvent {
  id: EntityId;
  content: string;
}

export interface CommentIdEvent {
  id: EntityId;
}

export interface ClientToServerEvents {
  join_post: (postId: number) => void;
  leave_post: (postId: number) => void;
}

export interface ServerToClientEvents {
  new_comment: (payload: unknown) => void;
  update_comment: (payload: unknown) => void;
  delete_comment: (payload: unknown) => void;
  show_comment: (payload: unknown) => void;
}

export function normalizeEntityId(value: unknown): EntityId | null {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }
    if (/^\d+$/.test(trimmed)) {
      const numeric = Number(trimmed);
      return Number.isSafeInteger(numeric) && numeric > 0 ? numeric : null;
    }
    return trimmed;
  }
  return null;
}

export function parseNewCommentEvent(value: unknown): NewCommentEvent | null {
  const payload = record(value);
  const id = normalizeEntityId(payload.id);
  const content =
    typeof payload.content === 'string' ? payload.content.trim() : '';
  const createdAt =
    typeof payload.created_at === 'string' ? payload.created_at : '';
  if (!id || !content || !createdAt) {
    return null;
  }
  const parentId =
    payload.parent_id === null || payload.parent_id === undefined
      ? null
      : normalizeEntityId(payload.parent_id);
  if (
    payload.parent_id !== null &&
    payload.parent_id !== undefined &&
    parentId === null
  ) {
    return null;
  }
  const userName =
    typeof payload.user_name === 'string' && payload.user_name.trim()
      ? payload.user_name.trim()
      : 'Ẩn danh';
  const userAvatar =
    typeof payload.user_avatar === 'string' && payload.user_avatar.trim()
      ? payload.user_avatar
      : null;

  return {
    id,
    content,
    parent_id: parentId,
    created_at: createdAt,
    user_name: userName,
    user_avatar: userAvatar,
  };
}

export function parseUpdateCommentEvent(
  value: unknown,
): UpdateCommentEvent | null {
  const payload = record(value);
  const id = normalizeEntityId(payload.id);
  const content =
    typeof payload.content === 'string' ? payload.content.trim() : '';
  if (!id || !content) {
    return null;
  }
  return { id, content };
}

export function parseCommentIdEvent(value: unknown): CommentIdEvent | null {
  const payload = record(value);
  const id = normalizeEntityId(payload.id);
  if (!id) {
    return null;
  }
  return { id };
}

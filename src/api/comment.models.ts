import { record, responseData, type EntityId } from './models';

export interface Comment {
  id: EntityId;
  postId: EntityId | null;
  parentId: EntityId | null;
  authorId: EntityId | null;
  authorName: string;
  authorAvatar: string | null;
  content: string;
  createdAt: string | null;
  updatedAt: string | null;
  hidden: boolean;
  replies: Comment[];
}
export interface CommentPage {
  items: Comment[];
  focusedThread?: Comment;
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
}
export type CreateCommentRequest = {content: string; parent_id?: EntityId};
export type EditCommentRequest = {content: string};
export type ReportCommentRequest = {reason: string};
/** Backend d20f099 sets no depth limit; this only guards against malformed/cyclic data. */
const MAX_COMMENT_DEPTH = 100;
export const commentKey = (id: EntityId) => String(id);

function entityId(value: unknown): EntityId | null {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim()) && Number(value) > 0) return value.trim();
  return null;
}
function nullableText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export function parseComment(value: unknown, seen = new Set<string>(), depth = 0): Comment | null {
  const raw = record(value);
  const id = entityId(raw.id);
  const hidden = raw.is_hidden === true || raw.is_hidden === 1 || raw.status === 'hidden';
  if (id === null || (typeof raw.content !== 'string' && !hidden) || depth > MAX_COMMENT_DEPTH) {
    throw new Error('Máy chủ trả về bình luận không hợp lệ.');
  }
  if (seen.has(commentKey(id))) return null;
  seen.add(commentKey(id));
  const user = record(raw.user ?? raw.author);
  const replies = Array.isArray(raw.replies) ? raw.replies : [];
  return {
    id,
    postId: entityId(raw.post_id),
    parentId: entityId(raw.parent_id),
    authorId: entityId(raw.user_id ?? raw.author_id ?? user.id),
    authorName: nullableText(raw.user_name ?? raw.author_name ?? user.name) ?? 'Ẩn danh',
    authorAvatar: nullableText(raw.user_avatar ?? raw.author_avatar ?? user.avatar),
    content: typeof raw.content === 'string' ? raw.content : '',
    createdAt: nullableText(raw.created_at),
    updatedAt: nullableText(raw.updated_at),
    hidden,
    replies: replies.map(item => parseComment(item, seen, depth + 1)).filter((item): item is Comment => item !== null),
  };
}

export function parseCommentPage(value: unknown, requestedPage: number, requestedLimit: number): CommentPage {
  const payload = record(responseData(value));
  if (!Array.isArray(payload.comments)) throw new Error('Máy chủ trả về danh sách bình luận không hợp lệ.');
  const seen = new Set<string>();
  const items = payload.comments.map(item => parseComment(item, seen)).filter((item): item is Comment => item !== null);
  const total = Number(payload.total);
  const page = Number(payload.page);
  const limit = Number(payload.limit);
  const resolvedPage = Number.isSafeInteger(page) && page > 0 ? page : requestedPage;
  const resolvedLimit = Number.isSafeInteger(limit) && limit > 0 ? limit : requestedLimit;
  const resolvedTotal = Number.isSafeInteger(total) && total >= 0 ? total : items.length;
  const focusedThread = payload.focused_thread ? parseComment(payload.focused_thread, seen) : null;
  return { items, ...(focusedThread ? {focusedThread} : {}), total: resolvedTotal, page: resolvedPage, limit: resolvedLimit, // An empty page always ends paging, so a stale total can never cause a GET loop.
    hasNext: items.length > 0 && resolvedPage * resolvedLimit < resolvedTotal };
}

export function dedupeComments(items: Comment[]): Comment[] {
  const seen = new Set<string>();
  const visit = (nodes: Comment[]): Comment[] => nodes.filter(item => {
    const key = commentKey(item.id);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).map(item => ({...item, replies: visit(item.replies)}));
  return visit(items);
}

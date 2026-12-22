import {parsePage, record, type EntityId, type Page} from './models';
import {adminEntityId, optionalText} from './adminReport.models';
export interface AdminComment {
  id: EntityId;
  postId: EntityId | null;
  postTitle: string | null;
  parentId: EntityId | null;
  authorId: EntityId | null;
  authorName: string | null;
  content: string;
  hidden: boolean | null;
  createdAt: string | null;
}
export function parseAdminComment(value: unknown): AdminComment {
  const raw = record(value);
  const post = record(raw.post);
  const user = record(raw.user ?? raw.author);
  const id = adminEntityId(raw.id);
  if (id === null || typeof raw.content !== 'string') throw new Error('Máy chủ trả về bình luận quản trị không hợp lệ.');
  return {
    id,
    postId: adminEntityId(raw.post_id ?? post.id),
    postTitle: optionalText(raw.post_title ?? post.title),
    parentId: adminEntityId(raw.parent_id),
    authorId: adminEntityId(raw.user_id ?? raw.author_id ?? user.id),
    authorName: optionalText(raw.user_name ?? raw.author_name ?? user.name),
    content: raw.content,
    hidden: raw.is_hidden === undefined && raw.status === undefined ? null :
      raw.is_hidden === true || raw.is_hidden === 1 || raw.status === 'hidden',
    createdAt: optionalText(raw.created_at),
  };
}
export function parseAdminCommentsPage(value: unknown, page: number, limit: number): Page<AdminComment> {
  const result = parsePage<unknown>(value, 'comments', page, limit, {stopOnShortPage: true});
  return {items: result.items.map(parseAdminComment), hasNext: result.hasNext};
}

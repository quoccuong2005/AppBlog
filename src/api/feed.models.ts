// [TV2] Kiểu dữ liệu và chuẩn hoá cho feed bài viết công khai + kiểm duyệt.
import { isTrue, record, responseData } from './models';

export type PostStatus = 'pending' | 'approved' | 'rejected' | 'hidden';
export type FeedSort = 'newest' | 'oldest' | 'popular';

export interface FeedPost {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  thumbnail: string | null;
  status: PostStatus | null;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  author_id: number | null;
  author_name: string | null;
  author_avatar: string | null;
  author_bio: string | null;
  view_count: number;
  /** null: server không trả số bình luận (VD: GET /posts/:slug không có trường này). */
  comment_count: number | null;
  likes_count: number;
  is_liked: boolean;
  /**
   * A feed toggle needs both the total and the current viewer's like state.
   */
  like_known: boolean;
  is_pinned: boolean;
  comment_locked: boolean;
  reject_reason: string | null;
  created_at: string | null;
}

export interface FeedCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  post_count: number;
}

/** Danh mục đang chọn trên trang chủ; id = null là "Tất cả bài viết". */
export interface CategoryRef {
  id: number | null;
  name: string;
  slug: string | null;
}

export interface FeedPage {
  items: FeedPost[];
  total: number;
  limit: number;
}

const statuses = new Set<string>(['pending', 'approved', 'rejected', 'hidden']);
const likeStates = new Set<unknown>([
  true,
  false,
  0,
  1,
  'true',
  'false',
  '0',
  '1',
  't',
  'f',
]);

function text(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null;
}

function count(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function positiveId(value: unknown) {
  const n =
    typeof value === 'string' && value.trim() ? Number(value) : value ?? NaN;
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : null;
}

export function parseFeedPost(value: unknown): FeedPost {
  const post = record(value);
  const id = positiveId(post.id);
  const likesCount = post.likes_count ?? post.like_count;
  if (
    id === null ||
    typeof post.title !== 'string' ||
    typeof post.slug !== 'string' ||
    !post.slug
  ) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }
  return {
    id,
    title: post.title,
    slug: post.slug,
    excerpt: text(post.excerpt),
    content: typeof post.content === 'string' ? post.content : null,
    thumbnail: text(post.thumbnail),
    status:
      typeof post.status === 'string' && statuses.has(post.status)
        ? (post.status as PostStatus)
        : null,
    category_id: positiveId(post.category_id),
    category_name: text(post.category_name),
    category_slug: text(post.category_slug),
    author_id: positiveId(post.author_id) ?? positiveId(post.user_id),
    author_name: text(post.author_name) ?? text(post.author_username),
    author_avatar: text(post.author_avatar),
    author_bio: text(post.author_bio),
    view_count: count(post.view_count),
    comment_count:
      post.comment_count === undefined || post.comment_count === null
        ? null
        : count(post.comment_count),
    likes_count: count(likesCount),
    is_liked: isTrue(post.is_liked),
    like_known:
      likesCount !== null &&
      likesCount !== undefined &&
      likeStates.has(post.is_liked),
    is_pinned: isTrue(post.is_pinned),
    comment_locked: isTrue(post.comment_locked),
    reject_reason: text(post.reject_reason ?? post.rejection_reason),
    created_at: text(post.created_at),
  };
}

export function parseFeedCategory(value: unknown): FeedCategory {
  const category = record(value);
  const id = positiveId(category.id);
  if (
    id === null ||
    typeof category.name !== 'string' ||
    typeof category.slug !== 'string' ||
    !category.slug
  ) {
    throw new Error('Máy chủ trả về danh mục không hợp lệ.');
  }
  return {
    id,
    name: category.name,
    slug: category.slug,
    description: text(category.description),
    post_count: count(category.post_count),
  };
}

/** { posts, total, page, limit } -> FeedPage */
export function parseFeedPage(data: unknown, limit: number): FeedPage {
  const payload = record(responseData(data));
  const items = payload.posts ?? payload.items;
  if (!Array.isArray(items)) {
    throw new Error('Máy chủ trả về danh sách bài viết không hợp lệ.');
  }
  const pagination = record(payload.pagination);
  const total = Number(payload.total ?? pagination.total);
  return {
    items: items.map(parseFeedPost),
    total: Number.isFinite(total) ? total : items.length,
    limit: Number(payload.limit ?? pagination.limit) || limit,
  };
}

/** Lấy các cờ mà thao tác quản trị có thể đổi, chỉ khi server trả về. */
export function pickModerationFlags(value: unknown): Partial<FeedPost> {
  const post = record(value);
  const flags: Partial<FeedPost> = {};
  if (post.is_pinned !== undefined) {
    flags.is_pinned = isTrue(post.is_pinned);
  }
  if (post.comment_locked !== undefined) {
    flags.comment_locked = isTrue(post.comment_locked);
  }
  if (typeof post.status === 'string' && statuses.has(post.status)) {
    flags.status = post.status as PostStatus;
  }
  return flags;
}

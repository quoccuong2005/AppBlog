import { apiClient } from './client';
import { parsePage, record, responseData, type Page } from './models';
import type {
  CreatePostPayload,
  MyPostStatus,
  PostDetail,
  PostMutationResult,
  PostStatus,
  PostSummary,
  UpdatePostPayload,
} from './content.models';

const statuses = new Set<PostStatus>([
  'pending',
  'approved',
  'rejected',
  'hidden',
]);

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function nonNegativeInt(value: unknown): number | null {
  const normalized =
    typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return typeof normalized === 'number' &&
    Number.isSafeInteger(normalized) &&
    normalized >= 0
    ? normalized
    : null;
}

function parseOptionalFields(
  post: Record<string, unknown>,
): Partial<PostSummary> {
  const authorId = post.author_id ?? post.user_id;
  if (
    (post.slug !== undefined && typeof post.slug !== 'string') ||
    (post.content !== undefined &&
      (typeof post.content !== 'string' || !post.content.trim())) ||
    (post.category_id !== undefined && !isPositiveInt(post.category_id)) ||
    (post.category_name !== undefined &&
      post.category_name !== null &&
      typeof post.category_name !== 'string') ||
    (post.thumbnail !== undefined &&
      post.thumbnail !== null &&
      typeof post.thumbnail !== 'string') ||
    (authorId !== undefined && !isPositiveInt(authorId)) ||
    (post.reject_reason !== undefined &&
      post.reject_reason !== null &&
      typeof post.reject_reason !== 'string') ||
    (post.comment_locked !== undefined &&
      typeof post.comment_locked !== 'boolean') ||
    (post.is_pinned !== undefined && typeof post.is_pinned !== 'boolean') ||
    (post.created_at !== undefined && typeof post.created_at !== 'string') ||
    (post.updated_at !== undefined && typeof post.updated_at !== 'string')
  ) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }

  const viewCount =
    post.view_count === undefined ? undefined : nonNegativeInt(post.view_count);
  const commentCount =
    post.comment_count === undefined
      ? undefined
      : nonNegativeInt(post.comment_count);
  if (viewCount === null || commentCount === null) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }

  return {
    ...(post.slug !== undefined ? { slug: post.slug } : {}),
    ...(post.content !== undefined ? { content: post.content } : {}),
    ...(post.category_id !== undefined
      ? { category_id: post.category_id }
      : {}),
    ...(post.category_name !== undefined
      ? { category_name: post.category_name }
      : {}),
    ...(post.thumbnail !== undefined ? { thumbnail: post.thumbnail } : {}),
    ...(authorId !== undefined ? { author_id: authorId } : {}),
    ...(post.reject_reason !== undefined
      ? { reject_reason: post.reject_reason }
      : {}),
    ...(post.comment_locked !== undefined
      ? { comment_locked: post.comment_locked }
      : {}),
    ...(viewCount !== undefined ? { view_count: viewCount } : {}),
    ...(post.is_pinned !== undefined ? { is_pinned: post.is_pinned } : {}),
    ...(commentCount !== undefined ? { comment_count: commentCount } : {}),
    ...(post.created_at !== undefined ? { created_at: post.created_at } : {}),
    ...(post.updated_at !== undefined ? { updated_at: post.updated_at } : {}),
  };
}

export function parsePostSummary(value: unknown): PostSummary {
  const post = record(value);
  if (
    !isPositiveInt(post.id) ||
    typeof post.title !== 'string' ||
    !post.title.trim() ||
    typeof post.status !== 'string' ||
    !statuses.has(post.status as PostStatus) ||
    typeof post.created_at !== 'string' ||
    !post.created_at
  ) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }
  const optional = parseOptionalFields(post);
  return {
    ...optional,
    id: post.id,
    title: post.title,
    status: post.status as PostStatus,
    thumbnail: optional.thumbnail ?? null,
    created_at: post.created_at,
  };
}

export function parsePostMutation(value: unknown): PostMutationResult {
  const post = record(value);
  if (
    !isPositiveInt(post.id) ||
    typeof post.title !== 'string' ||
    !post.title.trim() ||
    typeof post.status !== 'string' ||
    !statuses.has(post.status as PostStatus)
  ) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }
  const optional = parseOptionalFields(post);
  return {
    ...optional,
    id: post.id,
    title: post.title,
    status: post.status as PostStatus,
  };
}

export function parsePostDetail(value: unknown): PostDetail {
  const post = record(value);
  if (
    !isPositiveInt(post.id) ||
    typeof post.title !== 'string' ||
    !post.title.trim() ||
    typeof post.content !== 'string' ||
    !post.content.trim() ||
    !isPositiveInt(post.category_id) ||
    (post.thumbnail !== null && typeof post.thumbnail !== 'string') ||
    typeof post.status !== 'string' ||
    !statuses.has(post.status as PostStatus) ||
    (post.reject_reason !== null && typeof post.reject_reason !== 'string') ||
    typeof post.created_at !== 'string' ||
    !post.created_at
  ) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }
  const optional = parseOptionalFields(post);
  return {
    ...optional,
    id: post.id,
    title: post.title,
    content: post.content,
    category_id: post.category_id,
    thumbnail: post.thumbnail,
    status: post.status as PostStatus,
    reject_reason: post.reject_reason,
    created_at: post.created_at,
  };
}

export const parsePost = parsePostSummary;

function mutationFromResponse(value: unknown): PostMutationResult {
  const payload = record(responseData(value));
  return parsePostMutation(payload.post ?? payload);
}

export const postApi = {
  async create(payload: CreatePostPayload): Promise<PostMutationResult> {
    const { data } = await apiClient.post('/posts', payload);
    return mutationFromResponse(data);
  },
  async update(
    id: number,
    payload: UpdatePostPayload,
  ): Promise<PostMutationResult> {
    const { data } = await apiClient.patch(
      `/posts/${encodeURIComponent(String(id))}`,
      payload,
    );
    return mutationFromResponse(data);
  },
  async myPosts(
    page: number,
    limit: number,
    status?: MyPostStatus,
    signal?: AbortSignal,
  ): Promise<Page<PostSummary>> {
    const { data } = await apiClient.get('/users/me/posts', {
      params: { page, limit, status },
      signal,
    });
    const envelope = record(responseData(data));
    const pagination = record(envelope.pagination);
    const total = envelope.total ?? pagination.total;
    const currentPage = envelope.page ?? pagination.page;
    const currentLimit = envelope.limit ?? pagination.limit;
    if (
      typeof total !== 'number' ||
      !Number.isSafeInteger(total) ||
      total < 0 ||
      currentPage !== page ||
      currentLimit !== limit
    ) {
      throw new Error('Máy chủ trả về phân trang không hợp lệ.');
    }
    const result = parsePage<unknown>(data, 'posts', page, limit);
    return { ...result, items: result.items.map(parsePostSummary) };
  },
  async myPostDetail(id: number, signal?: AbortSignal): Promise<PostDetail> {
    const { data } = await apiClient.get(
      `/users/me/posts/${encodeURIComponent(String(id))}`,
      { signal },
    );
    const payload = record(responseData(data));
    return parsePostDetail(payload.post ?? payload);
  },
};

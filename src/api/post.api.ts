import { apiClient } from './client';
import { parsePage, record, responseData, type Page } from './models';
import type {
  CreatePostPayload,
  MyPostStatus,
  Post,
  UpdatePostPayload,
} from './content.models';

const statuses = new Set(['pending', 'approved', 'rejected', 'hidden']);

export function parsePost(value: unknown): Post {
  const post = record(value);
  if (
    typeof post.id !== 'number' ||
    !Number.isSafeInteger(post.id) ||
    post.id <= 0 ||
    typeof post.title !== 'string' ||
    !post.title.trim() ||
    typeof post.content !== 'string' ||
    !post.content.trim() ||
    typeof post.category_id !== 'number' ||
    !Number.isSafeInteger(post.category_id) ||
    post.category_id <= 0 ||
    (post.thumbnail !== null && typeof post.thumbnail !== 'string') ||
    typeof post.status !== 'string' ||
    !statuses.has(post.status) ||
    typeof post.author_id !== 'number' ||
    !Number.isSafeInteger(post.author_id) ||
    post.author_id <= 0 ||
    (post.reject_reason !== null && typeof post.reject_reason !== 'string') ||
    typeof post.comment_locked !== 'boolean' ||
    typeof post.created_at !== 'string' ||
    typeof post.updated_at !== 'string'
  ) {
    throw new Error('Máy chủ trả về bài viết không hợp lệ.');
  }
  return {
    id: post.id,
    title: post.title,
    content: post.content,
    category_id: post.category_id,
    thumbnail: post.thumbnail,
    status: post.status,
    author_id: post.author_id,
    reject_reason: post.reject_reason,
    comment_locked: post.comment_locked,
    created_at: post.created_at,
    updated_at: post.updated_at,
  } as Post;
}

function postFromResponse(value: unknown): Post {
  const payload = record(responseData(value));
  return parsePost(payload.post ?? payload);
}

export const postApi = {
  async create(payload: CreatePostPayload): Promise<Post> {
    const { data } = await apiClient.post('/posts', payload);
    return postFromResponse(data);
  },
  async update(id: number, payload: UpdatePostPayload): Promise<Post> {
    const { data } = await apiClient.patch(
      `/posts/${encodeURIComponent(String(id))}`,
      payload,
    );
    return postFromResponse(data);
  },
  async myPosts(
    page: number,
    limit: number,
    status?: MyPostStatus,
    signal?: AbortSignal,
  ): Promise<Page<Post>> {
    const { data } = await apiClient.get('/users/me/posts', {
      params: { page, limit, status },
      signal,
    });
    const envelope = record(responseData(data));
    if (
      typeof envelope.total !== 'number' ||
      !Number.isSafeInteger(envelope.total) ||
      envelope.total < 0 ||
      envelope.page !== page ||
      envelope.limit !== limit
    ) {
      throw new Error('Máy chủ trả về phân trang không hợp lệ.');
    }
    const result = parsePage<unknown>(data, 'posts', page, limit);
    return { ...result, items: result.items.map(parsePost) };
  },
};

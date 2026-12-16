// [TV2] Quản trị bài viết (chỉ role admin).
import { apiClient } from './client';
import { record, responseData } from './models';
import { FEED_PAGE_SIZE } from './feed.api';
import {
  parseFeedPage,
  pickModerationFlags,
  type FeedPage,
  type FeedPost,
  type PostStatus,
} from './feed.models';

export interface AdminPostQuery {
  status: PostStatus;
  search?: string;
  page?: number;
  limit?: number;
}

const postPath = (id: number, action = '') =>
  `/admin/posts/${encodeURIComponent(String(id))}${action}`;

/** PATCH rồi trả về các cờ server xác nhận (is_pinned / comment_locked / status) nếu có. */
async function patch(
  url: string,
  body?: Record<string, unknown>,
): Promise<Partial<FeedPost>> {
  const { data } = await apiClient.patch(url, body);
  const payload = record(responseData(data));
  return pickModerationFlags(payload.post ?? {});
}

export const adminPostApi = {
  async list(
    { status, search, page = 1, limit = FEED_PAGE_SIZE }: AdminPostQuery,
    signal?: AbortSignal,
  ): Promise<FeedPage> {
    const { data } = await apiClient.get('/admin/posts', {
      params: { status, page, limit, search: search?.trim() || undefined },
      signal,
    });
    return parseFeedPage(data, limit);
  },
  approve: (id: number) => patch(postPath(id, '/approve')),
  reject: (id: number, reason: string) =>
    patch(postPath(id, '/reject'), { reason }),
  toggleHide: (id: number) => patch(postPath(id, '/hide')),
  togglePin: (id: number) => patch(postPath(id, '/pin')),
  toggleLockComments: (id: number) => patch(postPath(id, '/lock-comments')),
  async remove(id: number) {
    await apiClient.delete(postPath(id));
  },
};

// [TV2] Bài viết công khai và danh mục (đọc). Tạo/sửa bài, tạo danh mục do TV3 phụ trách.
import { apiClient, readClient } from './client';
import { isTrue, record, responseData } from './models';
import { postApi } from './post.api';
import {
  parseFeedCategory,
  parseFeedPage,
  parseFeedPost,
  type FeedCategory,
  type FeedPage,
  type FeedPost,
  type FeedSort,
} from './feed.models';

export const FEED_PAGE_SIZE = 10;

export interface FeedQuery {
  page?: number;
  limit?: number;
  /** SLUG danh mục: backend lọc theo slug (xem Swagger GET /posts). */
  category?: string | null;
  search?: string;
  sort?: FeedSort;
}

export interface LikeResult {
  liked?: boolean;
  likes?: number;
}

const path = (template: string, value: string | number) =>
  template.replace(':v', encodeURIComponent(String(value)));

export const feedApi = {
  async list(
    {
      page = 1,
      limit = FEED_PAGE_SIZE,
      category,
      search,
      sort = 'newest',
    }: FeedQuery,
    signal?: AbortSignal,
  ): Promise<FeedPage> {
    const { data } = await readClient().get('/posts', {
      params: {
        page,
        limit,
        sort,
        category: category || undefined,
        search: search?.trim() || undefined,
      },
      signal,
    });
    return parseFeedPage(data, limit);
  },

  async get(slug: string, signal?: AbortSignal): Promise<FeedPost> {
    const { data } = await readClient().get(path('/posts/:v', slug), {
      signal,
    });
    const payload = record(responseData(data));
    return parseFeedPost(payload.post ?? payload);
  },

  async getApprovedPostById(
    id: number,
    signal?: AbortSignal,
  ): Promise<FeedPost> {
    const { title, status } = await postApi.myPostDetail(id, signal);
    if (status === 'approved') {
      for (let page = 1; ; page += 1) {
        const { items, limit, total } = await feedApi.list(
          { page, search: title },
          signal,
        );
        const match = items.find(item => item.id === id);
        if (match) {
          const post = await feedApi.get(match.slug, signal);
          if (post.id === id) {
            return post;
          }
          break;
        }
        if (!items.length || page * limit >= total) {
          break;
        }
      }
    }
    throw new Error('Bài viết không tồn tại hoặc đã bị ẩn.');
  },

  async toggleLike(id: number): Promise<LikeResult> {
    const { data } = await apiClient.post(path('/posts/:v/like', id));
    const payload = record(responseData(data));
    const liked = payload.liked ?? payload.is_liked;
    const likes = payload.likes_count ?? payload.like_count;
    return {
      liked: liked === undefined ? undefined : isTrue(liked),
      likes:
        likes === undefined || !Number.isFinite(Number(likes))
          ? undefined
          : Number(likes),
    };
  },

  async report(id: number, reason: string) {
    await apiClient.post(path('/posts/:v/report', id), { reason });
  },

  async categories(signal?: AbortSignal): Promise<FeedCategory[]> {
    const { data } = await readClient().get('/categories', { signal });
    const categories = record(responseData(data)).categories;
    if (!Array.isArray(categories)) {
      throw new Error('Máy chủ trả về danh sách danh mục không hợp lệ.');
    }
    return categories.map(parseFeedCategory);
  },

  async category(slug: string, signal?: AbortSignal): Promise<FeedCategory> {
    const { data } = await readClient().get(path('/categories/:v', slug), {
      signal,
    });
    const payload = record(responseData(data));
    return parseFeedCategory(payload.category ?? payload);
  },
};

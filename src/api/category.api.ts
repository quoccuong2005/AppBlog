import { apiClient } from './client';
import { record, responseData } from './models';
import type { Category } from './content.models';

export function parseCategory(value: unknown): Category {
  const category = record(value);
  const rawCount = category.post_count;
  const postCount =
    typeof rawCount === 'string' && /^\d+$/.test(rawCount)
      ? Number(rawCount)
      : rawCount;
  if (
    typeof category.id !== 'number' ||
    !Number.isSafeInteger(category.id) ||
    category.id <= 0 ||
    typeof category.name !== 'string' ||
    !category.name.trim() ||
    typeof category.slug !== 'string' ||
    !category.slug ||
    (category.description !== null &&
      typeof category.description !== 'string') ||
    typeof postCount !== 'number' ||
    !Number.isSafeInteger(postCount) ||
    postCount < 0
  ) {
    throw new Error('Máy chủ trả về danh mục không hợp lệ.');
  }
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    post_count: postCount,
  } as Category;
}

export const categoryApi = {
  async list(signal?: AbortSignal): Promise<Category[]> {
    const { data } = await apiClient.get('/categories', { signal });
    const categories = record(responseData(data)).categories;
    if (!Array.isArray(categories)) {
      throw new Error('Máy chủ trả về danh sách danh mục không hợp lệ.');
    }
    return categories.map(parseCategory);
  },
  async create(name: string, description?: string): Promise<Category> {
    const { data } = await apiClient.post('/categories', {
      name,
      ...(description === undefined ? {} : { description }),
    });
    const payload = record(responseData(data));
    return parseCategory(payload.category ?? payload);
  },
};

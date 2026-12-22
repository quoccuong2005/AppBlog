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

/** Case/space-insensitive key used by Backend to reject duplicate category names. */
export function categoryNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleLowerCase('vi');
}

function positiveId(value: unknown): number | null {
  const n =
    typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number(value)
      : value;
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : null;
}

/**
 * Identity of the category returned by POST /categories. Production returns the
 * stored row `{category:{id,name,slug,description,created_at,updated_at}}`
 * without `post_count`, so the full record is read back with GET instead.
 */
export function readCreatedCategory(data: unknown): {
  id: number | null;
  slug: string | null;
  name: string | null;
  description: string | null;
} {
  const payload = record(responseData(data));
  const raw = record(payload.category ?? payload);
  return {
    id: positiveId(raw.id),
    slug: typeof raw.slug === 'string' && raw.slug ? raw.slug : null,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : null,
    description: typeof raw.description === 'string' ? raw.description : null,
  };
}

/** POST succeeded, but the new category could not be confirmed by GET. Never re-POST. */
export class CategoryCreatedUnsyncedError extends Error {
  readonly created = true;
  constructor(name: string) {
    super(
      `Đã tạo danh mục "${name}" nhưng chưa tải lại được danh sách. Hãy bấm "Tải lại danh mục".`,
    );
    this.name = 'CategoryCreatedUnsyncedError';
  }
}

export interface CreatedCategory {
  category: Category;
  /** Fresh list from GET /categories, or null when only the POST identity is known. */
  categories: Category[] | null;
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
  /**
   * Creates once, then synchronizes with GET /categories by id, slug, then name.
   * HTTP errors (e.g. 409 duplicate) propagate untouched. After a successful POST
   * this never sends another POST.
   */
  async create(name: string, description?: string): Promise<CreatedCategory> {
    const { data } = await apiClient.post('/categories', {
      name,
      ...(description === undefined ? {} : { description }),
    });
    const created = readCreatedCategory(data);
    const fallback: Category | null =
      created.id !== null && created.slug !== null
        ? {
            id: created.id,
            name: created.name ?? name,
            slug: created.slug,
            description: created.description,
            post_count: 0,
          }
        : null;
    let categories: Category[];
    try {
      categories = await categoryApi.list();
    } catch {
      if (fallback) {
        return { category: fallback, categories: null };
      }
      throw new CategoryCreatedUnsyncedError(name);
    }
    const key = categoryNameKey(created.name ?? name);
    const category =
      (created.id !== null && categories.find(item => item.id === created.id)) ||
      (created.slug !== null && categories.find(item => item.slug === created.slug)) ||
      categories.find(item => categoryNameKey(item.name) === key);
    if (category) {
      return { category, categories };
    }
    if (fallback) {
      return { category: fallback, categories: [...categories, fallback] };
    }
    throw new CategoryCreatedUnsyncedError(name);
  },
};

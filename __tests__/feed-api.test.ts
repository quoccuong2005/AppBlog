// [TV2] Lớp API feed + kiểm duyệt: tham số gửi đi và chuẩn hoá dữ liệu trả về.
jest.mock('../src/api/client', () => {
  const apiClient = {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  };
  return {
    apiClient,
    // Public reads use the same mock (signed-in path).
    readClient: () => apiClient,
    errorMessage: () => 'err',
    statusOf: () => undefined,
  };
});

import { adminPostApi } from '../src/api/adminPost.api';
import { apiClient } from '../src/api/client';
import { feedApi } from '../src/api/feed.api';
import { parseFeedPost } from '../src/api/feed.models';
import { compactNumber, timeAgo, toHtml } from '../src/utils/postFormat';

const api = jest.mocked(apiClient);
const rawPost = {
  id: 7,
  title: 'Xin chào',
  slug: 'xin-chao',
  view_count: '12',
  comment_count: null,
  like_count: '3',
  is_pinned: 't',
  comment_locked: false,
  category_id: '2',
  category_name: 'React',
  category_slug: 'react',
  author_name: 'An',
  status: 'approved',
  created_at: '2026-12-01T00:00:00Z',
};

beforeEach(() => jest.clearAllMocks());

test('list gửi sort, slug danh mục, từ khoá đã cắt khoảng trắng', async () => {
  api.get.mockResolvedValue({
    data: { posts: [rawPost], total: '5', page: 2, limit: 10 },
  });
  const page = await feedApi.list({
    page: 2,
    category: 'react',
    search: '  hooks ',
    sort: 'popular',
  });
  expect(api.get).toHaveBeenCalledWith('/posts', {
    params: {
      page: 2,
      limit: 10,
      sort: 'popular',
      category: 'react',
      search: 'hooks',
    },
    signal: undefined,
  });
  expect(page.total).toBe(5);
  expect(page.items[0]).toMatchObject({
    id: 7,
    view_count: 12,
    comment_count: null,
    likes_count: 3,
    is_pinned: true,
    category_id: 2,
  });
});

test('list bỏ category và search khi chọn "Tất cả" và ô tìm kiếm rỗng', async () => {
  api.get.mockResolvedValue({ data: { posts: [], total: 0 } });
  await feedApi.list({ category: null, search: '   ' });
  const params = api.get.mock.calls[0][1]?.params as Record<string, unknown>;
  expect(params.category).toBeUndefined();
  expect(params.search).toBeUndefined();
});

test('list báo lỗi khi server không trả mảng posts', async () => {
  api.get.mockResolvedValue({ data: { message: 'oops' } });
  await expect(feedApi.list({})).rejects.toThrow('không hợp lệ');
});

test('parseFeedPost: thiếu comment_count thì là null (không hiển thị 0 sai)', () => {
  const withoutCount: Record<string, unknown> = { ...rawPost };
  delete withoutCount.comment_count;
  expect(parseFeedPost(withoutCount).comment_count).toBeNull();
  expect(parseFeedPost({ ...rawPost, comment_count: 0 }).comment_count).toBe(0);
  expect(parseFeedPost({ ...rawPost, comment_count: '4' }).comment_count).toBe(
    4,
  );
});

test('parseFeedPost từ chối bài thiếu slug', () => {
  expect(() => parseFeedPost({ id: 1, title: 'x' })).toThrow();
});

test('get mã hoá slug và đọc { post }', async () => {
  api.get.mockResolvedValue({ data: { post: rawPost } });
  const post = await feedApi.get('xin chào');
  expect(api.get).toHaveBeenCalledWith('/posts/xin%20ch%C3%A0o', {
    signal: undefined,
  });
  expect(post.slug).toBe('xin-chao');
});

test('toggleLike đọc { liked } và số lượt thích nếu có', async () => {
  api.post.mockResolvedValue({ data: { liked: true } });
  expect(await feedApi.toggleLike(7)).toEqual({
    liked: true,
    likes: undefined,
  });
  api.post.mockResolvedValue({ data: { is_liked: 0, likes_count: '4' } });
  expect(await feedApi.toggleLike(7)).toEqual({ liked: false, likes: 4 });
});

test('report gửi reason', async () => {
  api.post.mockResolvedValue({ data: {} });
  await feedApi.report(7, 'Spam');
  expect(api.post).toHaveBeenCalledWith('/posts/7/report', { reason: 'Spam' });
});

test('categories ép post_count về số', async () => {
  api.get.mockResolvedValue({
    data: {
      categories: [{ id: 1, name: 'React', slug: 'react', post_count: '9' }],
    },
  });
  const [category] = await feedApi.categories();
  expect(category.post_count).toBe(9);
});

test('admin: lọc theo trạng thái và từ chối kèm lý do', async () => {
  api.get.mockResolvedValue({ data: { posts: [], total: 0 } });
  await adminPostApi.list({ status: 'pending', search: ' ' });
  expect(api.get).toHaveBeenCalledWith('/admin/posts', {
    params: { status: 'pending', page: 1, limit: 10, search: undefined },
    signal: undefined,
  });

  api.patch.mockResolvedValue({ data: { message: 'ok' } });
  await adminPostApi.reject(3, 'Sai danh mục');
  expect(api.patch).toHaveBeenCalledWith('/admin/posts/3/reject', {
    reason: 'Sai danh mục',
  });
});

test('admin: chỉ lấy cờ mà server xác nhận', async () => {
  api.patch.mockResolvedValue({
    data: { post: { id: 3, is_pinned: true, title: 'không dùng' } },
  });
  expect(await adminPostApi.togglePin(3)).toEqual({ is_pinned: true });
  api.patch.mockResolvedValue({ data: { message: 'ok' } });
  expect(await adminPostApi.toggleHide(3)).toEqual({});
});

test('định dạng: HTML giữ nguyên, văn bản thuần được bọc <p>', () => {
  expect(toHtml('<p>a</p>')).toBe('<p>a</p>');
  expect(toHtml('a <b\n\nc')).toBe('<p>a &lt;b</p>\n<p>c</p>\n');
  expect(compactNumber(1500)).toBe('1.5K');
  expect(compactNumber(2000)).toBe('2K');
  const now = Date.parse('2026-12-15T10:00:00Z');
  expect(timeAgo('2026-12-15T09:30:00Z', now)).toBe('30 phút trước');
});

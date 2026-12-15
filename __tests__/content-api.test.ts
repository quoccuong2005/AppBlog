import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { apiClient, endSession, startSession, statusOf } from '../src/api/client';
import { categoryApi, parseCategory } from '../src/api/category.api';
import { postApi, parsePost } from '../src/api/post.api';

const category = {
  id: 1,
  name: 'Backend',
  slug: 'backend',
  description: null,
  post_count: 1,
};
const post = {
  id: 7, title: 'Bài viết', content: 'Nội dung', category_id: 1,
  thumbnail: null, status: 'pending', author_id: 1, reject_reason: null,
  comment_locked: false, created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};
const requests: InternalAxiosRequestConfig[] = [];

function respond(config: InternalAxiosRequestConfig, data: unknown, status = 200) {
  return { config, data, status, statusText: String(status), headers: {} };
}

beforeEach(async () => {
  requests.length = 0;
  await startSession({ accessToken: 'test-access', refreshToken: 'test-refresh' });
});

afterEach(async () => {
  await endSession();
  apiClient.defaults.adapter = undefined;
});

test('lists categories and validates the mock list envelope', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, { categories: [category] });
  };
  await expect(categoryApi.list()).resolves.toEqual([category]);
  expect(requests[0].method).toBe('get');
  expect(requests[0].url).toBe('/categories');
  expect(requests[0].headers.get('Authorization')).toBe('Bearer test-access');
});

test('creates a category with name and description', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, { category }, 201);
  };
  await expect(categoryApi.create('Backend', 'Máy chủ')).resolves.toEqual(category);
  expect(requests[0].method).toBe('post');
  expect(requests[0].url).toBe('/categories');
  expect(JSON.parse(requests[0].data)).toEqual({
    name: 'Backend',
    description: 'Máy chủ',
  });
});

test('preserves HTTP 409 for a duplicate category', async () => {
  apiClient.defaults.adapter = async config => {
    throw new AxiosError(
      'Danh mục đã tồn tại',
      AxiosError.ERR_BAD_REQUEST,
      config,
      undefined,
      respond(config, { message: 'Danh mục đã tồn tại' }, 409),
    );
  };
  await expect(categoryApi.create('Backend')).rejects.toMatchObject({
    response: { status: 409 },
  });
  try {
    await categoryApi.create('Backend');
  } catch (error) {
    expect(statusOf(error)).toBe(409);
  }
});

test('creates a post with the mock contract payload fields', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, { post }, 201);
  };
  const payload = {
    title: 'Bài viết',
    content: 'Nội dung',
    category_id: 1,
    thumbnail: 'https://example.com/cover.jpg',
  };
  await expect(postApi.create(payload)).resolves.toEqual(post);
  expect(requests[0].method).toBe('post');
  expect(requests[0].url).toBe('/posts');
  expect(JSON.parse(requests[0].data)).toEqual(payload);
});

test('patches a post using its encoded ID', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, { post });
  };
  await expect(postApi.update(7, { title: 'Bài viết mới' })).resolves.toEqual(
    post,
  );
  expect(requests[0].method).toBe('patch');
  expect(requests[0].url).toBe('/posts/7');
  expect(JSON.parse(requests[0].data)).toEqual({ title: 'Bài viết mới' });
});

test('parses My Posts pagination and forwards filters and cancellation', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, { posts: [post], total: 3, page: 2, limit: 1 });
  };
  const signal = new AbortController().signal;
  await expect(postApi.myPosts(2, 1, 'pending', signal)).resolves.toEqual({
    items: [post],
    hasNext: true,
  });
  expect(requests[0].method).toBe('get');
  expect(requests[0].url).toBe('/users/me/posts');
  expect(requests[0].params).toEqual({ page: 2, limit: 1, status: 'pending' });
  expect(requests[0].signal).toBe(signal);
});

test('rejects a malformed post response instead of inventing an ID', async () => {
  apiClient.defaults.adapter = async config => respond(config, { message: 'ok' });
  await expect(
    postApi.create({ title: 'Bài viết', content: 'Nội dung', category_id: 1 }),
  ).rejects.toThrow('bài viết không hợp lệ');
});

test('runtime parsers reject malformed fields', () => {
  expect(() => parseCategory({ ...category, post_count: '1' })).toThrow(
    'danh mục không hợp lệ',
  );
  expect(() => parseCategory({ ...category, description: undefined })).toThrow(
    'danh mục không hợp lệ',
  );
  expect(() => parsePost({ ...post, status: 'unknown' })).toThrow(
    'bài viết không hợp lệ',
  );
  expect(() => parsePost({ ...post, category_id: '1' })).toThrow(
    'bài viết không hợp lệ',
  );
});

test('allows null thumbnail and hidden status in the mock contract', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, { post: { ...post, status: 'hidden' } });
  };
  await expect(postApi.update(7, { thumbnail: null })).resolves.toMatchObject({
    status: 'hidden', thumbnail: null,
  });
  expect(JSON.parse(requests[0].data)).toEqual({ thumbnail: null });
});

test('rejects malformed pagination and forwards category cancellation', async () => {
  const signal = new AbortController().signal;
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return respond(config, config.url === '/categories'
      ? { categories: [category] }
      : { posts: [post], total: '1', page: 1, limit: 20 });
  };
  await categoryApi.list(signal);
  expect(requests[0].signal).toBe(signal);
  await expect(postApi.myPosts(1, 20)).rejects.toThrow('phân trang không hợp lệ');
});

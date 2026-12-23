import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { apiClient, endSession, startSession, statusOf } from '../src/api/client';
import {
  CategoryCreatedUnsyncedError, categoryApi, isListedCategory, parseCategory,
} from '../src/api/category.api';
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

// Production POST /categories returns the stored row without post_count
// (same shape as GET /categories/ai: {category:{id,name,slug,description,created_at,updated_at}}).
const productionCreated = {
  category: { id: 6, name: 'AI', slug: 'ai', description: null,
    created_at: '2026-12-22T07:53:53.975Z', updated_at: '2026-12-22T07:53:53.975Z' },
};
const aiListed = { id: 6, name: 'AI', slug: 'ai', description: null, post_count: '0' };

function routes(onPost: () => unknown, onList: () => unknown) {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    return config.method === 'post' ? respond(config, onPost(), 201) : respond(config, onList());
  };
}

test('creates a category from the Production response (no post_count) and syncs it by ID with GET', async () => {
  routes(() => productionCreated, () => ({ categories: [category, aiListed] }));
  const result = await categoryApi.create('AI', 'Trí tuệ');
  expect(result.category).toEqual({ id: 6, name: 'AI', slug: 'ai', description: null, post_count: 0 });
  expect(result.categories?.map(item => item.id)).toEqual([1, 6]);
  expect(requests.map(item => item.method)).toEqual(['post', 'get']);
  expect(JSON.parse(requests[0].data)).toEqual({ name: 'AI', description: 'Trí tuệ' });
});

test('an unreadable create response is resolved by name through GET, with a single POST', async () => {
  routes(() => ({ message: 'Đã tạo danh mục' }), () => ({ categories: [category, aiListed] }));
  const result = await categoryApi.create(' ai ');
  expect(result.category.id).toBe(6);
  expect(requests.filter(item => item.method === 'post')).toHaveLength(1);
});

test('when GET fails after a successful POST, the POST identity is used and nothing is re-sent', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    if (config.method === 'post') return respond(config, productionCreated, 201);
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
  };
  const result = await categoryApi.create('AI');
  expect(result).toEqual({ category: { id: 6, name: 'AI', slug: 'ai', description: null, post_count: 0 }, categories: null });
  expect(requests.filter(item => item.method === 'post')).toHaveLength(1);
});

test('when neither the response nor GET identifies the category, report saved-but-unsynced without re-POST', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    if (config.method === 'post') return respond(config, {}, 201);
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);
  };
  await expect(categoryApi.create('AI')).rejects.toBeInstanceOf(CategoryCreatedUnsyncedError);
  expect(requests.filter(item => item.method === 'post')).toHaveLength(1);
});

test('a category is listed only once it has an approved post', () => {
  expect(isListedCategory({ post_count: 0 })).toBe(false);
  expect(isListedCategory({ post_count: 3 })).toBe(true);
});

test('ensure reuses an existing (even empty) category by name without POST', async () => {
  routes(() => { throw new Error('must not POST'); }, () => ({ categories: [category, aiListed] }));
  await expect(categoryApi.ensure('  ai ')).resolves.toMatchObject({ id: 6 });
  expect(requests.map(item => item.method)).toEqual(['get']);
});

test('ensure creates a missing category with a single POST', async () => {
  let listed = [category];
  routes(() => { listed = [category, { ...aiListed }] as typeof listed; return productionCreated; },
    () => ({ categories: listed }));
  await expect(categoryApi.ensure('AI')).resolves.toMatchObject({ id: 6 });
  expect(requests.map(item => item.method)).toEqual(['get', 'post', 'get']);
});

test('ensure resolves a 409 through GET instead of a second POST', async () => {
  let calls = 0;
  apiClient.defaults.adapter = async config => {
    requests.push(config);
    if (config.method === 'post') {
      throw new AxiosError('Conflict', '409', config, null, respond(config, {}, 409) as never);
    }
    calls += 1;
    return respond(config, { categories: calls === 1 ? [category] : [category, aiListed] });
  };
  await expect(categoryApi.ensure('AI')).resolves.toMatchObject({ id: 6 });
  expect(requests.filter(item => item.method === 'post')).toHaveLength(1);
});

test('rejects an invalid category list entry instead of inventing data', () => {
  expect(() => parseCategory({ id: 'x', name: 'AI', slug: 'ai', description: null, post_count: 0 })).toThrow('danh mục không hợp lệ');
  // The single-record Production shape (no post_count) is not a valid list entry.
  expect(() => parseCategory(productionCreated.category)).toThrow('danh mục không hợp lệ');
  expect(parseCategory(aiListed)).toEqual({ id: 6, name: 'AI', slug: 'ai', description: null, post_count: 0 });
});

test('preserves HTTP 409 for a duplicate category', async () => {
  apiClient.defaults.adapter = async config => {
    requests.push(config);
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
  expect(requests.map(item => item.method)).toEqual(['post']);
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
  expect(() => parseCategory({ ...category, post_count: 'one' })).toThrow(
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

test('normalizes observed production GET category count from numeric string', async () => {
  const productionCategory = {
    id: 1, name: 'Backend', slug: 'backend', description: null,
    post_count: '1',
  };
  apiClient.defaults.adapter = async config =>
    respond(config, { categories: [productionCategory] });
  await expect(categoryApi.list()).resolves.toEqual([category]);
});

test('normalizes numeric string count from the GET used to confirm a created category', async () => {
  routes(() => ({ category: { ...category, post_count: '0' } }), () => ({ categories: [{ ...category, post_count: '0' }] }));
  await expect(categoryApi.create('Backend')).resolves.toEqual({
    category: { ...category, post_count: 0 },
    categories: [{ ...category, post_count: 0 }],
  });
});

test.each(['', ' ', '-1', '1.5', 'not-a-number', '9007199254740992'])(
  'rejects invalid post_count string %j', value => {
    expect(() => parseCategory({ ...category, post_count: value })).toThrow(
      'danh mục không hợp lệ',
    );
  },
);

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

test('normalizes user_id from the observed production public Post response', () => {
  const productionPost = {
    id: 3,
    user_id: 5,
    category_id: 1,
    title: 'Tôi đã Đẹp trai như nào',
    slug: 'toi-da-dep-trai-nhu-nao',
    content: 'Tôi đã Đẹp trai như nào',
    thumbnail: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
    status: 'approved',
    is_pinned: false,
    view_count: 7,
    comment_locked: false,
    reject_reason: null,
    created_at: '2026-12-13T15:40:43.275Z',
    updated_at: '2026-12-13T15:58:57.194Z',
    author_name: 'Sex VN',
    author_avatar: null,
    author_bio: null,
    category_name: 'Backend',
    category_slug: 'backend',
    likes_count: 0,
    is_liked: false,
  };
  expect(parsePost(productionPost)).toMatchObject({
    id: 3, author_id: 5, category_id: 1, status: 'approved',
  });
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

test('parses observed production My Posts, Create Post, Update Post and empty responses', async () => {
  apiClient.defaults.adapter = async config => {
    if (config.url === '/users/me/posts' && config.params?.status === 'approved') {
      return respond(config, { posts: [], total: 0, page: 1, limit: 20 });
    }
    if (config.url === '/users/me/posts') {
      return respond(config, {
        posts: [
          {
            id: 6,
            title: 'D',
            slug: 'd',
            status: 'pending',
            view_count: 0,
            is_pinned: false,
            thumbnail: null,
            created_at: '2026-12-15T09:45:46.058Z',
            updated_at: '2026-12-15T09:45:46.058Z',
            category_name: 'Help',
            comment_count: '0',
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
      });
    }
    if (config.method === 'post' && config.url === '/posts') {
      return respond(config, {
        message: 'Bài viết đã được gửi và đang chờ duyệt',
        post: {
          id: 7,
          title: 'TV3 Prod Verification',
          slug: 'tv3-prod-verification',
          status: 'pending',
          created_at: '2026-12-15T09:54:18.349Z',
        },
      }, 201);
    }
    return respond(config, {
      message: 'Cập nhật bài viết thành công',
      post: {
        id: 7,
        title: 'TV3 Prod Verification Updated',
        slug: 'tv3-prod-verification',
        status: 'pending',
      },
    });
  };

  const myList = await postApi.myPosts(1, 20);
  expect(myList.hasNext).toBe(false);
  expect(myList.items[0]).toMatchObject({
    id: 6,
    title: 'D',
    status: 'pending',
    thumbnail: null,
    category_name: 'Help',
    comment_count: 0,
  });

  const empty = await postApi.myPosts(1, 20, 'approved');
  expect(empty).toEqual({ items: [], hasNext: false });

  const created = await postApi.create({ title: 'TV3 Prod Verification', content: 'Body', category_id: 1 });
  expect(created).toMatchObject({ id: 7, title: 'TV3 Prod Verification', status: 'pending' });

  const updated = await postApi.update(7, { title: 'TV3 Prod Verification Updated' });
  expect(updated).toMatchObject({ id: 7, title: 'TV3 Prod Verification Updated', status: 'pending' });
});

test('parses observed production GET /users/me/posts/:id detail response', async () => {
  apiClient.defaults.adapter = async config =>
    respond(config, {
      post: {
        id: 7,
        title: 'TV3 Prod Persistence Verified',
        content: 'Updated content on production',
        category_id: 1,
        thumbnail: null,
        status: 'pending',
        reject_reason: null,
        created_at: '2026-12-15T09:54:18.349Z',
        updated_at: '2026-12-15T09:55:53.144Z',
      },
    });

  const detail = await postApi.myPostDetail(7);
  expect(detail).toMatchObject({
    id: 7,
    title: 'TV3 Prod Persistence Verified',
    content: 'Updated content on production',
    category_id: 1,
    thumbnail: null,
    status: 'pending',
    reject_reason: null,
  });
});

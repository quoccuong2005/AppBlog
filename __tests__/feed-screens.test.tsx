// [TV2] Kiểm thử luồng màn hình qua toàn bộ App: Admin duyệt bài, Like (Optimistic UI).
import React from 'react';
import { Text } from 'react-native';
import * as Keychain from 'react-native-keychain';
import ReactTestRenderer from 'react-test-renderer';
import type { AxiosRequestConfig } from 'axios';
import App from '../App';
import { StartupIntro } from '../src/components/StartupIntro';
import { apiClient, endSession, publicClient } from '../src/api/client';

type Renderer = ReactTestRenderer.ReactTestRenderer;
type Reply = { status?: number; data: unknown };
type Route = (config: AxiosRequestConfig) => Reply | undefined;

let mounted: Renderer | undefined;
const calls: string[] = [];

const post = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  title: `Bài ${id}`,
  slug: `bai-${id}`,
  content: `<p>Nội dung ${id}</p>`,
  author_name: 'Tác giả',
  category_name: 'React',
  category_slug: 'react',
  status: 'approved',
  view_count: 5,
  likes_count: 2,
  is_liked: false,
  created_at: '2026-12-01T00:00:00Z',
  ...extra,
});

async function signInAs(role: 'user' | 'admin', route: Route) {
  jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
    username: 'session',
    password: JSON.stringify({ accessToken: 'a', refreshToken: 'r' }),
    service: 'com.appblog.session',
    storage: 'keychain',
  });
  apiClient.defaults.adapter = async config => {
    const key = `${config.method?.toUpperCase()} ${config.url}`;
    calls.push(key);
    const reply: Reply = (config.url === '/auth/me'
      ? { data: { user: { id: 1, name: 'Mẫu', email: 'a@b.c', role } } }
      : route(config)) ?? {
      data:
        config.url === '/categories'
          ? { categories: [] }
          : { posts: [], total: 0 },
    };
    const status = reply.status ?? 200;
    const response = {
      data: reply.data,
      config,
      headers: {},
      status,
      statusText: '',
    };
    if (status >= 400) {
      throw Object.assign(new Error(`HTTP ${status}`), {
        isAxiosError: true,
        response,
        config,
      });
    }
    return response;
  };
  let app!: Renderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
    mounted = app;
  });
  await ReactTestRenderer.act(async () =>
    app.root.findByType(StartupIntro).props.onFinish(),
  );
  return app;
}

const texts = (app: Renderer) =>
  app.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));

/** The post detail like button announces its count in the hint. */
const likeHint = (app: Renderer) =>
  app.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      (node.props.accessibilityLabel === 'Thích' ||
        node.props.accessibilityLabel === 'Bỏ thích'),
  )[0]?.props.accessibilityHint;

async function pressLabel(app: Renderer, label: string | RegExp) {
  const target = app.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      typeof node.props.accessibilityLabel === 'string' &&
      (typeof label === 'string'
        ? node.props.accessibilityLabel === label
        : label.test(node.props.accessibilityLabel)),
  )[0];
  expect(target).toBeDefined();
  await ReactTestRenderer.act(async () => target.props.onPress());
}

beforeEach(() => {
  calls.length = 0;
});

afterEach(async () => {
  await ReactTestRenderer.act(async () => mounted?.unmount());
  mounted = undefined;
  await endSession();
});

test('admin duyệt bài: bài biến mất khỏi danh sách và tổng số giảm', async () => {
  let pending = [
    post(1, { status: 'pending' }),
    post(2, { status: 'pending' }),
  ];
  const app = await signInAs('admin', config => {
    if (config.method === 'get' && config.url === '/admin/posts') {
      return { data: { posts: pending, total: pending.length } };
    }
    if (config.method === 'patch' && config.url === '/admin/posts/1/approve') {
      pending = pending.filter(p => p.id !== 1);
      return { data: { message: 'ok' } };
    }
    return undefined;
  });

  // Admin accounts open on Kiểm duyệt, which starts with pending posts.
  expect(texts(app)).toContain('2 bài viết chờ duyệt');

  const approve = app.root.findAll(
    node =>
      node.props.accessibilityLabel === 'Duyệt bài' &&
      typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(async () => approve.props.onPress());

  expect(calls).toContain('PATCH /admin/posts/1/approve');
  expect(texts(app)).toContain('1 bài viết chờ duyệt');
  expect(texts(app)).not.toContain('Bài 1');
  expect(texts(app)).toContain('Bài 2');
});

test('like: tăng ngay trên giao diện, hoàn tác khi server lỗi', async () => {
  let fail = false;
  const app = await signInAs('user', config => {
    if (config.method === 'get' && config.url === '/posts') {
      return { data: { posts: [post(5)], total: 1 } };
    }
    if (config.method === 'get' && config.url === '/posts/bai-5') {
      return { data: { post: post(5) } };
    }
    if (config.method === 'post' && config.url === '/posts/5/like') {
      return fail
        ? { status: 500, data: { message: 'Lỗi máy chủ' } }
        : { data: { liked: true } };
    }
    return undefined;
  });

  expect(texts(app)).toContain('Bài 5');
  await pressLabel(app, 'Bài 5');
  expect(likeHint(app)).toBe('2 lượt thích');
  // GET /posts/:slug không trả comment_count -> không được hiện "0 bình luận".
  expect(texts(app)).toContain('Bình luận');
  expect(texts(app)).not.toContain('0 bình luận');

  await pressLabel(app, 'Thích');
  expect(calls).toContain('POST /posts/5/like');
  expect(likeHint(app)).toBe('3 lượt thích');

  fail = true;
  const alert = jest.spyOn(require('react-native').Alert, 'alert');
  await pressLabel(app, 'Bỏ thích');
  expect(likeHint(app)).toBe('3 lượt thích'); // hoàn tác về trạng thái trước
  expect(alert).toHaveBeenCalledWith('Không thể thích bài viết', 'Lỗi máy chủ');
});

test.each([
  {
    name: 'with a bio',
    bio: 'Yêu thích phát triển ứng dụng.',
    expected: 'Yêu thích phát triển ứng dụng.',
  },
  { name: 'without a bio', bio: null, expected: 'Chưa có thông tin' },
  { name: 'with whitespace only', bio: '   ', expected: 'Chưa có thông tin' },
])('opens the public profile $name', async ({ bio, expected }) => {
  const originalPublicAdapter = publicClient.defaults.adapter;
  const authorRequests = jest.fn();
  const article = post(7, { user_id: '43', author_name: 'YoungTruong' });
  publicClient.defaults.adapter = async config => {
    authorRequests(config.url, config.headers.has('Authorization'));
    return {
      config,
      headers: {},
      status: 200,
      statusText: 'OK',
      data: {
        user: {
          id: 43,
          name: 'YoungTruong',
          bio,
          email: 'private@example.com',
        },
      },
    };
  };

  try {
    const app = await signInAs('user', config => {
      if (config.url === '/posts') {
        return { data: { posts: [article], total: 1 } };
      }
      if (config.url === '/posts/bai-7') {
        return { data: { post: article } };
      }
      return undefined;
    });

    await pressLabel(app, 'Bài 7');
    await pressLabel(app, 'Xem hồ sơ YoungTruong');
    expect(authorRequests).toHaveBeenCalledWith('/users/43', false);
    expect(
      app.root.findAll(
        node =>
          node.props.accessibilityRole === 'header' &&
          node.props.accessibilityLabel === 'Hồ sơ tác giả YoungTruong',
      ).length,
    ).toBeGreaterThan(0);
    expect(texts(app)).toContain('Giới thiệu');
    expect(texts(app)).toContain(expected);
    expect(texts(app)).not.toContain('private@example.com');
  } finally {
    publicClient.defaults.adapter = originalPublicAdapter;
  }
});

test('guests read posts without a token and sign in only to like', async () => {
  const originalPublicAdapter = publicClient.defaults.adapter;
  const requests: string[] = [];
  publicClient.defaults.adapter = async config => {
    requests.push(
      `${config.method?.toUpperCase()} ${config.url}` +
        (config.headers.has('Authorization') ? ' +auth' : ''),
    );
    const data =
      config.url === '/posts'
        ? { posts: [post(5)], total: 1 }
        : config.url === '/posts/bai-5'
        ? { post: post(5) }
        : config.url === '/categories'
        ? { categories: [] }
        : { comments: [], total: 0 };
    return { data, config, headers: {}, status: 200, statusText: 'OK' };
  };
  try {
    let app!: Renderer;
    await ReactTestRenderer.act(async () => {
      app = ReactTestRenderer.create(<App />);
      mounted = app;
    });
    await ReactTestRenderer.act(async () =>
      app.root.findByType(StartupIntro).props.onFinish(),
    );

    await pressLabel(app, 'Bài 5');
    expect(likeHint(app)).toBe('2 lượt thích');
    expect(requests).toContain('GET /posts/bai-5');
    expect(requests.some(request => request.endsWith('+auth'))).toBe(false);

    await pressLabel(app, 'Thích');
    expect(texts(app)).toContain('Đăng nhập để thích bài viết.');
    expect(requests.some(request => request.startsWith('POST'))).toBe(false);

    // Closing the sheet returns to the post, still unliked.
    await pressLabel(app, 'Đóng');
    expect(likeHint(app)).toBe('2 lượt thích');
    expect(texts(app)).not.toContain('Đăng nhập để thích bài viết.');
  } finally {
    publicClient.defaults.adapter = originalPublicAdapter;
  }
});

test('categories without an approved post stay hidden from the Home chips', async () => {
  const app = await signInAs('user', config =>
    config.url === '/categories'
      ? {
          data: {
            categories: [
              {
                id: 1,
                name: 'Lập trình',
                slug: 'lap-trinh',
                description: null,
                post_count: 2,
              },
              {
                id: 2,
                name: 'Danh mục rác',
                slug: 'danh-muc-rac',
                description: null,
                post_count: 0,
              },
            ],
          },
        }
      : undefined,
  );
  expect(texts(app)).toContain('Lập trình');
  expect(texts(app)).not.toContain('Danh mục rác');
});

test('like from the feed row: optimistic, one request, rolled back on error', async () => {
  let fail = false;
  let likes = 0;
  const app = await signInAs('user', config => {
    if (config.method === 'get' && config.url === '/posts') {
      return {
        data: {
          posts: [post(9, { excerpt: '# Tiêu đề\n\nĐoạn **đậm** và `code`.' })],
          total: 1,
        },
      };
    }
    if (config.method === 'post' && config.url === '/posts/9/like') {
      likes += 1;
      return fail
        ? { status: 500, data: { message: 'Lỗi máy chủ' } }
        : { data: { liked: true, likes_count: 3 } };
    }
    return undefined;
  });

  // The excerpt is shown as plain text, without Markdown markers.
  expect(texts(app)).toContain('Tiêu đề Đoạn đậm và code.');

  await pressLabel(app, 'Thích, 2 lượt');
  expect(likes).toBe(1);
  expect(texts(app)).toContain('3');
  expect(calls.filter(call => call === 'POST /posts/9/like')).toHaveLength(1);

  fail = true;
  const alert = jest.spyOn(require('react-native').Alert, 'alert');
  await pressLabel(app, 'Thích, 3 lượt');
  expect(likes).toBe(2);
  expect(alert).toHaveBeenCalledWith('Không thể thích bài viết', 'Lỗi máy chủ');
  // Rolled back to the liked state the server confirmed.
  expect(
    app.root.findAll(node => node.props.accessibilityLabel === 'Thích, 3 lượt')
      .length,
  ).toBeGreaterThan(0);
});

test('guests liking from the feed get the sign-in sheet and no request', async () => {
  const originalPublicAdapter = publicClient.defaults.adapter;
  const requests: string[] = [];
  publicClient.defaults.adapter = async config => {
    requests.push(`${config.method?.toUpperCase()} ${config.url}`);
    const data =
      config.url === '/posts'
        ? { posts: [post(5)], total: 1 }
        : config.url === '/categories'
        ? { categories: [] }
        : {};
    return { data, config, headers: {}, status: 200, statusText: 'OK' };
  };
  try {
    let app!: Renderer;
    await ReactTestRenderer.act(async () => {
      app = ReactTestRenderer.create(<App />);
      mounted = app;
    });
    await ReactTestRenderer.act(async () =>
      app.root.findByType(StartupIntro).props.onFinish(),
    );
    await pressLabel(app, 'Thích, 2 lượt');
    expect(texts(app)).toContain('Đăng nhập để thích bài viết.');
    expect(requests.some(request => request.startsWith('POST'))).toBe(false);
  } finally {
    publicClient.defaults.adapter = originalPublicAdapter;
  }
});

test.each([undefined, 2])(
  'feed hides the like button without a viewer state (total=%s)',
  async likesCount => {
    const bare = { ...post(11), likes_count: likesCount, is_liked: undefined };
    const app = await signInAs('user', config =>
      config.method === 'get' && config.url === '/posts'
        ? { data: { posts: [bare], total: 1 } }
        : undefined,
    );
    expect(texts(app)).toContain('Bài 11');
    expect(
      app.root.findAll(
        node =>
          typeof node.props.accessibilityLabel === 'string' &&
          node.props.accessibilityLabel.startsWith('Thích,'),
      ),
    ).toHaveLength(0);
    expect(calls.some(call => call.startsWith('POST'))).toBe(false);
  },
);

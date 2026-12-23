/**
 * @format
 */

import React from 'react';
import { Text } from 'react-native';
import * as Keychain from 'react-native-keychain';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import {
  INTRO_DURATION_MS,
  StartupIntro,
} from '../src/components/StartupIntro';
import { apiClient, endSession, publicClient } from '../src/api/client';

const textOf = (app: ReactTestRenderer.ReactTestInstance) =>
  app.findAllByType(Text).map(node => node.props.children);
let mounted: ReactTestRenderer.ReactTestRenderer | undefined;

async function renderApp(showIntro = false) {
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
    mounted = app;
  });
  if (!showIntro) {
    await ReactTestRenderer.act(async () =>
      app.root.findByType(StartupIntro).props.onFinish(),
    );
  }
  return app;
}

async function pressTab(
  app: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  // Nút tab của bottom-tabs có nhãn dạng "Cá nhân, tab, 5 of 5".
  const tab = app.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      typeof node.props.accessibilityLabel === 'string' &&
      node.props.accessibilityLabel.startsWith(`${label}, tab`),
  )[0];
  expect(tab).toBeDefined();
  await ReactTestRenderer.act(async () => tab.props.onPress());
}

// Guests read through publicClient: answer with an empty feed, never the network.
const originalPublicAdapter = publicClient.defaults.adapter;
beforeEach(() => {
  publicClient.defaults.adapter = async config => ({
    data:
      config.url === '/categories'
        ? { categories: [] }
        : { posts: [], total: 0, page: 1, limit: 10 },
    config,
    headers: {},
    status: 200,
    statusText: 'OK',
  });
});

afterEach(async () => {
  publicClient.defaults.adapter = originalPublicAdapter;
  await ReactTestRenderer.act(async () => mounted?.unmount());
  mounted = undefined;
  await endSession();
});

test('guests open on the home feed and sign in only when needed', async () => {
  const app = await renderApp();
  const home = textOf(app.root);
  expect(home).toContain('Trang chủ');
  expect(home).toContain('Chưa có bài viết nào');
  expect(home).not.toContain('Quên mật khẩu?');
  expect(home).not.toContain('Kiểm duyệt');

  // Account tabs explain why an account is needed instead of failing.
  await pressTab(app, 'Cá nhân');
  expect(textOf(app.root)).toContain('Bạn đang xem với tư cách khách');

  const signIn = app.root.findAll(
    node =>
      node.props.accessibilityLabel === 'Đăng nhập' &&
      typeof node.props.onPress === 'function',
  )[0];
  await ReactTestRenderer.act(async () => signIn.props.onPress());
  const login = textOf(app.root);
  expect(login).toContain('Quên mật khẩu?');
  expect(login).toContain('Tạo tài khoản mới');
  // The sign-in sheet can be closed to keep browsing.
  expect(
    app.root.findAll(node => node.props.accessibilityLabel === 'Đóng').length,
  ).toBeGreaterThan(0);
});

test('opens the app on its own when the intro ends', async () => {
  jest.useFakeTimers();
  try {
    const app = await renderApp(true);
    expect(textOf(app.root)).toContain('AppBlog');
    expect(textOf(app.root)).not.toContain('Trang chủ');
    await ReactTestRenderer.act(async () => {
      jest.advanceTimersByTime(INTRO_DURATION_MS);
    });
    expect(textOf(app.root)).toContain('Trang chủ');
  } finally {
    jest.useRealTimers();
  }
});

test.each(['user', 'admin'] as const)(
  'opens the screens appropriate for the %s role',
  async role => {
    jest.mocked(Keychain.getGenericPassword).mockResolvedValueOnce({
      username: 'session',
      password: JSON.stringify({
        accessToken: 'test-access',
        refreshToken: 'test-refresh',
      }),
      service: 'com.appblog.session.production',
      storage: 'keychain',
    });
    apiClient.defaults.adapter = async config => {
      const data =
        config.url === '/posts' || config.url === '/admin/posts'
          ? { posts: [], total: 0, page: 1, limit: 10 }
          : config.url === '/categories'
          ? { categories: [] }
          : config.url === '/auth/me'
          ? {
              user: {
                id: 1,
                name: 'Người dùng mẫu',
                email: 'test@example.com',
                role,
              },
            }
          : {
              stats: {
                total_users: '12',
                total_posts: 10,
                total_comments: 9,
                pending_posts: 2,
                pending_reports: 1,
              },
            };
      return { data, config, headers: {}, status: 200, statusText: 'OK' };
    };

    const app = await renderApp();
    if (role === 'admin') {
      // Admin accounts get four tabs and open on the moderation queue.
      const visible = textOf(app.root);
      expect(visible).toContain('Kiểm duyệt');
      for (const section of ['Bài viết', 'Báo cáo', 'Bình luận']) {
        expect(visible).toContain(section);
      }
      for (const tab of ['Kiểm duyệt', 'Tổng quan', 'Người dùng', 'Cá nhân']) {
        expect(visible).toContain(tab);
      }
      // Pending posts (2) + pending reports (1) on the tab badge.
      expect(
        app.root.findAll(
          node =>
            typeof node.props.accessibilityLabel === 'string' &&
            node.props.accessibilityLabel.startsWith(
              'Kiểm duyệt, 3 mục chờ xử lý',
            ),
        ).length,
      ).toBeGreaterThan(0);
      expect(visible).not.toContain('Trang chủ');
      expect(visible).not.toContain('Viết bài');

      await pressTab(app, 'Tổng quan');
      const overview = textOf(app.root);
      expect(overview).toContain('Cần xử lý');
      expect(overview).toContain('Bài chờ duyệt');
      expect(overview).toContain('12');

      await pressTab(app, 'Cá nhân');
      const profile = textOf(app.root);
      expect(profile).toContain('Người dùng mẫu');
      expect(profile).toContain('Quản trị viên');
      expect(profile).toContain('Đổi mật khẩu');
      expect(profile).toContain('Đăng xuất');
      expect(profile).toContain('Xem blog như người đọc');
      expect(profile).not.toContain('Bài viết của tôi');
    } else {
      expect(textOf(app.root)).toContain('Trang chủ');
      expect(textOf(app.root)).toContain('Chưa có bài viết nào');
      await pressTab(app, 'Cá nhân');
      expect(textOf(app.root)).toContain('Người dùng mẫu');
      expect(textOf(app.root)).toContain('Đăng xuất');
      expect(textOf(app.root)).not.toContain('Kiểm duyệt');
    }
  },
);

/**
 * @format
 */

import React from 'react';
import { Text } from 'react-native';
import * as Keychain from 'react-native-keychain';
import ReactTestRenderer from 'react-test-renderer';
import Video from 'react-native-video';
import App from '../App';
import { apiClient, endSession } from '../src/api/client';
import { MenuRow } from '../src/components/MenuRow';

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
      app.root.findByType(Video).props.onEnd(),
    );
  }
  return app;
}

async function press(app: ReactTestRenderer.ReactTestRenderer, label: string) {
  const button = app.root
    .findAllByType(MenuRow)
    .find(node => node.props.title === label);
  expect(button).toBeDefined();
  await ReactTestRenderer.act(async () => button?.props.onPress());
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

afterEach(async () => {
  await ReactTestRenderer.act(async () => mounted?.unmount());
  mounted = undefined;
  await endSession();
});

test('shows the login form without a saved session', async () => {
  const app = await renderApp();
  const visibleText = textOf(app.root);
  expect(visibleText).toContain('Đăng nhập');
  expect(visibleText).toContain('Tạo tài khoản');
  expect(visibleText).not.toContain('Bảng quản trị');
});

test.each(['onEnd', 'onError'] as const)(
  'opens the app after the startup video fires %s',
  async event => {
    const app = await renderApp(true);
    expect(textOf(app.root)).not.toContain('Bỏ qua');
    expect(textOf(app.root)).not.toContain('Đăng nhập');
    await ReactTestRenderer.act(async () =>
      app.root.findByType(Video).props[event](),
    );
    expect(textOf(app.root)).toContain('Đăng nhập');
  },
);

test.each(['user', 'admin'] as const)(
  'opens the profile with navigation appropriate for the %s role',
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
        config.url === '/posts'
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
    expect(textOf(app.root)).toContain('Trang chủ');
    expect(textOf(app.root)).toContain('Chưa có bài viết nào');
    await pressTab(app, 'Cá nhân');
    expect(textOf(app.root)).toContain('Người dùng mẫu');

    if (role === 'admin') {
      await press(app, 'Bảng quản trị');
      expect(textOf(app.root)).toContain('Tổng người dùng');
      expect(textOf(app.root)).toContain('12');
    } else {
      expect(textOf(app.root)).not.toContain('Bảng quản trị');
    }
  },
);

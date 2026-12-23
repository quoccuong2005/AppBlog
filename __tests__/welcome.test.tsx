/**
 * @format
 */

import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { StartupIntro } from '../src/components/StartupIntro';
import { endSession, publicClient } from '../src/api/client';
import { hasSeenWelcome, markWelcomeSeen } from '../src/storage/firstRun';

const textOf = (app: ReactTestRenderer.ReactTestInstance) =>
  app.findAllByType(Text).map(node => node.props.children);
let mounted: ReactTestRenderer.ReactTestRenderer | undefined;

async function renderApp() {
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
    mounted = app;
  });
  await ReactTestRenderer.act(async () =>
    app.root.findByType(StartupIntro).props.onFinish(),
  );
  return app;
}

async function press(app: ReactTestRenderer.ReactTestRenderer, label: string) {
  const target = app.root.findAll(
    node =>
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  )[0];
  expect(target).toBeDefined();
  await ReactTestRenderer.act(async () => target.props.onPress());
}

const originalPublicAdapter = publicClient.defaults.adapter;
beforeEach(() => {
  jest.mocked(markWelcomeSeen).mockClear();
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

test('first launch: three intro steps, then the start screen, then browse as a guest', async () => {
  jest.mocked(hasSeenWelcome).mockResolvedValueOnce(false);
  const app = await renderApp();

  expect(textOf(app.root)).toContain('Đọc theo chuyên mục');
  expect(textOf(app.root)).not.toContain('Trang chủ');

  await press(app, 'Tiếp tục');
  await press(app, 'Tiếp tục');
  await press(app, 'Bắt đầu');

  const start = textOf(app.root);
  expect(start).toContain('Blog của cộng đồng, do cộng đồng viết.');
  expect(start).toContain('Tạo tài khoản mới');

  await press(app, 'Xem bài viết trước');
  expect(textOf(app.root)).toContain('Trang chủ');
  expect(markWelcomeSeen).toHaveBeenCalled();
});

test('first launch: skip the intro and open sign-in from the start screen', async () => {
  jest.mocked(hasSeenWelcome).mockResolvedValueOnce(false);
  const app = await renderApp();

  await press(app, 'Bỏ qua');
  await press(app, 'Đăng nhập');

  expect(textOf(app.root)).toContain('Quên mật khẩu?');
  expect(markWelcomeSeen).toHaveBeenCalled();
});

test('returning users go straight to the home feed', async () => {
  const app = await renderApp();
  const home = textOf(app.root);
  expect(home).toContain('Trang chủ');
  expect(home).not.toContain('Đọc theo chuyên mục');
  expect(markWelcomeSeen).not.toHaveBeenCalled();
});

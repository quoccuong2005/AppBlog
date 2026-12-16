import React from 'react';
import { AppState, FlatList, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { apiClient, endSession, startSession } from '../src/api/client';
import { TextButton } from '../src/components/ui';
import { RootNavigator } from '../src/navigation/RootNavigator';

jest.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    state: { status: 'signedIn', user: { id: 1, role: 'user', name: 'Test' } },
  }),
}));

jest.mock('react-native-render-html', () => 'RenderHtml');

test('shows new notifications on the tab and clears the badge after reading', async () => {
  const originalAdapter = apiClient.defaults.adapter;
  const readNotifications = jest.fn();
  let mounted: ReactTestRenderer.ReactTestRenderer | undefined;
  let notifications = Array.from({ length: 21 }, (_, index) => ({
    id: index + 1,
    title: `Thông báo ${index + 1}`,
    message: 'Bài viết đã được duyệt',
    is_read: index !== 20,
  }));

  jest.useFakeTimers();
  apiClient.defaults.adapter = async config => {
    let data: unknown = { posts: [], total: 0, categories: [] };
    if (config.url === '/notifications') {
      const { page, limit } = config.params;
      readNotifications();
      data = {
        notifications: notifications.slice((page - 1) * limit, page * limit),
        total: notifications.length,
      };
    }
    if (config.url === '/notifications/read-all') {
      notifications = notifications.map(item => ({ ...item, is_read: true }));
    }
    return { data, config, headers: {}, status: 200, statusText: 'OK' };
  };

  try {
    await startSession({ accessToken: 'test-access', refreshToken: 'test-refresh' });
    await ReactTestRenderer.act(async () => {
      mounted = ReactTestRenderer.create(<RootNavigator />);
    });
    const app = mounted!;
    const appStateListener = jest.mocked(AppState.addEventListener).mock
      .lastCall?.[1];
    const unreadTab = (count: number) =>
      app.root.findAll(
        node =>
          (node.props['aria-label'] ?? node.props.accessibilityLabel) ===
            `Thông báo, ${count} chưa đọc` &&
          typeof node.props.onPress === 'function',
      )[0];

    await ReactTestRenderer.act(async () => appStateListener?.('active'));
    expect(unreadTab(1)).toBeDefined();

    notifications.unshift({
      id: 22,
      title: 'Thông báo mới',
      message: 'Bài viết mới đã được duyệt',
      is_read: false,
    });
    await ReactTestRenderer.act(async () => {
      await jest.advanceTimersByTimeAsync(30_000);
    });
    const tab = unreadTab(2);
    expect(tab).toBeDefined();
    await ReactTestRenderer.act(async () => tab.props.onPress());
    const readAll = app.root
      .findAllByType(TextButton)
      .find(node => node.props.label === 'Đọc tất cả');
    expect(readAll).toBeDefined();
    await ReactTestRenderer.act(async () => readAll?.props.onPress());
    expect(unreadTab(2)).toBeUndefined();

    await ReactTestRenderer.act(async () => appStateListener?.('background'));
    const requestsBeforePause = readNotifications.mock.calls.length;
    await ReactTestRenderer.act(async () => {
      await jest.advanceTimersByTimeAsync(30_000);
    });
    expect(readNotifications).toHaveBeenCalledTimes(requestsBeforePause);
  } finally {
    await ReactTestRenderer.act(async () => mounted?.unmount());
    apiClient.defaults.adapter = originalAdapter;
    await endSession();
    jest.useRealTimers();
  }
});

test.each([true, false])(
  'opens the referenced post from an approval notification with is_read=%s',
  async isRead => {
    const originalAdapter = apiClient.defaults.adapter;
    const readNotification = jest.fn();
    const openPost = jest.fn();
    const approvedPost = {
      id: 42,
      slug: 'backend-42',
      title: 'Backend',
      content: '<p>Nội dung đã duyệt</p>',
      category_id: 1,
      thumbnail: null,
      reject_reason: null,
      status: 'approved',
      created_at: '2026-12-16T10:48:00Z',
    };
    let mounted: ReactTestRenderer.ReactTestRenderer | undefined;

    apiClient.defaults.adapter = async config => {
      let data: unknown = { categories: [], posts: [], total: 0 };
      if (config.url === '/notifications') {
        data = {
          notifications: [
            {
              id: 5,
              type: 'post_approved',
              ref_id: '42',
              is_read: isRead,
              message: 'Bài viết "Backend" của bạn đã được duyệt',
            },
          ],
          total: 1,
        };
      } else if (config.url === '/users/me/posts/42') {
        data = { post: { ...approvedPost, slug: undefined } };
      } else if (config.url === '/posts' && config.params?.search === 'Backend') {
        const entry =
          config.params.page === 1
            ? { ...approvedPost, id: 41, slug: 'backend-41' }
            : approvedPost;
        data = { posts: [entry], total: 2, limit: 1 };
      } else if (config.url === '/posts/backend-42') {
        openPost();
        data = { post: approvedPost };
      } else if (config.url === '/notifications/5/read') {
        readNotification();
      }
      return { data, config, headers: {}, status: 200, statusText: 'OK' };
    };

    try {
      await startSession({
        accessToken: 'test-access',
        refreshToken: 'test-refresh',
      });
      await ReactTestRenderer.act(async () => {
        mounted = ReactTestRenderer.create(<RootNavigator />);
      });
      const app = mounted!;
      const tab = app.root.findAll(node => {
        const label = node.props['aria-label'] ?? node.props.accessibilityLabel;
        return (
          typeof label === 'string' &&
          label.startsWith('Thông báo') &&
          typeof node.props.onPress === 'function'
        );
      })[0];
      await ReactTestRenderer.act(async () => tab.props.onPress());
      const list = app.root
        .findAllByType(FlatList)
        .find(node => node.props.data?.[0]?.type === 'post_approved');
      expect(list).toBeDefined();
      const item = list?.props.renderItem({ item: list.props.data[0] });
      expect(item?.props.accessibilityHint).toBe('Mở bài viết');
      expect(item?.props.disabled).toBe(false);
      await ReactTestRenderer.act(async () => item?.props.onPress());
      expect(openPost).toHaveBeenCalledTimes(1);
      expect(app.root.findAllByType(Text).map(node => node.props.children))
        .toContain('Backend');
      expect(readNotification).toHaveBeenCalledTimes(isRead ? 0 : 1);
    } finally {
      await ReactTestRenderer.act(async () => mounted?.unmount());
      apiClient.defaults.adapter = originalAdapter;
      await endSession();
    }
  },
);

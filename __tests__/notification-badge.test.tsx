import React from 'react';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { AppState, FlatList, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { apiClient, endSession, publicClient, startSession } from '../src/api/client';
import { TextButton } from '../src/components/ui';
import { RootNavigator } from '../src/navigation/RootNavigator';

jest.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    state: { status: 'signedIn', user: { id: 1, role: 'user', name: 'Test' } },
  }),
}));

jest.mock('react-native-render-html', () => 'RenderHtml');
jest.mock('../src/hooks/useCommentSocket', () => ({ useCommentSocket: () => 'idle' }));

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

function reply(config: InternalAxiosRequestConfig, data: unknown, status = 200) {
  return { config, data, headers: {}, status, statusText: status === 200 ? 'OK' : 'Not Found' };
}

async function openFromNotifications(
  fetch: NonNullable<typeof apiClient.defaults.adapter>,
  hint: string,
  verify: (app: ReactTestRenderer.ReactTestRenderer) => void,
) {
  const originalAdapter = apiClient.defaults.adapter;
  const originalPublicAdapter = publicClient.defaults.adapter;
  let app: ReactTestRenderer.ReactTestRenderer | undefined;
  apiClient.defaults.adapter = fetch;
  publicClient.defaults.adapter = fetch;
  try {
    await startSession({ accessToken: 'test-access', refreshToken: 'test-refresh' });
    await ReactTestRenderer.act(async () => {
      app = ReactTestRenderer.create(<RootNavigator />);
    });
    const tab = app!.root.findAll(node => {
      const label = node.props['aria-label'] ?? node.props.accessibilityLabel;
      return typeof label === 'string' && label.startsWith('Thông báo') &&
        typeof node.props.onPress === 'function';
    })[0];
    await ReactTestRenderer.act(async () => tab.props.onPress());
    const list = app!.root.findAllByType(FlatList).find(
      view => view.props.data?.some((item: { id: number }) => item.id === 51),
    );
    const row = list?.props.renderItem({ item: list.props.data[0] });
    expect(row?.props.accessibilityHint).toBe(hint);
    expect(row?.props.disabled).toBe(false);
    await ReactTestRenderer.act(async () => row?.props.onPress());
    verify(app!);
  } finally {
    await ReactTestRenderer.act(async () => app?.unmount());
    apiClient.defaults.adapter = originalAdapter;
    publicClient.defaults.adapter = originalPublicAdapter;
    await endSession();
  }
}

test('a read reply notification focuses its nested comment outside the first page', async () => {
  const loadThread = jest.fn();
  const readNotification = jest.fn();
  await openFromNotifications(async config => {
    if (config.url === '/notifications') {
      return reply(config, { notifications: [{
        id: 51, type: 'new_comment', ref_id: 99, is_read: true, message: 'Có bình luận mới',
      }], unread_count: 0 });
    }
    if (config.url === '/notifications/51/target') {
      return reply(config, { target: { kind: 'comment', slug: 'reply-post', comment_id: 99 } });
    }
    if (config.url === '/posts/reply-post') {
      return reply(config, { post: { id: 42, slug: 'reply-post', title: 'Bài có trả lời', content: 'Nội dung', status: 'approved' } });
    }
    if (config.url === '/posts/42/comments') {
      loadThread(config.params);
      return reply(config, {
        comments: [{ id: 1, content: 'Bình luận trang đầu' }],
        focused_thread: {
          id: 98, content: 'Bình luận cha',
          replies: [{ id: 99, parent_id: 98, content: 'Trả lời từ thông báo' }],
        },
        total: 21,
        page: 1,
      });
    }
    if (config.url === '/notifications/51/read') readNotification();
    return reply(config, { posts: [], categories: [], total: 0 });
  }, 'Mở bình luận', app => {
    const texts = app.root.findAllByType(Text).map(node => node.props.children);
    expect(texts).toContain('Bình luận từ thông báo');
    expect(texts).toContain('Trả lời từ thông báo');
    expect(texts).toContain('Bình luận trang đầu');
    expect(loadThread).toHaveBeenCalledWith({ page: 1, limit: 20, focus_comment_id: 99 });
    expect(readNotification).not.toHaveBeenCalled();
  });
});

test.each([true, false])('opens a report result with target details available=%s', async available => {
  const readNotification = jest.fn();
  await openFromNotifications(async config => {
    if (config.url === '/notifications') {
      return reply(config, { notifications: [{
        id: 51, type: 'report_resolved', ref_id: '18', is_read: false,
        message: 'Quản trị viên đã xử lý báo cáo của bạn.',
      }], unread_count: 1 });
    }
    if (config.url === '/notifications/51/target') {
      if (!available) {
        throw new AxiosError('Not Found', undefined, config, undefined, reply(config, {}, 404));
      }
      return reply(config, {
        target: { kind: 'report', report_id: 18, status: 'resolved', target_type: 'comment', reason: 'Nội dung spam' },
      });
    }
    if (config.url === '/notifications/51/read') readNotification();
    return reply(config, { posts: [], categories: [], total: 0 });
  }, 'Mở kết quả báo cáo', app => {
    const texts = app.root.findAllByType(Text).map(node => node.props.children).flat().join(' ');
    expect(texts).toContain('Báo cáo #18');
    expect(texts).toContain(available ? 'Nội dung spam' : 'Quản trị viên đã xử lý báo cáo của bạn.');
    expect(readNotification).toHaveBeenCalledTimes(1);
  });
});

import React from 'react';
import { ActivityIndicator, FlatList, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ReactTestRenderer from 'react-test-renderer';
import { categoryApi } from '../src/api/category.api';
import { postApi } from '../src/api/post.api';
import type { Category, Post } from '../src/api/content.models';
import type { Page } from '../src/api/models';
import { Button } from '../src/components/ui';
import { ComposeField, SubmitAction } from '../src/components/PostForm';
import type { RootStackParams } from '../src/navigation/types';
import { CreatePostScreen } from '../src/screens/CreatePostScreen';
import { EditPostScreen } from '../src/screens/EditPostScreen';
import { MyPostsScreen } from '../src/screens/MyPostsScreen';

// Compose screens show the writer's name; in the app they sit under AuthProvider.
jest.mock('../src/auth/AuthContext', () => ({
  ...jest.requireActual('../src/auth/AuthContext'),
  useAuth: () => ({
    state: {
      status: 'signedIn',
      user: { id: 1, name: 'Tác giả', email: '', role: 'user', avatar: null, bio: null },
    },
  }),
}));


const Stack = createNativeStackNavigator<RootStackParams>();

const tech: Category = {
  id: 1,
  name: 'Technology',
  slug: 'technology',
  description: null,
  post_count: 4,
};

const pendingPost: Post = {
  id: 2,
  title: 'Bài chờ duyệt',
  content: 'Nội dung chờ duyệt',
  category_id: 1,
  thumbnail: null,
  status: 'pending',
  author_id: 1,
  reject_reason: null,
  comment_locked: false,
  created_at: '2026-01-02T00:00:00.000Z',
  updated_at: '2026-01-02T00:00:00.000Z',
};

const rejectedPost: Post = {
  id: 3,
  title: 'Bài bị từ chối',
  content: 'Nội dung cũ',
  category_id: 1,
  thumbnail: 'https://example.com/thumb.jpg',
  status: 'rejected',
  author_id: 1,
  reject_reason: 'Thiếu ví dụ cụ thể',
  comment_locked: false,
  created_at: '2026-01-03T00:00:00.000Z',
  updated_at: '2026-01-03T00:00:00.000Z',
};

const approvedPost: Post = {
  ...pendingPost,
  id: 1,
  title: 'Bài đã duyệt',
  status: 'approved',
};

const hiddenPost: Post = {
  ...pendingPost,
  id: 4,
  title: 'Bài đã ẩn',
  status: 'hidden',
};

function makePage(items: Post[], hasNext = false): Page<Post> {
  return { items, hasNext };
}

let tree: ReactTestRenderer.ReactTestRenderer;

function text() {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join(' ');
}

async function renderMyPosts() {
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="MyPosts"
          screenOptions={{ headerShown: false }}
        >
          <Stack.Screen name="MyPosts" component={MyPostsScreen} />
          <Stack.Screen name="EditPost" component={EditPostScreen} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
}

beforeEach(() => {
  jest.spyOn(categoryApi, 'list').mockResolvedValue([tech]);
});

afterEach(async () => {
  if (tree) {
    await ReactTestRenderer.act(async () => tree.unmount());
  }
  jest.restoreAllMocks();
});

test('loads and renders my posts with category, status, reject reason and edit permissions', async () => {
  jest
    .spyOn(postApi, 'myPosts')
    .mockResolvedValue(
      makePage([pendingPost, rejectedPost, approvedPost, hiddenPost]),
    );
  await renderMyPosts();

  expect(postApi.myPosts).toHaveBeenCalledWith(
    1,
    20,
    undefined,
    expect.any(AbortSignal),
  );
  const content = text();
  expect(content).toContain('Bài chờ duyệt');
  expect(content).toContain('Bài bị từ chối');
  expect(content).toContain('Thiếu ví dụ cụ thể');
  expect(content).toContain('Bài đã duyệt');
  expect(content).toContain('Bài đã ẩn');
  expect(content).toContain('Technology');

  const editButtons = tree.root.findAll(
    node =>
      node.props.accessibilityLabel === 'Chỉnh sửa' &&
      typeof node.props.onPress === 'function',
  );
  expect(editButtons).toHaveLength(2);
});

test('shows loading, error with retry, and empty state', async () => {
  let resolveFirst!: (value: Page<Post>) => void;
  const spy = jest
    .spyOn(postApi, 'myPosts')
    .mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveFirst = resolve;
        }),
    )
    .mockRejectedValueOnce(new Error('Mất kết nối'))
    .mockResolvedValueOnce(makePage([]));

  await renderMyPosts();
  // Initial load shows the post skeleton (announced as busy), not a spinner.
  expect(
    tree.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Đang tải bài viết' &&
        node.props.accessibilityState?.busy === true,
    ).length,
  ).toBeGreaterThan(0);
  await ReactTestRenderer.act(async () => resolveFirst(makePage([pendingPost])));

  const filterRejected = tree.root.findAllByProps({
    accessibilityLabel: 'Lọc Bị từ chối',
  })[0];
  await ReactTestRenderer.act(async () => filterRejected.props.onPress());
  expect(text()).toContain('Mất kết nối');

  const retryButton = tree.root
    .findAllByType(Button)
    .find(node => node.props.label === 'Thử lại')!;
  await ReactTestRenderer.act(async () => retryButton.props.onPress());
  expect(spy).toHaveBeenCalledTimes(3);
  expect(text()).toContain('Chưa có bài viết');
});

test('filters all four statuses and aborts previous request on rapid filter change', async () => {
  const signals: AbortSignal[] = [];
  const spy = jest
    .spyOn(postApi, 'myPosts')
    .mockImplementation((_page, _limit, status, signal) => {
      if (signal) {
        signals.push(signal);
      }
      if (status === 'pending') {
        return new Promise(() => {});
      }
      return Promise.resolve(makePage([]));
    });

  await renderMyPosts();

  for (const [label, status] of [
    ['Chờ duyệt', 'pending'],
    ['Đã duyệt', 'approved'],
    ['Bị từ chối', 'rejected'],
    ['Đã ẩn', 'hidden'],
  ] as const) {
    const chip = tree.root.findAllByProps({
      accessibilityLabel: `Lọc ${label}`,
    })[0];
    await ReactTestRenderer.act(async () => chip.props.onPress());
    expect(spy).toHaveBeenLastCalledWith(
      1,
      20,
      status,
      expect.any(AbortSignal),
    );
  }
  expect(signals[1].aborted).toBe(true);
});

test('supports pagination without duplicate items and pull-to-refresh', async () => {
  const spy = jest
    .spyOn(postApi, 'myPosts')
    .mockResolvedValueOnce(makePage([pendingPost], true))
    .mockResolvedValueOnce(makePage([pendingPost, rejectedPost], false))
    .mockResolvedValueOnce(makePage([approvedPost], false));

  await renderMyPosts();
  const flatList = tree.root.findByType(FlatList);

  await ReactTestRenderer.act(async () => flatList.props.onEndReached());
  expect(spy).toHaveBeenNthCalledWith(
    2,
    2,
    20,
    undefined,
    expect.any(AbortSignal),
  );
  const titlesAfterMore = tree.root
    .findAllByType(Text)
    .filter(node => node.props.children === 'Bài chờ duyệt');
  expect(titlesAfterMore).toHaveLength(1);
  expect(text()).toContain('Bài bị từ chối');

  await ReactTestRenderer.act(async () =>
    flatList.props.refreshControl.props.onRefresh(),
  );
  expect(spy).toHaveBeenNthCalledWith(
    3,
    1,
    20,
    undefined,
    expect.any(AbortSignal),
  );
  expect(text()).toContain('Bài đã duyệt');
});

test('navigates to EditPost, submits rejected post, returns and refreshes list as pending', async () => {
  const updatedPost: Post = {
    ...rejectedPost,
    content: 'Nội dung đã sửa',
    status: 'pending',
    reject_reason: null,
  };
  jest
    .spyOn(postApi, 'myPosts')
    .mockResolvedValueOnce(makePage([rejectedPost]))
    .mockResolvedValueOnce(makePage([updatedPost]));
  jest.spyOn(postApi, 'update').mockResolvedValueOnce(updatedPost);

  await renderMyPosts();
  const editButton = tree.root.findAll(
    node =>
      node.props.accessibilityLabel === 'Chỉnh sửa' &&
      typeof node.props.onPress === 'function',
  )[0]!;
  await ReactTestRenderer.act(async () => editButton.props.onPress());

  expect(text()).toContain('Sửa bài');
  const contentField = tree.root
    .findAllByType(ComposeField)
    .find(node => node.props.label === 'Nội dung bài viết *')!;
  await ReactTestRenderer.act(async () =>
    contentField.props.onChangeText('Nội dung đã sửa'),
  );
  const saveButton = tree.root
    .findAllByType(SubmitAction)
    .find(node => node.props.label === 'Lưu thay đổi')!;
  await ReactTestRenderer.act(async () => saveButton.props.onPress());

  expect(postApi.update).toHaveBeenCalledWith(3, {
    content: 'Nội dung đã sửa',
  });
  expect(postApi.myPosts).toHaveBeenCalledTimes(2);
  expect(text()).toContain('Chờ duyệt');
  expect(text()).not.toContain('Thiếu ví dụ cụ thể');
});

test('creates post and navigates to MyPosts showing the new pending post', async () => {
  const created: Post = {
    ...pendingPost,
    id: 20,
    title: 'Bài mới từ Create',
  };
  jest.spyOn(postApi, 'create').mockResolvedValueOnce(created);
  jest
    .spyOn(postApi, 'myPosts')
    .mockResolvedValueOnce(makePage([created]));

  const FlowStack = createNativeStackNavigator();
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer>
        <FlowStack.Navigator
          initialRouteName="Create"
          screenOptions={{ headerShown: false }}
        >
          <FlowStack.Screen name="Create" component={CreatePostScreen} />
          <FlowStack.Screen name="MyPosts" component={MyPostsScreen} />
        </FlowStack.Navigator>
      </NavigationContainer>,
    );
  });

  const titleField = tree.root
    .findAllByType(ComposeField)
    .find(node => node.props.label === 'Tiêu đề *')!;
  const contentField = tree.root
    .findAllByType(ComposeField)
    .find(node => node.props.label === 'Nội dung *')!;
  const techOption = tree.root.findAllByProps({
    accessibilityLabel: 'Chọn danh mục Technology',
  })[0];

  await ReactTestRenderer.act(async () =>
    titleField.props.onChangeText('Bài mới từ Create'),
  );
  await ReactTestRenderer.act(async () =>
    contentField.props.onChangeText('Nội dung bài mới'),
  );
  await ReactTestRenderer.act(async () => techOption.props.onPress());

  const submitButton = tree.root
    .findAllByType(SubmitAction)
    .find(node => node.props.label === 'Gửi bài chờ duyệt')!;
  await ReactTestRenderer.act(async () => submitButton.props.onPress());

  expect(postApi.create).toHaveBeenCalledTimes(1);
  expect(postApi.myPosts).toHaveBeenCalledTimes(1);
  expect(text()).toContain('Bài mới từ Create');
  expect(
    tree.root.findAllByType(ActivityIndicator),
  ).toHaveLength(0);
});

test('handles 65-item pagination stress, stops at end, and retries loadMore failure without losing items', async () => {
  const all65: Post[] = Array.from({ length: 65 }, (_, idx) => ({
    ...pendingPost,
    id: idx + 100,
    title: `Stress Post ${idx + 1}`,
  }));
  const spy = jest
    .spyOn(postApi, 'myPosts')
    .mockResolvedValueOnce(makePage(all65.slice(0, 20), true))
    .mockRejectedValueOnce(new Error('Lỗi tải trang 2'))
    .mockResolvedValueOnce(makePage(all65.slice(20, 40), true))
    .mockResolvedValueOnce(makePage(all65.slice(40, 60), true))
    .mockResolvedValueOnce(makePage(all65.slice(60, 65), false))
    .mockResolvedValueOnce(makePage(all65.slice(0, 20), true));

  await renderMyPosts();
  const flatList = tree.root.findByType(FlatList);
  expect(flatList.props.data).toHaveLength(20);

  await ReactTestRenderer.act(async () => flatList.props.onEndReached());
  expect(text()).toContain('Lỗi tải trang 2');
  expect(flatList.props.data).toHaveLength(20);

  const retryMore = tree.root
    .findAllByType(Button)
    .find(node => node.props.label === 'Thử tải thêm')!;
  await ReactTestRenderer.act(async () => retryMore.props.onPress());
  expect(flatList.props.data).toHaveLength(40);

  await ReactTestRenderer.act(async () => flatList.props.onEndReached());
  expect(flatList.props.data).toHaveLength(60);

  await ReactTestRenderer.act(async () => flatList.props.onEndReached());
  expect(flatList.props.data).toHaveLength(65);

  await ReactTestRenderer.act(async () => flatList.props.onEndReached());
  expect(spy).toHaveBeenCalledTimes(5);

  await ReactTestRenderer.act(async () =>
    flatList.props.refreshControl.props.onRefresh(),
  );
  expect(spy).toHaveBeenNthCalledWith(6, 1, 20, undefined, expect.any(AbortSignal));
  expect(flatList.props.data).toHaveLength(20);
});

test('prevents slow stale filter response from overwriting faster new filter response', async () => {
  let resolveSlowPending!: (value: Page<Post>) => void;
  let pendingSignal!: AbortSignal;
  jest
    .spyOn(postApi, 'myPosts')
    .mockImplementation((_page, _limit, status, signal) => {
      if (status === 'pending') {
        pendingSignal = signal!;
        return new Promise(resolve => {
          resolveSlowPending = resolve;
        });
      }
      if (status === 'rejected') {
        return Promise.resolve(makePage([rejectedPost]));
      }
      return Promise.resolve(makePage([]));
    });

  await renderMyPosts();

  const pendingChip = tree.root.findAllByProps({ accessibilityLabel: 'Lọc Chờ duyệt' })[0];
  const rejectedChip = tree.root.findAllByProps({ accessibilityLabel: 'Lọc Bị từ chối' })[0];

  await ReactTestRenderer.act(async () => pendingChip.props.onPress());
  await ReactTestRenderer.act(async () => rejectedChip.props.onPress());

  expect(pendingSignal.aborted).toBe(true);
  expect(text()).toContain('Bài bị từ chối');

  await ReactTestRenderer.act(async () => resolveSlowPending(makePage([pendingPost])));
  expect(text()).toContain('Bài bị từ chối');
  expect(text()).not.toContain('Bài chờ duyệt');
});

test('retries page 1 when pull-to-refresh fails even if hasNext is false, preserving existing items', async () => {
  const spy = jest
    .spyOn(postApi, 'myPosts')
    .mockResolvedValueOnce(makePage([pendingPost], false))
    .mockRejectedValueOnce(new Error('Lỗi làm mới danh sách'))
    .mockResolvedValueOnce(makePage([approvedPost], false));

  await renderMyPosts();
  const flatList = tree.root.findByType(FlatList);
  expect(flatList.props.data).toHaveLength(1);
  expect(text()).toContain('Bài chờ duyệt');

  await ReactTestRenderer.act(async () =>
    flatList.props.refreshControl.props.onRefresh(),
  );
  expect(text()).toContain('Lỗi làm mới danh sách');
  expect(flatList.props.data).toHaveLength(1);
  expect(text()).toContain('Bài chờ duyệt');

  const retryRefresh = tree.root
    .findAllByType(Button)
    .find(node => node.props.label === 'Thử lại')!;
  await ReactTestRenderer.act(async () => retryRefresh.props.onPress());

  expect(spy).toHaveBeenNthCalledWith(3, 1, 20, undefined, expect.any(AbortSignal));
  expect(text()).toContain('Bài đã duyệt');
  expect(text()).not.toContain('Lỗi làm mới danh sách');
});

import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ReactTestRenderer from 'react-test-renderer';
import { categoryApi } from '../src/api/category.api';
import { postApi } from '../src/api/post.api';
import { uploadApi } from '../src/api/upload.api';
import { launchImageLibrary } from 'react-native-image-picker';
import { PostImage } from '../src/components/feed/PostImage';
import type { Category, Post } from '../src/api/content.models';
import { Button } from '../src/components/ui';
import { ComposeField, SubmitAction } from '../src/components/PostForm';
import type { RootStackParams } from '../src/navigation/types';
import { EditPostScreen } from '../src/screens/EditPostScreen';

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


const tech: Category = {
  id: 1,
  name: 'Technology',
  slug: 'technology',
  description: null,
  post_count: 3,
};
const design: Category = {
  id: 2,
  name: 'Design',
  slug: 'design',
  description: null,
  post_count: 1,
};

const basePost: Post = {
  id: 2,
  title: 'Bài viết chờ duyệt',
  content: 'Nội dung ban đầu',
  category_id: 1,
  thumbnail: 'https://example.com/old.jpg',
  status: 'pending',
  author_id: 1,
  reject_reason: null,
  comment_locked: false,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

jest.mock('react-native-image-picker', () => ({ launchImageLibrary: jest.fn() }));

let screen: ReactTestRenderer.ReactTestRenderer;

async function tap(label: string) {
  const node = screen.root.findAll(
    n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function',
  )[0];
  expect(node).toBeDefined();
  await ReactTestRenderer.act(async () => node.props.onPress());
}
const goBack = jest.fn();

function makeProps(post: Post) {
  return {
    route: { key: 'EditPost-1', name: 'EditPost' as const, params: { post } },
    navigation: { goBack } as never,
  };
}

function field(label: string) {
  return screen.root
    .findAllByType(ComposeField)
    .find(node => node.props.label === label)!;
}

function button(label: string) {
  return screen.root
    .findAll(
      node =>
        (node.type === SubmitAction || node.type === Button) &&
        node.props.label === label,
    )[0]!;
}

function text() {
  return screen.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .join(' ');
}

async function render(post: Post = basePost) {
  await ReactTestRenderer.act(async () => {
    screen = ReactTestRenderer.create(<EditPostScreen {...makeProps(post)} />);
  });
}

async function change(label: string, value: string) {
  await ReactTestRenderer.act(async () => field(label).props.onChangeText(value));
}

async function press(label: string) {
  await ReactTestRenderer.act(async () => button(label).props.onPress());
}

async function choose(name: string) {
  const option = screen.root.findAllByProps({
    accessibilityLabel: `Chọn danh mục ${name}`,
  })[0];
  expect(option).toBeDefined();
  await ReactTestRenderer.act(async () => option?.props.onPress());
}

beforeEach(() => {
  goBack.mockReset();
  jest.spyOn(categoryApi, 'list').mockResolvedValue([tech, design]);
  jest.spyOn(postApi, 'update').mockImplementation(async (id, payload) => ({
    ...basePost,
    id,
    ...payload,
    status: 'pending',
    reject_reason: null,
  }));
});

afterEach(async () => {
  if (screen) {
    await ReactTestRenderer.act(async () => screen.unmount());
  }
  jest.restoreAllMocks();
});

test('renders EditPostScreen with initial post data and selected category from route params', async () => {
  await render();
  expect(text()).toContain('Sửa bài');
  expect(field('Tiêu đề *').props.value).toBe('Bài viết chờ duyệt');
  expect(field('Nội dung bài viết *').props.value).toBe('Nội dung ban đầu');
  expect(screen.root.findAllByType(PostImage)[0].props.uri).toBe(
    'https://example.com/old.jpg',
  );
  expect(text()).toContain('Đang chọn: Technology');
  const selectedOption = screen.root.findAllByProps({
    accessibilityLabel: 'Chọn danh mục Technology',
  })[0];
  expect(selectedOption.props.accessibilityState.selected).toBe(true);
});

test('validates empty title and empty content before calling PATCH', async () => {
  await render();
  await change('Tiêu đề *', '   ');
  await press('Lưu thay đổi');
  expect(text()).toContain('Vui lòng nhập tiêu đề');

  await change('Tiêu đề *', 'Tiêu đề hợp lệ');
  await change('Nội dung bài viết *', '   ');
  await press('Lưu thay đổi');
  expect(text()).toContain('Vui lòng nhập nội dung');
  expect(postApi.update).not.toHaveBeenCalled();
});

test('edits title, content, thumbnail, category and sends only changed fields in PATCH', async () => {
  await render();
  await change('Tiêu đề *', '  Tiêu đề mới  ');
  await change('Nội dung bài viết *', '  Nội dung mới  ');
  jest.spyOn(uploadApi, 'image').mockResolvedValue('https://example.com/new.jpg');
  jest.mocked(launchImageLibrary).mockResolvedValueOnce({
    assets: [{ uri: 'file:///tmp/new.png', type: 'image/png', fileName: 'new.png' }],
  });
  await tap('Đổi ảnh');
  await choose('Design');
  await press('Lưu thay đổi');

  expect(postApi.update).toHaveBeenCalledWith(2, {
    title: 'Tiêu đề mới',
    content: 'Nội dung mới',
    category_id: 2,
    thumbnail: 'https://example.com/new.jpg',
  });
  expect(text()).toContain('Đã lưu thay đổi');
});

test('shows backend error, does not goBack, and allows retry on PATCH failure', async () => {
  jest.mocked(postApi.update).mockRejectedValueOnce(new Error('Lỗi kết nối'));
  const canGoBack = jest.fn(() => true);
  await ReactTestRenderer.act(async () => {
    screen = ReactTestRenderer.create(
      <EditPostScreen
        route={{ key: 'EditPost-1', name: 'EditPost', params: { post: basePost } }}
        navigation={{ goBack, canGoBack } as never}
      />,
    );
  });
  await change('Tiêu đề *', 'Bản nháp đã sửa');
  await press('Lưu thay đổi');
  expect(text()).toContain('Lỗi kết nối');
  expect(goBack).not.toHaveBeenCalled();
  expect(field('Tiêu đề *').props.value).toBe('Bản nháp đã sửa');

  await press('Lưu thay đổi');
  expect(postApi.update).toHaveBeenCalledTimes(2);
  expect(goBack).toHaveBeenCalledTimes(1);
});

test('prevents unnecessary PATCH when no fields changed and sends null when clearing thumbnail', async () => {
  await render();
  await press('Lưu thay đổi');
  expect(text()).toContain('Chưa có thay đổi nào để lưu.');
  expect(postApi.update).not.toHaveBeenCalled();

  await tap('Gỡ ảnh');
  await press('Lưu thay đổi');
  expect(postApi.update).toHaveBeenCalledWith(2, { thumbnail: null });
});

test('prevents double-submit while PATCH request is pending', async () => {
  let finish!: (value: Post) => void;
  jest.mocked(postApi.update).mockReturnValueOnce(
    new Promise(resolve => {
      finish = resolve;
    }),
  );
  await render();
  await change('Tiêu đề *', 'Tiêu đề mới');
  ReactTestRenderer.act(() => {
    button('Lưu thay đổi').props.onPress();
  });
  expect(button('Lưu thay đổi').props.busy).toBe(true);
  ReactTestRenderer.act(() => {
    button('Lưu thay đổi').props.onPress();
  });
  expect(postApi.update).toHaveBeenCalledTimes(1);
  await ReactTestRenderer.act(async () =>
    finish({ ...basePost, title: 'Tiêu đề mới' }),
  );
  expect(button('Lưu thay đổi').props.busy).toBe(false);
});

test('allows editing rejected post and resubmits it as pending', async () => {
  const rejectedPost: Post = {
    ...basePost,
    id: 3,
    status: 'rejected',
    reject_reason: 'Thiếu ví dụ minh họa',
  };
  await render(rejectedPost);
  expect(text()).toContain('Thiếu ví dụ minh họa');
  await change('Nội dung bài viết *', 'Nội dung đã bổ sung ví dụ');
  await press('Lưu thay đổi');
  expect(postApi.update).toHaveBeenCalledWith(3, {
    content: 'Nội dung đã bổ sung ví dụ',
  });
  expect(text()).toContain('đã được gửi duyệt lại');
});

test('blocks editing approved posts', async () => {
  await render({ ...basePost, status: 'approved' });
  expect(text()).toContain('Bài viết đã được duyệt nên không thể chỉnh sửa.');
  expect(button('Lưu thay đổi').props.disabled).toBe(true);
  expect(field('Tiêu đề *').props.editable).toBe(false);
  await press('Lưu thay đổi');
  expect(postApi.update).not.toHaveBeenCalled();
});

test('blocks editing hidden posts', async () => {
  await render({ ...basePost, status: 'hidden' });
  expect(text()).toContain('Bài viết đã bị ẩn nên không thể chỉnh sửa.');
  expect(button('Lưu thay đổi').props.disabled).toBe(true);
  expect(field('Nội dung bài viết *').props.editable).toBe(false);
  await press('Lưu thay đổi');
  expect(postApi.update).not.toHaveBeenCalled();
});

test('navigates to EditPost route inside a stack navigator with post params', async () => {
  const Stack = createNativeStackNavigator<RootStackParams>();
  await ReactTestRenderer.act(async () => {
    screen = ReactTestRenderer.create(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="EditPost" screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="EditPost"
            component={EditPostScreen}
            initialParams={{ post: basePost }}
          />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
  expect(text()).toContain('Sửa bài');
  expect(field('Tiêu đề *').props.value).toBe('Bài viết chờ duyệt');
});

test('loads full detail from myPostDetail when opened with production summary, handles retry, and edits selectively', async () => {
  const prodSummary: Post = {
    id: 7,
    title: 'TV3 Prod Persistence Verified',
    slug: 'tv3-prod-verification',
    status: 'pending',
    thumbnail: null,
    category_name: 'Technology',
    created_at: '2026-12-15T09:54:18.349Z',
    updated_at: '2026-12-15T09:55:53.144Z',
  };
  const longContent = 'Đoạn 1: Nội dung cũ từ Production.\n\nĐoạn 2: Chi tiết kỹ thuật đầy đủ.';
  jest
    .spyOn(postApi, 'myPostDetail')
    .mockRejectedValueOnce(new Error('Không tải được chi tiết'))
    .mockResolvedValueOnce({
      id: 7,
      title: 'TV3 Prod Persistence Verified',
      content: longContent,
      category_id: 1,
      thumbnail: null,
      status: 'pending',
      reject_reason: null,
      created_at: '2026-12-15T09:54:18.349Z',
      updated_at: '2026-12-15T09:55:53.144Z',
    });

  await render(prodSummary);
  expect(text()).toContain('Không tải được chi tiết');
  expect(field('Nội dung bài viết *')).toBeUndefined();

  await press('Thử lại');
  expect(postApi.myPostDetail).toHaveBeenCalledTimes(2);
  expect(field('Nội dung bài viết *').props.value).toBe(longContent);
  expect(text()).toContain('Đang chọn: Technology');

  await change('Tiêu đề *', 'Tiêu đề mới giữ nguyên nội dung');
  await press('Lưu thay đổi');
  expect(postApi.update).toHaveBeenCalledWith(7, {
    title: 'Tiêu đề mới giữ nguyên nội dung',
  });
});

test('edits only content when title is unchanged', async () => {
  await render();
  await change('Nội dung bài viết *', 'Chỉ sửa đoạn nội dung này');
  await press('Lưu thay đổi');
  expect(postApi.update).toHaveBeenCalledWith(2, {
    content: 'Chỉ sửa đoạn nội dung này',
  });
});

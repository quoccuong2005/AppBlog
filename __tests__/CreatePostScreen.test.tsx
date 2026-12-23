import React from 'react';
import { KeyboardAvoidingView, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ReactTestRenderer from 'react-test-renderer';
import { AxiosError } from 'axios';
import { CategoryCreatedUnsyncedError, categoryApi } from '../src/api/category.api';
import { postApi } from '../src/api/post.api';
import { uploadApi } from '../src/api/upload.api';
import { launchImageLibrary } from 'react-native-image-picker';
import type { Category, Post } from '../src/api/content.models';
import { Button, Field, TextButton } from '../src/components/ui';
import { ComposeField, SubmitAction } from '../src/components/PostForm';
import { CreatePostScreen } from '../src/screens/CreatePostScreen';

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


const category: Category = { id: 1, name: 'Technology', slug: 'technology', description: null, post_count: 3 };
const second: Category = { id: 6, name: 'Du lịch', slug: 'du-lich', description: null, post_count: 0 };
const post: Post = {
  id: 13, title: 'Bài mới', content: 'Nội dung', category_id: 1,
  thumbnail: null, status: 'pending', author_id: 1, reject_reason: null,
  comment_locked: false, created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

jest.mock('react-native-image-picker', () => ({ launchImageLibrary: jest.fn() }));

let screen: ReactTestRenderer.ReactTestRenderer;

const photo = { uri: 'file:///tmp/cover.jpg', type: 'image/jpg', fileName: 'cover.jpg', fileSize: 120000 };

async function tap(label: string) {
  const node = screen.root.findAll(
    n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function',
  )[0];
  expect(node).toBeDefined();
  await ReactTestRenderer.act(async () => node.props.onPress());
}

function field(label: string) {
  return screen.root.findAll(
    node => (node.type === ComposeField || node.type === Field) && node.props.label === label,
  )[0]!;
}

function button(label: string) {
  return screen.root.findAll(
    node => (node.type === SubmitAction || node.type === Button) && node.props.label === label,
  )[0]!;
}

function text() {
  return screen.root.findAllByType(Text).map(node => node.props.children).join(' ');
}

const Stack = createNativeStackNavigator();

function MyPostsStub() {
  return <Text>MyPostsStub</Text>;
}

async function render() {
  await ReactTestRenderer.act(async () => {
    screen = ReactTestRenderer.create(
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Create" component={CreatePostScreen} />
          <Stack.Screen name="MyPosts" component={MyPostsStub} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
}

async function change(label: string, value: string) {
  await ReactTestRenderer.act(async () => field(label).props.onChangeText(value));
}

async function press(label: string) {
  await ReactTestRenderer.act(async () => button(label).props.onPress());
}

async function choose(name: string) {
  const option = screen.root.findAllByProps({ accessibilityLabel: `Chọn danh mục ${name}` })[0];
  expect(option).toBeDefined();
  await ReactTestRenderer.act(async () => option?.props.onPress());
}

beforeEach(() => {
  jest.spyOn(categoryApi, 'list').mockResolvedValue([category]);
  jest.spyOn(categoryApi, 'create').mockResolvedValue({ category: second, categories: [category, second] });
  jest.spyOn(postApi, 'create').mockResolvedValue(post);
});

afterEach(async () => {
  if (screen) await ReactTestRenderer.act(async () => screen.unmount());
  jest.restoreAllMocks();
});

test('renders native fields, loads categories and handles keyboard', async () => {
  await render();
  expect(text()).toContain('Bài viết mới');
  expect(field('Tiêu đề *').props.value).toBe('');
  expect(field('Nội dung *').props.value).toBe('');
  expect(screen.root.findAllByType(KeyboardAvoidingView)).toHaveLength(1);
  expect(categoryApi.list).toHaveBeenCalledTimes(1);
  expect(text()).toContain('Technology');
});

test('requires title, content and category before calling API', async () => {
  await render();
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Vui lòng nhập tiêu đề');
  await change('Tiêu đề *', 'Bài mới');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Vui lòng nhập nội dung');
  await change('Nội dung *', 'Nội dung');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Vui lòng chọn danh mục');
  expect(postApi.create).not.toHaveBeenCalled();
});

test('a validation error clears once the user edits the field (Simulator acceptance 2026-12-22)', async () => {
  await render();
  await change('Tiêu đề *', 'Bài mới');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Vui lòng nhập nội dung');
  await change('Nội dung *', 'Nội dung');
  expect(text()).not.toContain('Vui lòng nhập nội dung');
  await change('Nội dung *', 'Nội dung');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Vui lòng chọn danh mục');
  await choose('Technology');
  expect(text()).not.toContain('Vui lòng chọn danh mục');
  expect(field('Tiêu đề *').props.value).toBe('Bài mới');
});

test('rejects unsupported photo types from the library', async () => {
  await render();
  jest.mocked(launchImageLibrary).mockResolvedValueOnce({ assets: [{ ...photo, type: 'image/gif' }] });
  await tap('Chọn ảnh bìa');
  expect(text()).toContain('Vui lòng chọn ảnh JPG, PNG hoặc WebP.');
});

test('uploads the picked cover once and submits its URL with the category ID', async () => {
  const upload = jest.spyOn(uploadApi, 'image')
    .mockRejectedValueOnce(new Error('Máy chủ chưa hỗ trợ tải ảnh bìa.'))
    .mockResolvedValue('https://cdn.example.com/cover.jpg');
  jest.mocked(postApi.create).mockRejectedValueOnce(new Error('Lỗi kết nối'));
  await render();
  await change('Tiêu đề *', '  Bài mới  ');
  await change('Nội dung *', '  Nội dung  ');
  await choose('Technology');
  jest.mocked(launchImageLibrary).mockResolvedValueOnce({ assets: [photo] });
  await tap('Chọn ảnh bìa');

  // Upload endpoint missing: the post is not sent and the cover keeps the error.
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Máy chủ chưa hỗ trợ tải ảnh bìa.');
  expect(postApi.create).not.toHaveBeenCalled();

  // Upload succeeds but creating the post fails: the retry reuses the URL.
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Lỗi kết nối');
  await press('Gửi bài chờ duyệt');
  expect(upload).toHaveBeenCalledTimes(2);
  expect(upload).toHaveBeenLastCalledWith({ uri: photo.uri, type: 'image/jpeg', fileName: 'cover.jpg' });
  expect(postApi.create).toHaveBeenLastCalledWith({
    title: 'Bài mới', content: 'Nội dung', category_id: 1,
    thumbnail: 'https://cdn.example.com/cover.jpg',
  });
  expect(text()).toContain('đang chờ duyệt');
  expect(field('Tiêu đề *').props.value).toBe('');
});

async function propose(name: string) {
  const toggle = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Đề xuất mới');
  expect(toggle).toBeDefined();
  await ReactTestRenderer.act(async () => toggle?.props.onPress());
  await change('Tên danh mục mới', name);
  await press('Dùng tên này');
}

function hasOption(name: string) {
  return screen.root.findAllByProps({ accessibilityLabel: `Chọn danh mục ${name}` }).length > 0;
}

test('hides categories that have no approved post yet', async () => {
  jest.mocked(categoryApi.list).mockResolvedValue([category, second]);
  await render();
  expect(hasOption('Technology')).toBe(true);
  expect(hasOption('Du lịch')).toBe(false);
});

test('proposing a category sends nothing until the post is submitted, then creates it once', async () => {
  await render();
  await propose(' Du   lịch ');
  expect(categoryApi.create).not.toHaveBeenCalled();
  expect(field('Tên danh mục mới')).toBeUndefined();
  expect(screen.root.findAllByProps({ accessibilityLabel: 'Danh mục đề xuất Du lịch, chờ Admin duyệt' }).length)
    .toBeGreaterThan(0);
  expect(text()).toContain('chỉ hiện cho mọi người sau khi Admin duyệt');
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await press('Gửi bài chờ duyệt');
  expect(categoryApi.create).toHaveBeenCalledTimes(1);
  expect(categoryApi.create).toHaveBeenCalledWith('Du lịch');
  expect(postApi.create).toHaveBeenCalledWith({
    title: 'Bài mới', content: 'Nội dung', category_id: 6,
  });
});

test('keeps title, content and cover while proposing, then submits the new ID', async () => {
  await render();
  await change('Tiêu đề *', 'Bài giữ nguyên');
  await change('Nội dung *', 'Nội dung giữ nguyên');
  jest.spyOn(uploadApi, 'image').mockResolvedValue('https://example.com/cover.jpg');
  jest.mocked(launchImageLibrary).mockResolvedValueOnce({ assets: [photo] });
  await tap('Chọn ảnh bìa');
  await propose('Du lịch');
  expect(field('Tiêu đề *').props.value).toBe('Bài giữ nguyên');
  expect(field('Nội dung *').props.value).toBe('Nội dung giữ nguyên');
  expect(screen.root.findAllByProps({ accessibilityLabel: 'Ảnh bìa đã chọn' }).length).toBeGreaterThan(0);
  await press('Gửi bài chờ duyệt');
  expect(postApi.create).toHaveBeenCalledWith({
    title: 'Bài giữ nguyên', content: 'Nội dung giữ nguyên', category_id: 6,
    thumbnail: 'https://example.com/cover.jpg',
  });
});

test('a proposed name that is already listed selects that category', async () => {
  await render();
  await propose('TECHNOLOGY');
  expect(text()).toContain('Danh mục "Technology" đã có sẵn và đã được chọn.');
  const option = screen.root.findAllByProps({ accessibilityLabel: 'Chọn danh mục Technology' })[0];
  expect(option.props.accessibilityState.selected).toBe(true);
  expect(categoryApi.create).not.toHaveBeenCalled();
});

test('a proposed name that matches a hidden empty category reuses it without POST', async () => {
  jest.mocked(categoryApi.list).mockResolvedValue([category, second]);
  await render();
  await propose('du lịch');
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await press('Gửi bài chờ duyệt');
  expect(categoryApi.create).not.toHaveBeenCalled();
  expect(postApi.create).toHaveBeenCalledWith(expect.objectContaining({ category_id: 6 }));
});

test('uses the existing category on 409 without inserting a duplicate', async () => {
  const remoteCat: Category = { id: 7, name: 'Trí tuệ', slug: 'tri-tue', description: null, post_count: 0 };
  jest.mocked(categoryApi.list)
    .mockResolvedValueOnce([category])
    .mockResolvedValueOnce([category])
    .mockResolvedValueOnce([category, remoteCat]);
  jest.mocked(categoryApi.create).mockRejectedValueOnce(
    Object.assign(new AxiosError('Conflict'), { response: { status: 409 } }),
  );
  await render();
  await propose('TRÍ   TUỆ'.normalize('NFD'));
  await change('Tiêu đề *', 'Bài AI');
  await change('Nội dung *', 'Nội dung AI');
  await press('Gửi bài chờ duyệt');
  expect(categoryApi.create).toHaveBeenCalledTimes(1);
  expect(postApi.create).toHaveBeenCalledWith(expect.objectContaining({ category_id: 7 }));
});

test('saved-but-unsynced category is never re-POSTed: the retry finds it with GET', async () => {
  jest.mocked(categoryApi.create).mockRejectedValueOnce(new CategoryCreatedUnsyncedError('Du lịch'));
  await render();
  await propose('Du lịch');
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Đã lưu tên danh mục "Du lịch" nhưng chưa xác nhận được');
  expect(postApi.create).not.toHaveBeenCalled();
  jest.mocked(categoryApi.list).mockResolvedValue([category, second]);
  await press('Gửi bài chờ duyệt');
  expect(categoryApi.create).toHaveBeenCalledTimes(1);
  expect(postApi.create).toHaveBeenCalledWith(expect.objectContaining({ category_id: 6 }));
});

test('removing the proposal requires choosing a category again', async () => {
  await render();
  await propose('Du lịch');
  await tap('Bỏ danh mục đề xuất');
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Vui lòng chọn danh mục');
  expect(categoryApi.create).not.toHaveBeenCalled();
});

test('shows backend failure and preserves the draft', async () => {
  jest.mocked(postApi.create).mockRejectedValueOnce(new Error('Máy chủ bận'));
  await render();
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await choose('Technology');
  await press('Gửi bài chờ duyệt');
  expect(text()).toContain('Máy chủ bận');
  expect(field('Tiêu đề *').props.value).toBe('Bài mới');
});

test('locks the submit button while the request is pending', async () => {
  let finish!: (value: Post) => void;
  jest.mocked(postApi.create).mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  await render();
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await choose('Technology');
  ReactTestRenderer.act(() => { button('Gửi bài chờ duyệt').props.onPress(); });
  expect(button('Gửi bài chờ duyệt').props.busy).toBe(true);
  ReactTestRenderer.act(() => { button('Gửi bài chờ duyệt').props.onPress(); });
  expect(postApi.create).toHaveBeenCalledTimes(1);
  await ReactTestRenderer.act(async () => finish(post));
  expect(button('Gửi bài chờ duyệt').props.busy).toBe(false);
});

test('syncs to MyPosts without re-sending POST when response parsing fails after mutation', async () => {
  jest.mocked(postApi.create).mockRejectedValueOnce(new Error('Máy chủ trả về bài viết không hợp lệ.'));
  await render();
  await change('Tiêu đề *', 'Bài mới');
  await change('Nội dung *', 'Nội dung');
  await choose('Technology');
  await press('Gửi bài chờ duyệt');
  expect(postApi.create).toHaveBeenCalledTimes(1);
  expect(text()).toContain('MyPostsStub');
});

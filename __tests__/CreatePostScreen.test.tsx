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
import { CreatePostScreen } from '../src/screens/CreatePostScreen';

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
  return screen.root.findAllByType(Field).find(node => node.props.label === label)!;
}

function button(label: string) {
  return screen.root.findAllByType(Button).find(node => node.props.label === label)!;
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
  expect(text()).toContain('Viết bài');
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

test('creates a category, adds it to options and selects it', async () => {
  await render();
  const createToggle = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Tạo mới');
  expect(createToggle).toBeDefined();
  await ReactTestRenderer.act(async () => createToggle?.props.onPress());
  await change('Tên danh mục mới', ' Du lịch ');
  await press('Lưu danh mục');
  expect(categoryApi.create).toHaveBeenCalledWith('Du lịch');
  const option = screen.root.findAllByProps({ accessibilityLabel: 'Chọn danh mục Du lịch' })[0];
  expect(option?.props.accessibilityState.selected).toBe(true);
  expect(field('Tên danh mục mới')).toBeUndefined();
  expect(text()).toContain('Đã tạo và chọn danh mục "Du lịch".');
  expect(categoryApi.create).toHaveBeenCalledTimes(1);
});

test('keeps title, content and cover URL while creating a category, then submits its real ID', async () => {
  await render();
  await change('Tiêu đề *', 'Bài giữ nguyên');
  await change('Nội dung *', 'Nội dung giữ nguyên');
  jest.spyOn(uploadApi, 'image').mockResolvedValue('https://example.com/cover.jpg');
  jest.mocked(launchImageLibrary).mockResolvedValueOnce({ assets: [photo] });
  await tap('Chọn ảnh bìa');
  const toggle = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Tạo mới');
  await ReactTestRenderer.act(async () => toggle?.props.onPress());
  await change('Tên danh mục mới', 'Du lịch');
  await press('Lưu danh mục');
  expect(field('Tiêu đề *').props.value).toBe('Bài giữ nguyên');
  expect(field('Nội dung *').props.value).toBe('Nội dung giữ nguyên');
  expect(screen.root.findAllByProps({ accessibilityLabel: 'Ảnh bìa đã chọn' }).length).toBeGreaterThan(0);
  await press('Gửi bài chờ duyệt');
  expect(postApi.create).toHaveBeenCalledWith({
    title: 'Bài giữ nguyên', content: 'Nội dung giữ nguyên', category_id: 6,
    thumbnail: 'https://example.com/cover.jpg',
  });
});

test('saved-but-unsynced category is never re-POSTed and is selected after manual reload', async () => {
  jest.mocked(categoryApi.create).mockRejectedValueOnce(new CategoryCreatedUnsyncedError('Du lịch'));
  jest.mocked(categoryApi.list).mockResolvedValueOnce([category]).mockResolvedValueOnce([category, second]);
  await render();
  const toggle = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Tạo mới');
  await ReactTestRenderer.act(async () => toggle?.props.onPress());
  await change('Tên danh mục mới', 'Du lịch');
  await press('Lưu danh mục');
  expect(text()).toContain('Đã tạo danh mục "Du lịch" nhưng chưa tải lại được danh sách');
  expect(field('Tên danh mục mới').props.value).toBe('');
  const reloadButton = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Tải lại danh mục');
  await ReactTestRenderer.act(async () => reloadButton?.props.onPress());
  const option = screen.root.findAllByProps({ accessibilityLabel: 'Chọn danh mục Du lịch' })[0];
  expect(option?.props.accessibilityState.selected).toBe(true);
  expect(text()).toContain('Đã tạo và chọn danh mục "Du lịch".');
  expect(categoryApi.create).toHaveBeenCalledTimes(1);
});

test('selects the existing category on 409 without inserting a duplicate', async () => {
  jest.mocked(categoryApi.create).mockRejectedValueOnce(
    Object.assign(new AxiosError('Conflict'), { response: { status: 409 } }),
  );
  await render();
  const toggle = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Tạo mới');
  await ReactTestRenderer.act(async () => toggle?.props.onPress());
  await change('Tên danh mục mới', 'Technology');
  await press('Lưu danh mục');
  expect(text()).toContain('Danh mục "Technology" đã có sẵn và đã được chọn.');
  const techOptions = screen.root.findAllByProps({ accessibilityLabel: 'Chọn danh mục Technology' })
    .filter(node => typeof node.props.onPress === 'function');
  expect(techOptions).toHaveLength(1);
  expect(techOptions[0].props.accessibilityState.selected).toBe(true);
});

test('reloads and auto-selects remote category on 409 when missing from local state', async () => {
  const remoteCat: Category = { id: 7, name: 'Trí tuệ', slug: 'tri-tue', description: null, post_count: 1 };
  jest.mocked(categoryApi.list)
    .mockResolvedValueOnce([category])
    .mockResolvedValueOnce([category, remoteCat]);
  jest.mocked(categoryApi.create).mockRejectedValueOnce(
    Object.assign(new AxiosError('Conflict'), { response: { status: 409 } }),
  );
  await render();
  const toggle = screen.root.findAllByType(TextButton).find(node => node.props.label === 'Tạo mới');
  await ReactTestRenderer.act(async () => toggle?.props.onPress());
  await change('Tên danh mục mới', 'TRÍ   TUỆ'.normalize('NFD'));
  await press('Lưu danh mục');
  expect(categoryApi.list).toHaveBeenCalledTimes(2);
  const aiOption = screen.root.findAllByProps({ accessibilityLabel: 'Chọn danh mục Trí tuệ' })[0];
  expect(aiOption.props.accessibilityState.selected).toBe(true);
  await change('Tiêu đề *', 'Bài AI');
  await change('Nội dung *', 'Nội dung AI');
  await press('Gửi bài chờ duyệt');
  expect(postApi.create).toHaveBeenCalledWith({
    title: 'Bài AI',
    content: 'Nội dung AI',
    category_id: 7,
  });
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

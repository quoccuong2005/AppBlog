// [TV2] Hook phân trang: xoá bài tại chỗ không làm bỏ sót bài khi tải trang sau.
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { useFeedList, type FeedResult } from '../src/hooks/useFeedList';

jest.mock('../src/api/client', () => ({ errorMessage: () => 'err' }));

const LIMIT = 10;
type Row = { id: number };
type Hook = ReturnType<typeof useFeedList<Row>>;

// Giả lập server phân trang theo offset: (page - 1) * limit.
function makeServer(count: number) {
  let rows: Row[] = Array.from({ length: count }, (_, i) => ({ id: i + 1 }));
  const fetchPage = jest.fn(
    async (page: number): Promise<FeedResult<Row>> => ({
      items: rows.slice((page - 1) * LIMIT, page * LIMIT),
      total: rows.length,
      limit: LIMIT,
    }),
  );
  return {
    fetchPage,
    remove: (id: number) => {
      rows = rows.filter(row => row.id !== id);
    },
  };
}

function renderHook(fetchPage: (page: number) => Promise<FeedResult<Row>>) {
  const result: { current: Hook } = { current: null as unknown as Hook };
  function Probe() {
    result.current = useFeedList<Row>(page => fetchPage(page), 'key');
    return null;
  }
  ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<Probe />);
  });
  return result;
}

const flush = () => ReactTestRenderer.act(async () => {});
const ids = (list: { current: Hook }) => list.current.items.map(r => r.id);

test('duyệt 3 bài rồi tải thêm không bỏ sót bài nào', async () => {
  const server = makeServer(15);
  const list = renderHook(server.fetchPage);
  await flush();
  expect(ids(list)).toHaveLength(10);
  expect(list.current.total).toBe(15);

  for (const id of [1, 2, 3]) {
    server.remove(id); // server đã duyệt -> không còn pending
    ReactTestRenderer.act(() => list.current.removeItem(id));
  }
  expect(list.current.total).toBe(12);
  expect(list.current.hasMore).toBe(true);

  await ReactTestRenderer.act(() => list.current.loadMore());
  expect(ids(list)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  expect(list.current.hasMore).toBe(false);
});

test('tải thêm bình thường khi không xoá bài', async () => {
  const server = makeServer(25);
  const list = renderHook(server.fetchPage);
  await flush();
  await ReactTestRenderer.act(() => list.current.loadMore());
  await ReactTestRenderer.act(() => list.current.loadMore());
  expect(ids(list)).toHaveLength(25);
  expect(server.fetchPage.mock.calls.map(call => call[0])).toEqual([1, 2, 3]);
});

test('xoá hết bài đang hiển thị thì tự tải lại phần còn lại', async () => {
  const server = makeServer(12);
  const list = renderHook(server.fetchPage);
  await flush();
  for (let id = 1; id <= 10; id++) {
    server.remove(id);
    ReactTestRenderer.act(() => list.current.removeItem(id));
  }
  await flush();
  expect(ids(list)).toEqual([11, 12]);
  expect(list.current.total).toBe(2);
});

test('removeItem với id không có trong danh sách thì không đổi total', async () => {
  const server = makeServer(5);
  const list = renderHook(server.fetchPage);
  await flush();
  ReactTestRenderer.act(() => list.current.removeItem(999));
  expect(list.current.total).toBe(5);
});

test('lỗi khi tải thêm: hiện riêng, không tự thử lại, "Tải tiếp" thì tải được', async () => {
  const server = makeServer(15);
  const list = renderHook(server.fetchPage);
  await flush();

  server.fetchPage.mockRejectedValueOnce(new Error('Network Error'));
  await ReactTestRenderer.act(() => list.current.loadMore());
  expect(list.current.loadMoreError).toBe('err');
  expect(list.current.error).toBe(''); // không che danh sách đã có
  expect(ids(list)).toHaveLength(10);

  const calls = server.fetchPage.mock.calls.length;
  await ReactTestRenderer.act(() =>
    list.current.loadMore({ distanceFromEnd: 0 }),
  );
  expect(server.fetchPage.mock.calls.length).toBe(calls); // onEndReached không gọi lặp

  await ReactTestRenderer.act(() => list.current.retryLoadMore());
  expect(list.current.loadMoreError).toBe('');
  expect(ids(list)).toHaveLength(15);
});

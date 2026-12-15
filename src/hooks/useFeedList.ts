// [TV2] Phân trang theo total cho feed: cuộn vô tận, kéo làm mới, xoá tại chỗ.
// Khác usePagedList (TV1): biết `total` nên xoá bớt bài (admin duyệt/từ chối) mà tải
// trang sau vẫn không bỏ sót, và có tải lại ngầm khi quay về màn hình.
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';

export interface FeedResult<T> {
  items: T[];
  total: number;
  limit: number;
}

type FetchPage<T> = (
  page: number,
  signal: AbortSignal,
) => Promise<FeedResult<T>>;
type LoadMode = 'initial' | 'refresh' | 'silent';

/**
 * @param fetchPage Hàm tải một trang (có thể đổi mỗi lần render).
 * @param key Đổi key (VD: `${sort}|${category}`) để tải lại từ trang 1.
 */
export function useFeedList<T extends { id: number | string }>(
  fetchPage: FetchPage<T>,
  key: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(enabled);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  // Lỗi khi tải thêm: hiện ở cuối danh sách, không che dữ liệu đã có.
  const [loadMoreError, setLoadMoreError] = useState('');

  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const requestId = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const pageSize = useRef(0);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const needRefill = useRef(false);

  const load = useCallback(async (mode: LoadMode) => {
    const id = ++requestId.current;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    if (mode === 'refresh') {
      setRefreshing(true);
    } else if (mode === 'initial') {
      setLoading(true);
      setItems([]);
      setTotal(0);
    }
    setError('');
    setLoadMoreError('');
    try {
      const result = await fetchRef.current(1, current.signal);
      if (id !== requestId.current) {
        return;
      }
      pageSize.current = result.limit || result.items.length;
      setItems(result.items);
      setTotal(result.total);
    } catch (failure) {
      if (id === requestId.current && !current.signal.aborted) {
        setError(errorMessage(failure));
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    load('initial');
    return () => {
      requestId.current += 1;
      controller.current?.abort();
    };
  }, [key, enabled, load]);

  const hasMore = items.length < total;

  // FlatList gọi onEndReached({ distanceFromEnd }); chỉ loadMore(true) (nút "Tải tiếp")
  // mới thử lại sau lỗi, tránh gọi lặp liên tục khi mất mạng.
  const loadMore = useCallback(
    async (retry: unknown = false) => {
      if (loading || refreshing || loadingMore || !hasMore) {
        return;
      }
      if (loadMoreError && retry !== true) {
        return;
      }
      const id = requestId.current;
      const signal = controller.current?.signal ?? new AbortController().signal;
      // Tính trang kế tiếp từ số bài đang có (không cộng dồn số trang): nếu đã xoá bớt
      // bài thì server dồn bài lên, cộng trang sẽ bỏ sót. Trang mới có thể trùng một
      // phần với dữ liệu cũ (lọc theo id) nhưng không bao giờ bỏ sót.
      const length = items.length;
      const limit = pageSize.current || length || 1;
      const nextPage = Math.floor(length / limit) + 1;
      setLoadingMore(true);
      setLoadMoreError('');
      try {
        const first = await fetchRef.current(nextPage, signal);
        if (id !== requestId.current) {
          return;
        }
        let next = first.items;
        let latestTotal = first.total;
        // Trang vừa tải trùng một phần (do đã xoá bớt) -> lấy luôn trang sau
        // để mỗi lần cuộn vẫn thêm được trọn một trang.
        if (length % limit !== 0 && nextPage * limit < first.total) {
          const second = await fetchRef.current(nextPage + 1, signal);
          if (id !== requestId.current) {
            return;
          }
          next = [...next, ...second.items];
          latestTotal = second.total;
        }
        setItems(previous => {
          const known = new Set(previous.map(item => String(item.id)));
          return [
            ...previous,
            ...next.filter(item => !known.has(String(item.id))),
          ];
        });
        setTotal(latestTotal);
      } catch (failure) {
        if (id === requestId.current && !signal.aborted) {
          setLoadMoreError(errorMessage(failure));
        }
      } finally {
        setLoadingMore(false);
      }
    },
    [loading, refreshing, loadingMore, hasMore, loadMoreError, items.length],
  );

  /** Xoá một mục sau khi server đã xử lý (giảm total tương ứng). */
  const removeItem = useCallback((id: T['id']) => {
    if (!itemsRef.current.some(item => item.id === id)) {
      return;
    }
    itemsRef.current = itemsRef.current.filter(item => item.id !== id);
    needRefill.current = true;
    setItems(previous => previous.filter(item => item.id !== id));
    setTotal(value => Math.max(0, value - 1));
  }, []);

  // Đã xoá hết bài đang hiển thị nhưng server vẫn còn -> tải lại trang đầu (một lần).
  useEffect(() => {
    if (!needRefill.current) {
      return;
    }
    needRefill.current = false;
    if (enabled && items.length === 0 && total > 0) {
      load('silent');
    }
  }, [items.length, total, enabled, load]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const reload = useCallback(() => load('initial'), [load]);
  const silentReload = useCallback(() => load('silent'), [load]);
  const retryLoadMore = useCallback(() => loadMore(true), [loadMore]);

  return {
    items,
    setItems,
    removeItem,
    total,
    loading,
    refreshing,
    loadingMore,
    error,
    loadMoreError,
    hasMore,
    refresh,
    reload,
    silentReload,
    loadMore,
    retryLoadMore,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client';
import type { EntityId, Page } from '../api/models';

const LIMIT = 20;
type Load<T> = (
  page: number,
  limit: number,
  query: string,
  signal: AbortSignal,
) => Promise<Page<T>>;
type Mode = 'loading' | 'refreshing' | 'more' | 'ready';

function uniqueById<T extends { id: EntityId }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter(item => {
    const key = String(item.id);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

export function usePagedList<T extends { id: EntityId }>(
  load: Load<T>,
  query = '',
  pageSize = LIMIT,
) {
  const [items, setItems] = useState<T[]>([]);
  const [mode, setMode] = useState<Mode>('loading');
  const [error, setError] = useState('');
  const [failedMode, setFailedMode] = useState<Exclude<Mode, 'ready'> | null>(
    null,
  );
  const request = useRef<AbortController | null>(null);
  const cursor = useRef({ page: 0, hasNext: false });

  const fetchPage = useCallback(
    async (nextMode: Exclude<Mode, 'ready'>) => {
      if (nextMode === 'more' && (request.current || !cursor.current.hasNext)) {
        return;
      }
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const page = nextMode === 'more' ? cursor.current.page + 1 : 1;
      setMode(nextMode);
      setError('');
      setFailedMode(null);
      try {
        const result = await load(page, pageSize, query, controller.signal);
        if (controller.signal.aborted) {
          return;
        }
        // An empty page always stops paging, whatever the adapter reported.
        cursor.current = { page, hasNext: result.hasNext && result.items.length > 0 };
        setItems(previous => {
          if (page === 1) {
            return uniqueById(result.items);
          }
          const known = new Set(previous.map(item => String(item.id)));
          return [...previous, ...uniqueById(result.items).filter(item => !known.has(String(item.id)))];
        });
      } catch (failure) {
        if (!controller.signal.aborted) {
          setError(errorMessage(failure));
          setFailedMode(nextMode);
        }
      } finally {
        if (request.current === controller) {
          request.current = null;
          setMode('ready');
        }
      }
    },
    [load, query, pageSize],
  );

  useEffect(() => {
    cursor.current = { page: 0, hasNext: false };
    setItems([]);
    setFailedMode(null);
    fetchPage('loading');
    return () => {
      request.current?.abort();
      request.current = null;
    };
  }, [fetchPage]);

  const reload = useCallback(() => fetchPage('refreshing'), [fetchPage]);

  return {
    items,
    setItems,
    mode,
    error,
    failedMode,
    reload,
    loadMore: () => {
      if (!error) {
        fetchPage('more');
      }
    },
    retry: () => fetchPage(failedMode ?? 'loading'),
    retryMore: () => fetchPage('more'),
  };
}

import {useCallback, useEffect, useRef, useState} from 'react';
import {commentApi} from '../api/comment.api';
import {dedupeComments, type Comment} from '../api/comment.models';
import {errorMessage} from '../api/client';

const LIMIT = 20;
type Mode = 'initial' | 'refresh' | 'more' | 'ready';

export function useComments(postId: number) {
  const [items, setItems] = useState<Comment[]>([]);
  const [loadedPostId, setLoadedPostId] = useState(postId);
  const [total, setTotal] = useState(0);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [mode, setMode] = useState<Mode>('initial');
  const [error, setError] = useState('');
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const cursor = useRef({page: 0, hasNext: false});
  const mutationLock = useRef(false);
  const mounted = useRef(true);
  const postRef = useRef(postId);
  if (postRef.current !== postId) {
    postRef.current = postId;
    generation.current += 1;
    controller.current?.abort();
    cursor.current = {page: 0, hasNext: false};
  }

  const load = useCallback(async (page: number, nextMode: Mode) => {
    if (postRef.current !== postId || (page > 1 && (controller.current || !cursor.current.hasNext))) return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    const version = ++generation.current;
    setMode(nextMode);
    setError('');
    setFailedPage(null);
    try {
      const result = await commentApi.list(postId, page, LIMIT, request.signal);
      if (!mounted.current || request.signal.aborted || version !== generation.current || postRef.current !== postId) return;
      cursor.current = {page, hasNext: result.hasNext};
      if (page === 1) setHasLoaded(true);
      setTotal(result.total);
      setItems(previous => dedupeComments(page === 1 ? result.items : [...previous, ...result.items]));
    } catch (failure) {
      if (!request.signal.aborted && mounted.current && version === generation.current) {
        setError(errorMessage(failure));
        setFailedPage(page);
      }
    } finally {
      if (controller.current === request) {
        controller.current = null;
        if (mounted.current) setMode('ready');
      }
    }
  }, [postId]);

  useEffect(() => {
    mounted.current = true;
    setLoadedPostId(postId);
    setItems([]);
    setTotal(0);
    setHasLoaded(false);
    cursor.current = {page: 0, hasNext: false};
    load(1, 'initial');
    return () => {
      mounted.current = false;
      generation.current += 1;
      controller.current?.abort();
      controller.current = null;
    };
  }, [load, postId]);

  const refresh = useCallback(() => load(1, 'refresh'), [load]);
  const mutate = useCallback(async (action: () => Promise<void>) => {
    if (mutationLock.current || postRef.current !== postId) return false;
    mutationLock.current = true;
    setBusy(true);
    controller.current?.abort();
    generation.current += 1;
    try {
      await action();
      const active = mounted.current && postRef.current === postId;
      if (active) await load(1, 'refresh');
      return active;
    } finally {
      mutationLock.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [load, postId]);

  return {
    items: loadedPostId === postId ? items : [],
    total: loadedPostId === postId ? total : 0,
    hasLoaded: loadedPostId === postId && hasLoaded,
    mode: loadedPostId === postId ? mode : 'initial',
    error: loadedPostId === postId ? error : '',
    busy,
    refresh,
    retry: () => load(failedPage ?? 1, failedPage && failedPage > 1 ? 'more' : 'refresh'),
    loadMore: () => { if (cursor.current.hasNext && !error) load(cursor.current.page + 1, 'more'); },
    hasNext: cursor.current.hasNext,
    create: (content: string, parentId?: number | string) => mutate(() => commentApi.create(postId, {content, ...(parentId !== undefined ? {parent_id: parentId} : {})})),
    edit: (id: number | string, content: string) => mutate(() => commentApi.edit(id, {content})),
    remove: (id: number | string) => mutate(() => commentApi.remove(id)),
    toggleHide: (id: number | string) => mutate(() => commentApi.toggleHide(id)),
    report: (id: number | string, reason: string) => mutate(() => commentApi.report(id, {reason})),
  };
}

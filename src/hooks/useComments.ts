import { useCallback, useEffect, useRef, useState } from 'react';
import { commentApi } from '../api/comment.api';
import { dedupeComments, type Comment } from '../api/comment.models';
import { errorMessage } from '../api/client';
import type { EntityId } from '../api/models';
import type {
  CommentIdEvent,
  NewCommentEvent,
  UpdateCommentEvent,
} from '../socket/socket.models';

const LIMIT = 20;
/** Upper bound of already-open root pages re-fetched by one refresh/sync. */
const MAX_REFRESH_PAGES = 10;
type Mode = 'initial' | 'refresh' | 'more' | 'ready';

function hasCommentInTree(items: Comment[], targetId: EntityId): boolean {
  const target = String(targetId);
  for (const item of items) {
    if (String(item.id) === target) {
      return true;
    }
    if (item.replies.length > 0 && hasCommentInTree(item.replies, targetId)) {
      return true;
    }
  }
  return false;
}

/** Counts replies below the root level of a parsed comment tree. */
function countReplies(items: Comment[]): number {
  return items.reduce(
    (sum, item) => sum + item.replies.length + countReplies(item.replies),
    0,
  );
}

export function useComments(postId: number, focusCommentId?: number) {
  const [items, setItems] = useState<Comment[]>([]);
  const [focusedThread, setFocusedThread] = useState<Comment | null>(null);
  const [loadedPostId, setLoadedPostId] = useState(postId);
  const [total, setTotal] = useState(0);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [mode, setMode] = useState<Mode>('initial');
  const [error, setError] = useState('');
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const cursor = useRef({ page: 0, hasNext: false });
  const mutationLock = useRef(false);
  const dirty = useRef(false);
  const mounted = useRef(true);
  const postRef = useRef(postId);
  const itemsRef = useRef(items);
  itemsRef.current = focusedThread ? [...items, focusedThread] : items;

  if (postRef.current !== postId) {
    postRef.current = postId;
    generation.current += 1;
    controller.current?.abort();
    controller.current = null;
    cursor.current = { page: 0, hasNext: false };
    dirty.current = false;
  }

  const load = useCallback(
    async (page: number, nextMode: Mode) => {
      if (
        postRef.current !== postId ||
        (page > 1 && (controller.current || !cursor.current.hasNext))
      ) {
        return;
      }
      controller.current?.abort();
      const request = new AbortController();
      controller.current = request;
      const version = ++generation.current;
      setMode(nextMode);
      setError('');
      setFailedPage(null);
      try {
        // A refresh (pull, mutation, Socket.IO/reconnect sync) re-fetches every
        // root page that is already open, so the list does not collapse to page 1.
        const lastPage =
          page === 1 && nextMode === 'refresh'
            ? Math.min(Math.max(cursor.current.page, 1), MAX_REFRESH_PAGES)
            : page;
        const fetched: Comment[] = [];
        let result = page === 1 && focusCommentId !== undefined
          ? await commentApi.list(postId, page, LIMIT, request.signal, focusCommentId)
          : await commentApi.list(postId, page, LIMIT, request.signal);
        const nextFocusedThread = result.focusedThread ?? null;
        let fetchedPage = page;
        const stale = () =>
          !mounted.current ||
          request.signal.aborted ||
          version !== generation.current ||
          postRef.current !== postId;
        if (stale()) {
          return;
        }
        fetched.push(...result.items);
        while (fetchedPage < lastPage && result.hasNext) {
          fetchedPage += 1;
          result = await commentApi.list(postId, fetchedPage, LIMIT, request.signal);
          if (stale()) {
            return;
          }
          fetched.push(...result.items);
        }
        cursor.current = { page: fetchedPage, hasNext: result.hasNext };
        if (page === 1) {
          setHasLoaded(true);
          setFocusedThread(nextFocusedThread);
        }
        setTotal(result.total);
        setItems(previous =>
          dedupeComments(page === 1 ? fetched : [...previous, ...fetched]),
        );
      } catch (failure) {
        if (
          !request.signal.aborted &&
          mounted.current &&
          version === generation.current
        ) {
          setError(errorMessage(failure));
          setFailedPage(page);
        }
      } finally {
        if (controller.current === request) {
          controller.current = null;
          if (mounted.current) {
            setMode('ready');
          }
          if (
            dirty.current &&
            mounted.current &&
            postRef.current === postId &&
            !mutationLock.current
          ) {
            dirty.current = false;
            load(1, 'refresh');
          }
        }
      }
    },
    [postId, focusCommentId],
  );

  useEffect(() => {
    mounted.current = true;
    setLoadedPostId(postId);
    setItems([]);
    setFocusedThread(null);
    setTotal(0);
    setHasLoaded(false);
    cursor.current = { page: 0, hasNext: false };
    dirty.current = false;
    load(1, 'initial');
    return () => {
      mounted.current = false;
      generation.current += 1;
      controller.current?.abort();
      controller.current = null;
      dirty.current = false;
    };
  }, [load, postId]);

  const refresh = useCallback(() => load(1, 'refresh'), [load]);

  const syncFromRealtime = useCallback(() => {
    if (!mounted.current || postRef.current !== postId) {
      return;
    }
    if (mutationLock.current || controller.current) {
      dirty.current = true;
      return;
    }
    dirty.current = false;
    load(1, 'refresh');
  }, [load, postId]);

  const handleNewComment = useCallback(
    (event: NewCommentEvent) => {
      if (hasCommentInTree(itemsRef.current, event.id)) {
        return;
      }
      syncFromRealtime();
    },
    [syncFromRealtime],
  );

  const handleUpdateComment = useCallback(
    (event: UpdateCommentEvent) => {
      if (!hasCommentInTree(itemsRef.current, event.id)) {
        return;
      }
      syncFromRealtime();
    },
    [syncFromRealtime],
  );

  const handleDeleteComment = useCallback(
    (_event: CommentIdEvent) => {
      syncFromRealtime();
    },
    [syncFromRealtime],
  );

  const handleShowComment = useCallback(
    (_event: CommentIdEvent) => {
      syncFromRealtime();
    },
    [syncFromRealtime],
  );

  const mutate = useCallback(
    async (action: () => Promise<void>) => {
      if (mutationLock.current || postRef.current !== postId) {
        return false;
      }
      mutationLock.current = true;
      setBusy(true);
      controller.current?.abort();
      controller.current = null;
      generation.current += 1;
      try {
        await action();
        const active = mounted.current && postRef.current === postId;
        if (active) {
          dirty.current = false;
          await load(1, 'refresh');
        }
        return active;
      } finally {
        mutationLock.current = false;
        if (mounted.current) {
          setBusy(false);
        }
        if (
          dirty.current &&
          mounted.current &&
          postRef.current === postId &&
          !controller.current
        ) {
          dirty.current = false;
          load(1, 'refresh');
        }
      }
    },
    [load, postId],
  );

  return {
    items: loadedPostId === postId ? items : [],
    focusedThread: loadedPostId === postId ? focusedThread : null,
    hasFocusComment: loadedPostId === postId && focusCommentId !== undefined &&
      hasCommentInTree(itemsRef.current, focusCommentId),
    /** Server `total`: number of ROOT comments (drives root pagination). */
    total: loadedPostId === postId ? total : 0,
    /** Root comments currently loaded. */
    loadedRoots: loadedPostId === postId ? items.length : 0,
    /**
     * Exact number of comments (roots + nested replies), or null while not every
     * root is loaded: never estimated from a partially loaded tree.
     */
    count:
      loadedPostId === postId && hasLoaded && items.length >= total
        ? items.length + countReplies(items)
        : null,
    hasLoaded: loadedPostId === postId && hasLoaded,
    mode: loadedPostId === postId ? mode : 'initial',
    error: loadedPostId === postId ? error : '',
    busy,
    refresh,
    syncFromRealtime,
    handleNewComment,
    handleUpdateComment,
    handleDeleteComment,
    handleShowComment,
    retry: () =>
      load(failedPage ?? 1, failedPage && failedPage > 1 ? 'more' : 'refresh'),
    loadMore: () => {
      if (cursor.current.hasNext && !error) {
        load(cursor.current.page + 1, 'more');
      }
    },
    hasNext: cursor.current.hasNext,
    create: (content: string, parentId?: number | string) =>
      mutate(() =>
        commentApi.create(postId, {
          content,
          ...(parentId !== undefined ? { parent_id: parentId } : {}),
        }),
      ),
    edit: (id: number | string, content: string) =>
      mutate(() => commentApi.edit(id, { content })),
    remove: (id: number | string) => mutate(() => commentApi.remove(id)),
    toggleHide: (id: number | string) =>
      mutate(() => commentApi.toggleHide(id)),
    report: (id: number | string, reason: string) =>
      mutate(() => commentApi.report(id, { reason })),
  };
}

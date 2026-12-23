import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { notificationsApi } from '../api/notifications.api';

const REFRESH_INTERVAL_MS = 30_000;

/** Unread count for the tab badge; `enabled` is false for guests. */
export function useUnreadNotifications(enabled = true) {
  const [unread, setUnread] = useState(0);
  const active = useRef(false);
  const request = useRef<AbortController | null>(null);

  const refresh = useCallback(async (replace = false) => {
    if (!active.current || (request.current && !replace)) {
      return;
    }

    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;

    try {
      const count = await notificationsApi.unreadCount(controller.signal);
      if (!controller.signal.aborted) {
        setUnread(count);
      }
    } catch {
      // Keep the last count until a refresh succeeds.
    } finally {
      if (request.current === controller) {
        request.current = null;
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setUnread(0);
      return;
    }
    let timer: ReturnType<typeof setInterval> | undefined;

    function stop() {
      active.current = false;
      clearInterval(timer);
      timer = undefined;
      request.current?.abort();
      request.current = null;
    }

    function handleAppState(state: string | null) {
      if (state !== 'active' && state !== null) {
        stop();
      } else if (!active.current) {
        active.current = true;
        refresh();
        timer = setInterval(() => refresh(), REFRESH_INTERVAL_MS);
      }
    }

    const subscription = AppState.addEventListener('change', handleAppState);
    handleAppState(AppState.currentState ?? null);

    return () => {
      subscription.remove();
      stop();
    };
  }, [enabled, refresh]);

  return {
    unread,
    refreshAfterRead: () => refresh(true),
  };
}

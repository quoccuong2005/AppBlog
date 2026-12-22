import { useContext, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import {
  acquireCommentSocket,
  releaseCommentSocket,
} from '../socket/socket.client';
import {
  parseCommentIdEvent,
  parseNewCommentEvent,
  parseUpdateCommentEvent,
  type CommentIdEvent,
  type NewCommentEvent,
  type SocketStatus,
  type UpdateCommentEvent,
} from '../socket/socket.models';

export interface CommentSocketCallbacks {
  onNewComment: (event: NewCommentEvent) => void;
  onUpdateComment: (event: UpdateCommentEvent) => void;
  onDeleteComment: (event: CommentIdEvent) => void;
  onShowComment: (event: CommentIdEvent) => void;
  onReconnectSync: () => void;
}

export function useCommentSocket(
  postId: number,
  callbacks: CommentSocketCallbacks,
  enabled = true,
): SocketStatus {
  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() =>
    navigation ? navigation.isFocused() : true,
  );
  const [appActive, setAppActive] = useState(
    () =>
      AppState.currentState !== 'background' &&
      AppState.currentState !== 'inactive',
  );
  const [status, setStatus] = useState<SocketStatus>('idle');

  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const sessionRef = useRef(0);
  const needsSyncOnConnectRef = useRef(false);

  useEffect(() => {
    if (!navigation) {
      setFocused(true);
      return;
    }
    setFocused(navigation.isFocused());
    const unsubFocus = navigation.addListener('focus', () => setFocused(true));
    const unsubBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      unsubFocus();
      unsubBlur();
    };
  }, [navigation]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        const nextActive = nextState === 'active';
        setAppActive(previous => {
          if (!previous && nextActive) {
            needsSyncOnConnectRef.current = true;
          }
          return nextActive;
        });
      },
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!enabled || !focused || !appActive) {
      sessionRef.current += 1;
      setStatus('idle');
      return;
    }

    const sessionId = ++sessionRef.current;
    const isCurrent = () => sessionRef.current === sessionId;
    let joined = false;
    // REST fallback: if the socket cannot (re)connect, the screen would stay stale
    // until it does. Sync once per outage via REST; a later connect syncs again.
    let restFallbackDone = false;
    const restFallback = () => {
      if (restFallbackDone) {
        return;
      }
      restFallbackDone = true;
      callbacksRef.current.onReconnectSync();
    };
    // Every new room session (including first join and blur -> focus) needs a
    // REST snapshot after joining. useComments coalesces this with in-flight GETs.
    needsSyncOnConnectRef.current = true;

    const socket = acquireCommentSocket();
    setStatus(socket.connected ? 'connected' : 'connecting');

    const joinAndSyncIfNeeded = () => {
      if (!isCurrent() || joined) {
        return;
      }
      socket.emit('join_post', postId);
      joined = true;
      restFallbackDone = false;
      setStatus('connected');
      if (needsSyncOnConnectRef.current) {
        needsSyncOnConnectRef.current = false;
        callbacksRef.current.onReconnectSync();
      }
    };

    const handleConnect = () => {
      joinAndSyncIfNeeded();
    };

    const handleDisconnect = () => {
      if (!isCurrent()) {
        return;
      }
      joined = false;
      needsSyncOnConnectRef.current = true;
      setStatus('reconnecting');
    };

    const handleConnectError = () => {
      if (!isCurrent()) {
        return;
      }
      needsSyncOnConnectRef.current = true;
      setStatus('reconnecting');
      restFallback();
    };

    const handleReconnectFailed = () => {
      if (!isCurrent()) {
        return;
      }
      setStatus('unavailable');
    };

    const handleNewComment = (payload: unknown) => {
      if (!isCurrent()) {
        return;
      }
      const event = parseNewCommentEvent(payload);
      if (event) {
        callbacksRef.current.onNewComment(event);
      }
    };

    const handleUpdateComment = (payload: unknown) => {
      if (!isCurrent()) {
        return;
      }
      const event = parseUpdateCommentEvent(payload);
      if (event) {
        callbacksRef.current.onUpdateComment(event);
      }
    };

    const handleDeleteComment = (payload: unknown) => {
      if (!isCurrent()) {
        return;
      }
      const event = parseCommentIdEvent(payload);
      if (event) {
        callbacksRef.current.onDeleteComment(event);
      }
    };

    const handleShowComment = (payload: unknown) => {
      if (!isCurrent()) {
        return;
      }
      const event = parseCommentIdEvent(payload);
      if (event) {
        callbacksRef.current.onShowComment(event);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('new_comment', handleNewComment);
    socket.on('update_comment', handleUpdateComment);
    socket.on('delete_comment', handleDeleteComment);
    socket.on('show_comment', handleShowComment);
    socket.io.on('reconnect_failed', handleReconnectFailed);

    if (socket.connected) {
      joinAndSyncIfNeeded();
    }

    return () => {
      sessionRef.current += 1;
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('new_comment', handleNewComment);
      socket.off('update_comment', handleUpdateComment);
      socket.off('delete_comment', handleDeleteComment);
      socket.off('show_comment', handleShowComment);
      socket.io.off('reconnect_failed', handleReconnectFailed);

      if (joined && socket.connected) {
        socket.emit('leave_post', postId);
      }
      releaseCommentSocket();
    };
  }, [postId, enabled, focused, appActive]);

  return status;
}

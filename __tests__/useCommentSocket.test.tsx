import React from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { io } from 'socket.io-client';
import { useCommentSocket, type CommentSocketCallbacks } from '../src/hooks/useCommentSocket';
import { resetCommentSocketForTest } from '../src/socket/socket.client';
import type { SocketStatus } from '../src/socket/socket.models';

type Handler = (...args: unknown[]) => void;

function createFakeSocket() {
  const listeners = new Map<string, Set<Handler>>();
  const managerListeners = new Map<string, Set<Handler>>();
  const add = (map: Map<string, Set<Handler>>, event: string, fn: Handler) => {
    if (!map.has(event)) {
      map.set(event, new Set());
    }
    map.get(event)!.add(fn);
  };
  const remove = (map: Map<string, Set<Handler>>, event: string, fn: Handler) => {
    map.get(event)?.delete(fn);
  };
  const trigger = (map: Map<string, Set<Handler>>, event: string, ...args: unknown[]) => {
    for (const fn of [...(map.get(event) ?? [])]) {
      fn(...args);
    }
  };

  const socket = {
    connected: false,
    connect: jest.fn(() => {
      socket.connected = true;
      trigger(listeners, 'connect');
    }),
    disconnect: jest.fn(() => {
      socket.connected = false;
    }),
    emit: jest.fn(),
    on: jest.fn((event: string, fn: Handler) => add(listeners, event, fn)),
    off: jest.fn((event: string, fn: Handler) => remove(listeners, event, fn)),
    io: {
      on: jest.fn((event: string, fn: Handler) => add(managerListeners, event, fn)),
      off: jest.fn((event: string, fn: Handler) => remove(managerListeners, event, fn)),
    },
    trigger(event: string, ...args: unknown[]) {
      trigger(listeners, event, ...args);
    },
    triggerManager(event: string, ...args: unknown[]) {
      trigger(managerListeners, event, ...args);
    },
    listenerCount(event: string) {
      return listeners.get(event)?.size ?? 0;
    },
  };
  return socket;
}

let mockSocket = createFakeSocket();

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => mockSocket),
}));

let lastStatus: SocketStatus = 'idle';

function Harness({
  postId,
  callbacks,
  enabled = true,
}: {
  postId: number;
  callbacks: CommentSocketCallbacks;
  enabled?: boolean;
}) {
  lastStatus = useCommentSocket(postId, callbacks, enabled);
  return null;
}

function makeCallbacks(): CommentSocketCallbacks {
  return {
    onNewComment: jest.fn(),
    onUpdateComment: jest.fn(),
    onDeleteComment: jest.fn(),
    onShowComment: jest.fn(),
    onReconnectSync: jest.fn(),
  };
}

let appStateHandler: ((state: AppStateStatus) => void) | null = null;
const removeAppListener = jest.fn();

beforeEach(() => {
  mockSocket = createFakeSocket();
  resetCommentSocketForTest();
  lastStatus = 'idle';
  jest.clearAllMocks();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    appStateHandler = handler;
    return { remove: removeAppListener };
  });
});

afterEach(() => {
  resetCommentSocketForTest();
  jest.restoreAllMocks();
});

test('connects, joins room, cleans up listeners, leaves room, and disconnects on unmount', async () => {
  const callbacks = makeCallbacks();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Harness postId={9} callbacks={callbacks} />);
  });

  expect(io).toHaveBeenCalledTimes(1);
  expect(mockSocket.emit).toHaveBeenCalledWith('join_post', 9);
  expect(lastStatus).toBe('connected');
  expect(mockSocket.listenerCount('new_comment')).toBe(1);

  await ReactTestRenderer.act(async () => {
    tree.unmount();
  });

  expect(mockSocket.emit).toHaveBeenCalledWith('leave_post', 9);
  expect(mockSocket.listenerCount('new_comment')).toBe(0);
  expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
});

test('rejoins room and triggers REST sync on reconnect', async () => {
  const callbacks = makeCallbacks();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Harness postId={9} callbacks={callbacks} />);
  });

  await ReactTestRenderer.act(async () => {
    mockSocket.connected = false;
    mockSocket.trigger('disconnect', 'transport close');
  });
  expect(lastStatus).toBe('reconnecting');

  await ReactTestRenderer.act(async () => {
    mockSocket.connected = true;
    mockSocket.trigger('connect');
  });
  expect(lastStatus).toBe('connected');
  expect(mockSocket.emit).toHaveBeenLastCalledWith('join_post', 9);
  expect(callbacks.onReconnectSync).toHaveBeenCalledTimes(1);

  await ReactTestRenderer.act(async () => tree.unmount());
});

test('leaves old post room on postId switch and ignores stale callbacks', async () => {
  const callbacks = makeCallbacks();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Harness postId={9} callbacks={callbacks} />);
  });
  await ReactTestRenderer.act(async () => {
    tree.update(<Harness postId={12} callbacks={callbacks} />);
  });

  expect(mockSocket.emit).toHaveBeenCalledWith('leave_post', 9);
  expect(mockSocket.emit).toHaveBeenCalledWith('join_post', 12);
  expect(mockSocket.listenerCount('new_comment')).toBe(1);

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('new_comment', { id: 0, content: 'invalid' });
  });
  expect(callbacks.onNewComment).not.toHaveBeenCalled();

  await ReactTestRenderer.act(async () => tree.unmount());
});

test('leaves and disconnects on background, reconnects and syncs on foreground without leaking connections', async () => {
  const callbacks = makeCallbacks();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Harness postId={9} callbacks={callbacks} />);
  });

  await ReactTestRenderer.act(async () => {
    appStateHandler?.('background');
  });
  expect(mockSocket.emit).toHaveBeenCalledWith('leave_post', 9);
  expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);

  await ReactTestRenderer.act(async () => {
    appStateHandler?.('active');
  });
  expect(mockSocket.connect).toHaveBeenCalledTimes(2);
  expect(callbacks.onReconnectSync).toHaveBeenCalledTimes(1);

  await ReactTestRenderer.act(async () => tree.unmount());
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Harness postId={9} callbacks={callbacks} />);
  });
  await ReactTestRenderer.act(async () => tree.unmount());
  expect(mockSocket.disconnect).toHaveBeenCalledTimes(3);
});

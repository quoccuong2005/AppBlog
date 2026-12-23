import React from 'react';
import { Text, TextInput } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { NavigationContext } from '@react-navigation/native';
import { commentApi } from '../src/api/comment.api';
import type { Comment, CommentPage } from '../src/api/comment.models';
import { CommentSection } from '../src/components/comments/CommentSection';

type Handler = (...args: unknown[]) => void;

function createFakeSocket() {
  const listeners = new Map<string, Set<Handler>>();
  const managerListeners = new Map<string, Set<Handler>>();
  const socket = {
    connected: false,
    connect: jest.fn(() => {
      socket.connected = true;
      for (const fn of [...(listeners.get('connect') ?? [])]) fn();
    }),
    disconnect: jest.fn(() => {
      socket.connected = false;
    }),
    emit: jest.fn(),
    on: jest.fn((event: string, fn: Handler) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(fn);
    }),
    off: jest.fn((event: string, fn: Handler) => {
      listeners.get(event)?.delete(fn);
    }),
    io: {
      on: jest.fn((event: string, fn: Handler) => {
        if (!managerListeners.has(event)) managerListeners.set(event, new Set());
        managerListeners.get(event)!.add(fn);
      }),
      off: jest.fn((event: string, fn: Handler) => {
        managerListeners.get(event)?.delete(fn);
      }),
    },
    trigger(event: string, ...args: unknown[]) {
      for (const fn of [...(listeners.get(event) ?? [])]) fn(...args);
    },
    triggerManager(event: string, ...args: unknown[]) {
      for (const fn of [...(managerListeners.get(event) ?? [])]) fn(...args);
    },
  };
  return socket;
}

let mockSocket = createFakeSocket();

jest.mock('socket.io-client', () => ({
  io: jest.fn(() => mockSocket),
}));

jest.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    state: {
      status: 'signedIn',
      user: { id: 1, name: 'An', email: 'an@test.local', role: 'user' },
    },
  }),
}));

const baseComment: Comment = {
  id: 10,
  postId: 9,
  authorId: 2,
  parentId: null,
  content: 'Bình luận gốc',
  authorName: 'Bình',
  authorAvatar: null,
  hidden: false,
  createdAt: '2026-12-16T09:00:00.000Z',
  updatedAt: '2026-12-16T09:00:00.000Z',
  replies: [],
};

function makePage(items: Comment[], total: number): CommentPage {
  return { items, total, page: 1, limit: 20, hasNext: false };
}

let tree: ReactTestRenderer.ReactTestRenderer;

// The header shows "Bình luận" + a muted count; its accessibility label keeps "Bình luận (N)".
function headerLabel() {
  return tree.root
    .findAllByProps({ accessibilityRole: 'header' })
    .map(node => node.props.accessibilityLabel)
    .join(' ');
}

function allText() {
  return tree.root
    .findAllByType(Text)
    .map(node => node.props.children)
    .flat()
    .join(' ');
}

beforeEach(() => {
  mockSocket = createFakeSocket();
  jest.clearAllMocks();
});

afterEach(async () => {
  if (tree) {
    await ReactTestRenderer.act(async () => tree.unmount());
  }
  jest.restoreAllMocks();
});

test('syncs new_comment, nested reply, update_comment, delete_comment, show_comment and preserves draft', async () => {
  const newItem: Comment = {
    ...baseComment,
    id: 11,
    authorId: 3,
    authorName: 'Chi',
    content: 'Bình luận realtime',
  };
  const replyItem: Comment = {
    ...baseComment,
    id: 12,
    authorId: 4,
    parentId: 10,
    authorName: 'Dũng',
    content: 'Trả lời realtime',
  };
  const editedItem: Comment = { ...baseComment, content: 'Bình luận đã sửa' };

  const listSpy = jest
    .spyOn(commentApi, 'list')
    .mockResolvedValueOnce(makePage([baseComment], 1))
    .mockResolvedValueOnce(makePage([baseComment], 1)) // sync after first join
    .mockResolvedValueOnce(makePage([baseComment, newItem], 2))
    .mockResolvedValueOnce(
      makePage([{ ...baseComment, replies: [replyItem] }, newItem], 3),
    )
    .mockResolvedValueOnce(
      makePage([{ ...editedItem, replies: [replyItem] }, newItem], 3),
    )
    .mockResolvedValueOnce(makePage([newItem], 1))
    .mockResolvedValueOnce(makePage([baseComment, newItem], 2));

  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false} />);
  });

  const input = tree.root.findByType(TextInput);
  await ReactTestRenderer.act(async () => {
    input.props.onChangeText('Bản nháp đang viết');
  });

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('new_comment', {
      id: 10,
      content: 'Bình luận gốc',
      parent_id: null,
      created_at: '2026-12-16T09:00:00.000Z',
      user_name: 'Bình',
      user_avatar: null,
    });
  });
  expect(listSpy).toHaveBeenCalledTimes(2);

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('new_comment', {
      id: 11,
      content: 'Bình luận realtime',
      parent_id: null,
      created_at: '2026-12-16T09:05:00.000Z',
      user_name: 'Chi',
      user_avatar: null,
    });
  });
  expect(allText()).toContain('Bình luận realtime');
  expect(headerLabel()).toContain('Bình luận (2)');
  expect(tree.root.findByType(TextInput).props.value).toBe('Bản nháp đang viết');

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('new_comment', {
      id: 12,
      content: 'Trả lời realtime',
      parent_id: 10,
      created_at: '2026-12-16T09:06:00.000Z',
      user_name: 'Dũng',
      user_avatar: null,
    });
  });
  expect(allText()).toContain('Trả lời realtime');

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('update_comment', { id: 10, content: 'Bình luận đã sửa' });
  });
  expect(allText()).toContain('Bình luận đã sửa');

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('delete_comment', { id: 10 });
  });
  expect(headerLabel()).toContain('Bình luận (1)');

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('show_comment', { id: 10 });
  });
  expect(headerLabel()).toContain('Bình luận (2)');
});

test('coalesces events arriving during in-flight GET and mutation, and keeps REST working when socket unavailable', async () => {
  let resolveInitial!: (value: CommentPage) => void;
  let resolveCreate!: (value: void) => void;

  const listSpy = jest
    .spyOn(commentApi, 'list')
    .mockImplementationOnce(() => new Promise(resolve => { resolveInitial = resolve; }))
    .mockResolvedValueOnce(makePage([baseComment], 1))
    .mockResolvedValueOnce(
      makePage([baseComment, { ...baseComment, id: 20, content: 'Mới' }], 2),
    );

  jest.spyOn(commentApi, 'create').mockImplementationOnce(
    () => new Promise(resolve => { resolveCreate = resolve; }),
  );

  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<CommentSection postId={9} commentLocked={false} />);
  });

  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('new_comment', { id: 99, content: 'A', parent_id: null, created_at: '2026-01-01', user_name: 'X', user_avatar: null });
    mockSocket.trigger('new_comment', { id: 100, content: 'B', parent_id: null, created_at: '2026-01-01', user_name: 'Y', user_avatar: null });
  });
  await ReactTestRenderer.act(async () => {
    resolveInitial(makePage([baseComment], 1));
  });
  expect(listSpy).toHaveBeenCalledTimes(2);

  await ReactTestRenderer.act(async () => {
    mockSocket.triggerManager('reconnect_failed');
  });
  // Connection state is no longer shown to readers; REST keeps working below.
  expect(allText()).not.toMatch(/realtime|kết nối/i);

  const input = tree.root.findByType(TextInput);
  await ReactTestRenderer.act(async () => {
    input.props.onChangeText('Mới');
  });
  const sendBtn = tree.root.findAll(n => n.props.accessibilityLabel === 'Gửi bình luận' && typeof n.props.onPress === 'function')[0];
  ReactTestRenderer.act(() => {
    sendBtn.props.onPress();
  });
  await ReactTestRenderer.act(async () => {
    mockSocket.trigger('new_comment', { id: 20, content: 'Mới', parent_id: null, created_at: '2026-01-01', user_name: 'An', user_avatar: null });
    resolveCreate();
  });

  expect(listSpy).toHaveBeenCalledTimes(3);
  expect(headerLabel()).toContain('Bình luận (2)');
});

test('runs one REST sync after first join and after blur to focus, without duplicate requests', async () => {
  const listSpy = jest.spyOn(commentApi, 'list').mockResolvedValue(makePage([baseComment], 1));
  const listeners = new Map<string, Set<() => void>>();
  let focused = true;
  const navigation = {
    isFocused: () => focused,
    addListener: (event: string, handler: () => void) => {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event)!.add(handler);
      return () => listeners.get(event)?.delete(handler);
    },
  } as unknown as React.ContextType<typeof NavigationContext>;
  const fire = (event: string) => { for (const handler of listeners.get(event) ?? []) handler(); };
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<NavigationContext.Provider value={navigation}><CommentSection postId={9} commentLocked={false} /></NavigationContext.Provider>);
  });
  expect(listSpy).toHaveBeenCalledTimes(2); // initial GET, then post-join snapshot
  await ReactTestRenderer.act(async () => { focused = false; fire('blur'); });
  expect(listSpy).toHaveBeenCalledTimes(2);
  await ReactTestRenderer.act(async () => { focused = true; fire('focus'); });
  expect(listSpy).toHaveBeenCalledTimes(3);
  await ReactTestRenderer.act(async () => { fire('focus'); mockSocket.trigger('connect'); });
  expect(listSpy).toHaveBeenCalledTimes(3);
});

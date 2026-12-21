import {
  normalizeEntityId,
  parseCommentIdEvent,
  parseNewCommentEvent,
  parseUpdateCommentEvent,
} from '../src/socket/socket.models';

test('normalizes valid numeric and string IDs and rejects invalid IDs', () => {
  expect(normalizeEntityId(12)).toBe(12);
  expect(normalizeEntityId('42')).toBe(42);
  expect(normalizeEntityId('abc-1')).toBe('abc-1');
  expect(normalizeEntityId(0)).toBeNull();
  expect(normalizeEntityId(-1)).toBeNull();
  expect(normalizeEntityId('   ')).toBeNull();
  expect(normalizeEntityId(null)).toBeNull();
});

test('parses valid new_comment payload and rejects malformed payloads', () => {
  expect(
    parseNewCommentEvent({
      id: '15',
      content: '  Bình luận mới  ',
      parent_id: '3',
      created_at: '2026-12-16T10:00:00.000Z',
      user_name: 'An',
      user_avatar: null,
    }),
  ).toEqual({
    id: 15,
    content: 'Bình luận mới',
    parent_id: 3,
    created_at: '2026-12-16T10:00:00.000Z',
    user_name: 'An',
    user_avatar: null,
  });

  expect(parseNewCommentEvent({ id: 0, content: 'x', created_at: '2026-01-01' })).toBeNull();
  expect(parseNewCommentEvent({ id: 1, content: '   ', created_at: '2026-01-01' })).toBeNull();
  expect(parseNewCommentEvent({ id: 1, content: 'ok' })).toBeNull();
  expect(parseNewCommentEvent({ id: 1, content: 'ok', parent_id: 0, created_at: '2026-01-01' })).toBeNull();
});

test('parses update_comment and delete/show comment payloads', () => {
  expect(parseUpdateCommentEvent({ id: '8', content: '  Đã sửa  ' })).toEqual({
    id: 8,
    content: 'Đã sửa',
  });
  expect(parseUpdateCommentEvent({ id: 8, content: '' })).toBeNull();

  expect(parseCommentIdEvent({ id: '9' })).toEqual({ id: 9 });
  expect(parseCommentIdEvent({ id: null })).toBeNull();
});

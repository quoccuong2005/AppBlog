import React from 'react';
import {Text, View} from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import type {Comment} from '../src/api/comment.models';
import {CommentItem, MAX_INDENT_DEPTH} from '../src/components/comments/CommentItem';
import {TextButton} from '../src/components/ui';
import {ActionSheet} from '../src/components/feed/ActionSheet';

const node = (id: number, authorName: string, replies: Comment[] = [], parentId: number | null = null, authorId: number = id): Comment => ({
  id, postId: 9, parentId, authorId, authorName, authorAvatar: null, content: `c${id}`,
  createdAt: null, updatedAt: null, hidden: false, replies,
});
const noop = () => {};
type Props = Partial<React.ComponentProps<typeof CommentItem>>;
async function render(comment: Comment, props: Props = {}) {
  let screen!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    screen = ReactTestRenderer.create(<CommentItem comment={comment} viewerId={99} isAdmin={false} locked={false}
      onReply={noop} onEdit={noop} onDelete={noop} onHide={noop} onReport={noop} {...props} />);
  });
  return screen;
}
const buttons = (screen: ReactTestRenderer.ReactTestRenderer, label: string) =>
  screen.root.findAllByType(TextButton).filter(item => item.props.label === label);
// Secondary actions (Sửa / Ẩn / Báo cáo / Xóa) live in each comment's "…" menu.
const menuActions = (screen: ReactTestRenderer.ReactTestRenderer, label: string) =>
  screen.root.findAllByType(ActionSheet).flatMap(sheet => sheet.props.actions).filter(action => action.label === label);

test('d20f099: Reply is offered at every depth and passes the exact selected comment', async () => {
  const onReply = jest.fn();
  const tree = node(1, 'Root', [node(2, 'Child', [node(3, 'Grandchild', [], 2)], 1)]);
  const screen = await render(tree, {onReply});
  expect(buttons(screen, 'Trả lời')).toHaveLength(3);
  await ReactTestRenderer.act(async () => {buttons(screen, 'Trả lời')[2].props.onPress();});
  expect(onReply).toHaveBeenCalledWith(expect.objectContaining({id: 3, parentId: 2}));
  // Depth >= 2 replies open with an @mention of the replied-to author.
  const texts = screen.root.findAllByType(Text).map(item => item.props.children);
  expect(texts).toContain('@Child ');
  expect(texts).not.toContain('@Root ');
  await ReactTestRenderer.act(async () => screen.unmount());
});

test('renders a deep multi-level tree and stops indenting after MAX_INDENT_DEPTH', async () => {
  let tree = node(8, 'N8');
  for (let id = 7; id >= 1; id -= 1) tree = node(id, `N${id}`, [tree], id > 1 ? id - 1 : null);
  const screen = await render(tree);
  const contents = screen.root.findAllByType(Text).map(item => item.props.children);
  for (let id = 1; id <= 8; id += 1) expect(contents).toContain(`c${id}`);
  const cards = screen.root.findAllByType(View).filter(item => Array.isArray(item.props.style) && item.props.style.length === 2);
  const margins = cards.map(item => (item.props.style[1] ?? {}).marginLeft ?? 0);
  expect(margins.filter(value => value > 0)).toHaveLength(MAX_INDENT_DEPTH);
  await ReactTestRenderer.act(async () => screen.unmount());
});

test('hidden or locked comments offer no Reply; signed-out viewers get no actions', async () => {
  const hidden = {...node(1, 'Root'), hidden: true};
  let screen = await render(hidden);
  expect(buttons(screen, 'Trả lời')).toHaveLength(0);
  await ReactTestRenderer.act(async () => screen.unmount());
  screen = await render(node(1, 'Root'), {locked: true});
  expect(buttons(screen, 'Trả lời')).toHaveLength(0);
  await ReactTestRenderer.act(async () => screen.unmount());
  screen = await render(node(1, 'Root'), {viewerId: null});
  expect(screen.root.findAllByType(TextButton)).toHaveLength(0);
  await ReactTestRenderer.act(async () => screen.unmount());
});

test('d20f099 hide permission: comment author, post author and admin only', async () => {
  const comment = node(1, 'Root', [], null, 7);
  const cases: Array<[Props, boolean]> = [
    [{viewerId: 7}, true],                      // comment author
    [{viewerId: 5, postAuthorId: 5}, true],     // post author
    [{viewerId: 99, isAdmin: true}, true],      // admin
    [{viewerId: 99, postAuthorId: 5}, false],   // unrelated user
    [{viewerId: null, postAuthorId: 5}, false], // signed out
  ];
  for (const [props, allowed] of cases) {
    const screen = await render(comment, props);
    expect(menuActions(screen, 'Ẩn')).toHaveLength(allowed ? 1 : 0);
    await ReactTestRenderer.act(async () => screen.unmount());
  }
});

test('actions are disabled while a mutation is in flight', async () => {
  const screen = await render(node(1, 'Root', [], null, 7), {viewerId: 7, busy: true});
  const all = screen.root.findAllByType(TextButton);
  expect(all.length).toBeGreaterThan(0);
  expect(all.every(item => item.props.disabled === true)).toBe(true);
  const more = screen.root.findAll(item => item.props.accessibilityLabel === 'Tùy chọn bình luận của Root' && typeof item.props.onPress === 'function');
  expect(more.length).toBeGreaterThan(0);
  expect(more.every(item => item.props.disabled === true)).toBe(true);
  await ReactTestRenderer.act(async () => screen.unmount());
});

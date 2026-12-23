import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Text } from 'react-native';
import type { Category } from '../src/api/content.models';
import {
  CategoryDonut,
  donutSlices,
} from '../src/components/admin/CategoryDonut';
import { setReducedMotionOverride } from '../src/design/useReducedMotion';

const cat = (id: number, name: string, post_count: number): Category =>
  ({
    id,
    name,
    slug: `c-${id}`,
    description: null,
    post_count,
  } as Category);

function texts(tree: ReactTestRenderer.ReactTestRenderer): string[] {
  return tree.root
    .findAllByType(Text)
    .map(node => [node.props.children].flat().join(''));
}

beforeAll(() => setReducedMotionOverride(true));
afterAll(() => setReducedMotionOverride(null));

test('donutSlices drops empty categories, sorts and folds past the palette', () => {
  const many = Array.from({ length: 9 }, (_, i) =>
    cat(i + 1, `C${i + 1}`, i + 1),
  );
  const slices = donutSlices([cat(99, 'Rỗng', 0), ...many]);
  expect(slices).toHaveLength(8);
  expect(slices[0]).toMatchObject({ name: 'C9', count: 9 });
  expect(slices[7]).toMatchObject({ key: 'other', name: 'Khác (2)', count: 3 });
  expect(new Set(slices.map(s => s.color)).size).toBe(8);
});

test('hiding a category re-splits the ring and keeps one visible', async () => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <CategoryDonut
        categories={[
          cat(1, 'Backend', 3),
          cat(2, 'Help', 1),
          cat(3, 'Rỗng', 0),
        ]}
      />,
    );
  });
  expect(texts(tree)).toEqual(
    expect.arrayContaining(['4 bài', '2/2 chuyên mục']),
  );
  expect(texts(tree).join(' ')).toContain('1 chuyên mục chưa có bài');

  const chip = (label: string) =>
    tree.root.findAll(
      node =>
        node.props.accessibilityLabel === label &&
        typeof node.props.onPress === 'function',
    )[0];

  await ReactTestRenderer.act(async () =>
    chip('Backend, 3 bài').props.onPress(),
  );
  expect(texts(tree)).toEqual(
    expect.arrayContaining(['1 bài', '1/2 chuyên mục']),
  );
  expect(chip('Backend, 3 bài').props.accessibilityState).toEqual({
    checked: false,
  });

  // The last visible category cannot be hidden.
  await ReactTestRenderer.act(async () => chip('Help, 1 bài').props.onPress());
  expect(chip('Help, 1 bài').props.accessibilityState).toEqual({
    checked: true,
  });

  await ReactTestRenderer.act(async () => tree.unmount());
});

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {usePagedList} from '../src/hooks/usePagedList';

type Row = {id: number};
type Hook = ReturnType<typeof usePagedList<Row>>;

test('removes duplicate IDs within and across pages', async () => {
  const load = jest.fn()
    .mockResolvedValueOnce({items: [{id: 1}, {id: 1}, {id: 2}], hasNext: true})
    .mockResolvedValueOnce({items: [{id: 2}, {id: 3}, {id: 3}], hasNext: false});
  const result = {current: null as unknown as Hook};
  function Probe() {
    result.current = usePagedList<Row>(load);
    return null;
  }
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Probe />);
  });
  expect(result.current.items.map(item => item.id)).toEqual([1, 2]);
  await ReactTestRenderer.act(async () => result.current.loadMore());
  expect(result.current.items.map(item => item.id)).toEqual([1, 2, 3]);
  expect(load.mock.calls.map(call => call[0])).toEqual([1, 2]);
  await ReactTestRenderer.act(async () => tree.unmount());
});

test('an empty page ends paging even if the adapter reports hasNext, and pageSize is passed as limit', async () => {
  const load = jest.fn()
    .mockResolvedValueOnce({items: [{id: 1}], hasNext: true})
    .mockResolvedValueOnce({items: [], hasNext: true});
  const result = {current: null as unknown as Hook};
  function Probe() {
    result.current = usePagedList<Row>(load, '', 10);
    return null;
  }
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<Probe />);
  });
  await ReactTestRenderer.act(async () => result.current.loadMore());
  await ReactTestRenderer.act(async () => result.current.loadMore());
  await ReactTestRenderer.act(async () => result.current.loadMore());
  expect(load).toHaveBeenCalledTimes(2);
  expect(load.mock.calls.map(call => call[1])).toEqual([10, 10]);
  expect(result.current.items.map(item => item.id)).toEqual([1]);
  await ReactTestRenderer.act(async () => tree.unmount());
});

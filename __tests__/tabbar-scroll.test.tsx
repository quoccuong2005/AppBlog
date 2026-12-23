/**
 * @format
 */

import React from 'react';
import { FlatList, Text } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import { StartupIntro } from '../src/components/StartupIntro';
import { endSession, publicClient } from '../src/api/client';
import { HideableTabBar } from '../src/navigation/HideableTabBar';

let mounted: ReactTestRenderer.ReactTestRenderer | undefined;
const textOf = (app: ReactTestRenderer.ReactTestInstance) =>
  app.findAllByType(Text).map(node => node.props.children);

const originalPublicAdapter = publicClient.defaults.adapter;
beforeEach(() => {
  publicClient.defaults.adapter = async config => ({
    data:
      config.url === '/categories'
        ? { categories: [] }
        : { posts: [], total: 0, page: 1, limit: 10 },
    config,
    headers: {},
    status: 200,
    statusText: 'OK',
  });
});
afterEach(async () => {
  publicClient.defaults.adapter = originalPublicAdapter;
  await ReactTestRenderer.act(async () => mounted?.unmount());
  mounted = undefined;
  await endSession();
});

function scroll(app: ReactTestRenderer.ReactTestRenderer, y: number) {
  const list = app.root.findAllByType(FlatList)[0];
  return ReactTestRenderer.act(async () =>
    list.props.onScroll({
      nativeEvent: {
        contentOffset: { x: 0, y },
        contentSize: { width: 393, height: 4000 },
        layoutMeasurement: { width: 393, height: 800 },
      },
    }),
  );
}

/** The two layers of the floating bar: [tab bar, round "+"]. */
function layers(app: ReactTestRenderer.ReactTestRenderer) {
  const bar = app.root.findByType(HideableTabBar);
  // Each animated layer also renders a host View with the same props: keep
  // the outer ones.
  return bar
    .findAll(
      node =>
        typeof node.type !== 'string' &&
        node.props.accessibilityElementsHidden !== undefined &&
        node.props.pointerEvents !== undefined,
    )
    .filter((_, i) => i % 2 === 0);
}

test('scrolling the Home feed down swaps the tab bar for a round "+", scrolling up brings it back', async () => {
  let app!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    app = ReactTestRenderer.create(<App />);
    mounted = app;
  });
  await ReactTestRenderer.act(async () =>
    app.root.findByType(StartupIntro).props.onFinish(),
  );

  let [bar, fab] = layers(app);
  expect(bar.props.accessibilityElementsHidden).toBe(false);
  expect(fab.props.pointerEvents).toBe('none');

  await scroll(app, 100);
  await scroll(app, 300);
  [bar, fab] = layers(app);
  expect(bar.props.accessibilityElementsHidden).toBe(true);
  expect(bar.props.pointerEvents).toBe('none');
  expect(fab.props.pointerEvents).toBe('auto');

  await scroll(app, 250);
  [bar, fab] = layers(app);
  expect(bar.props.accessibilityElementsHidden).toBe(false);
  expect(fab.props.pointerEvents).toBe('none');

  // The "+" opens Viết bài (a guest gets the sign-in prompt) and the bar returns.
  await scroll(app, 600);
  const plus = app.root
    .findByType(HideableTabBar)
    .findAll(
      node =>
        node.props.accessibilityLabel === 'Viết bài' &&
        typeof node.props.onPress === 'function',
    )
    .pop();
  await ReactTestRenderer.act(async () => plus!.props.onPress());
  expect(textOf(app.root)).toContain('Đăng nhập để viết bài');
  [bar] = layers(app);
  expect(bar.props.accessibilityElementsHidden).toBe(false);
});

import React from 'react';
import {FlatList} from 'react-native';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import ReactTestRenderer from 'react-test-renderer';
import {likedPostApi} from '../src/api/likedPost.api';
import {parseFeedPost} from '../src/api/feed.models';
import {Button} from '../src/components/ui';
import type {RootStackParams} from '../src/navigation/types';
import {LikedPostsScreen} from '../src/screens/LikedPostsScreen';

// The post rows can like from the list; in the app they always sit under the
// AuthProvider, which this screen test does not mount.
jest.mock('../src/auth/useRequireSignIn', () => ({
  useRequireSignIn: () => () => true,
}));

const Stack = createNativeStackNavigator<RootStackParams>();
const post = parseFeedPost({id: 7, title: 'Bài test', slug: 'bai-test'});
let tree: ReactTestRenderer.ReactTestRenderer;

function DetailStub({navigation}: {navigation: {goBack: () => void}}) {
  return <Button label="Quay lại" onPress={() => navigation.goBack()} />;
}

async function renderScreen() {
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(
      <NavigationContainer>
        <Stack.Navigator initialRouteName="LikedPosts" screenOptions={{headerShown: false}}>
          <Stack.Screen name="LikedPosts" component={LikedPostsScreen} />
          <Stack.Screen name="PostDetail" component={DetailStub} />
        </Stack.Navigator>
      </NavigationContainer>,
    );
  });
}

afterEach(async () => {
  if (tree) await ReactTestRenderer.act(async () => tree.unmount());
  jest.restoreAllMocks();
});

test('opens liked post and refreshes list after returning from detail', async () => {
  const list = jest.spyOn(likedPostApi, 'list')
    .mockResolvedValueOnce({items: [post], hasNext: false})
    .mockResolvedValueOnce({items: [], hasNext: false});
  await renderScreen();
  await ReactTestRenderer.act(async () => {});
  expect(list).toHaveBeenCalledTimes(1);
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(1);
  const card = tree.root.findByType(FlatList).props.renderItem({item: post, index: 0});
  await ReactTestRenderer.act(async () => card.props.onPress(post));
  await ReactTestRenderer.act(async () =>
    tree.root.findByType(DetailStub).findByType(Button).props.onPress(),
  );
  expect(list).toHaveBeenCalledTimes(2);
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(0);
});

test('shows an error, retries, and supports pull refresh', async () => {
  const list = jest.spyOn(likedPostApi, 'list')
    .mockRejectedValueOnce(new Error('Mất kết nối'))
    .mockResolvedValueOnce({items: [post], hasNext: false})
    .mockResolvedValueOnce({items: [], hasNext: false});
  await renderScreen();
  await ReactTestRenderer.act(async () => {});
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(0);
  const retry = tree.root.findAllByProps({label: 'Thử lại'})[0];
  expect(retry).toBeDefined();
  await ReactTestRenderer.act(async () => retry.props.onPress());
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(1);
  await ReactTestRenderer.act(async () =>
    tree.root.findByType(FlatList).props.onRefresh(),
  );
  expect(tree.root.findByType(FlatList).props.data).toHaveLength(0);
  expect(list).toHaveBeenCalledTimes(3);
});

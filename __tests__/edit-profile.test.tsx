import React from 'react';
import { launchImageLibrary } from 'react-native-image-picker';
import ReactTestRenderer from 'react-test-renderer';
import { apiClient, endSession, startSession } from '../src/api/client';
import { Avatar, Field } from '../src/components/ui';
import { EditProfileScreen } from '../src/screens/profile/ProfileScreens';

const currentAvatar = 'https://example.com/avatar.jpg';
const mockRefreshUser = jest.fn(async () => {});

jest.mock('../src/auth/AuthContext', () => ({
  useAuth: () => ({
    state: { user: { name: 'Cuong Nguyen', avatar: currentAvatar, bio: '' } },
    refreshUser: mockRefreshUser,
  }),
}));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));

test.each([true, false])(
  'updates the avatar only when a photo was selected (%s)',
  async selected => {
    const originalAdapter = apiClient.defaults.adapter;
    const updateProfile = jest.fn();
    const goBack = jest.fn();
    let screen: ReactTestRenderer.ReactTestRenderer | undefined;
    type Props = React.ComponentProps<typeof EditProfileScreen>;

    apiClient.defaults.adapter = async config => {
      if (config.url === '/users/me' && config.method === 'patch') {
        updateProfile(JSON.parse(config.data));
      }
      return { config, status: 200, statusText: 'OK', headers: {}, data: {} };
    };
    jest
      .mocked(launchImageLibrary)
      .mockResolvedValueOnce(
        selected
          ? { assets: [{ type: 'image/png', base64: 'aW1hZ2U=' }] }
          : { didCancel: true },
      );

    try {
      await startSession({
        accessToken: 'test-access',
        refreshToken: 'test-refresh',
      });
      await ReactTestRenderer.act(async () => {
        screen = ReactTestRenderer.create(
          <EditProfileScreen
            navigation={{ goBack } as unknown as Props['navigation']}
            route={{ key: 'edit-profile', name: 'EditProfile' }}
          />,
        );
      });
      const root = screen!.root;
      expect(root.findAllByType(Field).map(node => node.props.label)).toEqual([
        'Tên hiển thị',
        'Giới thiệu',
      ]);
      const choosePhoto = root.findAll(
        node =>
          node.props.accessibilityLabel === 'Chọn ảnh đại diện' &&
          typeof node.props.onPress === 'function',
      )[0];
      await ReactTestRenderer.act(async () => choosePhoto.props.onPress());

      const avatar = 'data:image/png;base64,aW1hZ2U=';
      expect(root.findByType(Avatar).props.uri).toBe(
        selected ? avatar : currentAvatar,
      );
      const done = root.findAll(
        node =>
          node.props.accessibilityLabel === 'Lưu hồ sơ' &&
          typeof node.props.onPress === 'function',
      )[0];
      await ReactTestRenderer.act(async () => done.props.onPress());
      expect(updateProfile).toHaveBeenCalledWith({
        name: 'Cuong Nguyen',
        bio: '',
        ...(selected ? { avatar } : {}),
      });
      expect(goBack).toHaveBeenCalledTimes(1);
    } finally {
      await ReactTestRenderer.act(async () => screen?.unmount());
      apiClient.defaults.adapter = originalAdapter;
      await endSession();
    }
  },
);

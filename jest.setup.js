/* eslint-env jest */

jest.mock('react-native-keychain', () => ({
  ACCESSIBLE: { WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'when-unlocked' },
  getGenericPassword: jest.fn(async () => false),
  setGenericPassword: jest.fn(async () => ({ service: 'com.appblog.session' })),
  resetGenericPassword: jest.fn(async () => true),
}));

// Existing tests open the app as a returning user; the first-run welcome has
// its own tests that override this.
jest.mock('./src/storage/firstRun', () => ({
  hasSeenWelcome: jest.fn(async () => true),
  markWelcomeSeen: jest.fn(async () => {}),
}));

jest.mock('react-native-safe-area-context', () => {
  return require('react-native-safe-area-context/jest/mock').default;
});

jest.mock('react-native-video', () => ({
  __esModule: true,
  default: 'Video',
  ViewType: { TEXTURE: 'textureView' },
}));

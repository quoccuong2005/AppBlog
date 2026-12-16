import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import * as Keychain from 'react-native-keychain';
import {
  apiClient,
  endSession,
  publicClient,
  restoreSession,
  startSession,
  subscribeToSessionInvalidation,
} from '../src/api/client';

const expired = { accessToken: 'old-access', refreshToken: 'old-refresh' };
const next = { access_token: 'new-access', refresh_token: 'new-refresh' };

function reply(
  config: InternalAxiosRequestConfig,
  data: unknown,
  status = 200,
): AxiosResponse {
  return { config, data, status, statusText: String(status), headers: {} };
}

function unauthorized(config: InternalAxiosRequestConfig) {
  return new AxiosError(
    'Unauthorized',
    AxiosError.ERR_BAD_REQUEST,
    config,
    undefined,
    reply(config, {}, 401),
  );
}

afterEach(async () => {
  await endSession();
  jest.clearAllMocks();
});

test('production session uses its own Keychain service', async () => {
  await restoreSession();
  expect(Keychain.getGenericPassword).toHaveBeenCalledWith({
    service: 'com.appblog.session.production',
  });
  await startSession(expired);
  expect(Keychain.setGenericPassword).toHaveBeenCalledWith(
    'session',
    JSON.stringify(expired),
    expect.objectContaining({ service: 'com.appblog.session.production' }),
  );
});

test('concurrent unauthorized requests share one token refresh and both retry', async () => {
  const refreshAdapter = jest.fn(async (config: InternalAxiosRequestConfig) =>
    reply(config, next),
  );
  publicClient.defaults.adapter = refreshAdapter;
  apiClient.defaults.adapter = async config => {
    const authorization = config.headers.get('Authorization');
    if (authorization !== 'Bearer new-access') {
      throw unauthorized(config);
    }
    return reply(config, config.url);
  };
  await startSession(expired);

  const responses = await Promise.all([
    apiClient.get('/auth/me'),
    apiClient.get('/notifications'),
  ]);
  expect(responses.map(response => response.data)).toEqual([
    '/auth/me',
    '/notifications',
  ]);
  expect(refreshAdapter).toHaveBeenCalledTimes(1);
  expect(JSON.parse(refreshAdapter.mock.calls[0][0].data)).toEqual({
    refresh_token: expired.refreshToken,
  });
  expect(Keychain.setGenericPassword).toHaveBeenLastCalledWith(
    'session',
    JSON.stringify({ accessToken: 'new-access', refreshToken: 'new-refresh' }),
    expect.anything(),
  );
});

test('rejected refresh clears stored tokens and invalidates the session', async () => {
  publicClient.defaults.adapter = async config => {
    throw unauthorized(config);
  };
  apiClient.defaults.adapter = async config => {
    throw unauthorized(config);
  };
  await startSession(expired);
  const listener = jest.fn();
  const unsubscribe = subscribeToSessionInvalidation(listener);
  try {
    await expect(apiClient.get('/auth/me')).rejects.toThrow('Unauthorized');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(Keychain.resetGenericPassword).toHaveBeenCalledWith({
      service: 'com.appblog.session.production',
    });
    await expect(apiClient.get('/admin/stats')).rejects.toThrow(
      'Bạn cần đăng nhập',
    );
  } finally {
    unsubscribe();
  }
});

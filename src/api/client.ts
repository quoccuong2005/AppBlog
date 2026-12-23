import axios, { type InternalAxiosRequestConfig } from 'axios';
import * as Keychain from 'react-native-keychain';
import { API_URL, APP_DATA_MODE } from './config';
import { parseTokens, record, type SessionTokens } from './models';

const SERVICE = `com.appblog.session.${APP_DATA_MODE}`;
const options = {
  baseURL: API_URL,
  timeout: 15000,
  headers: { Accept: 'application/json' },
};
export const publicClient = axios.create(options);
export const apiClient = axios.create(options);

type AuthRequest = InternalAxiosRequestConfig & {
  sessionRevision?: number;
  retried?: boolean;
};

let session: SessionTokens | null = null;
let revision = 0;
let storage = Promise.resolve();
let refresh: { revision: number; promise: Promise<SessionTokens> } | undefined;
const invalidationListeners = new Set<() => void>();

function persist(tokens: SessionTokens | null) {
  const update = storage.then(async () => {
    if (tokens) {
      const result = await Keychain.setGenericPassword(
        'session',
        JSON.stringify(tokens),
        {
          service: SERVICE,
          accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        },
      );
      if (!result) {
        throw new Error('Không thể lưu phiên đăng nhập trên thiết bị.');
      }
    } else {
      await Keychain.resetGenericPassword({ service: SERVICE });
    }
  });
  storage = update.catch(() => {});
  return update;
}

export async function restoreSession() {
  await storage;
  const stored = await Keychain.getGenericPassword({ service: SERVICE });
  if (!stored) {
    return false;
  }
  try {
    session = parseTokens(JSON.parse(stored.password));
    revision += 1;
    return true;
  } catch {
    await persist(null);
    return false;
  }
}

export async function startSession(tokens: SessionTokens) {
  const currentRevision = ++revision;
  await persist(tokens);
  if (revision === currentRevision) {
    session = tokens;
  }
}

export async function endSession() {
  const old = session;
  revision += 1;
  session = null;
  await persist(null);
  return old;
}

/**
 * Client for public reads (feed, post detail, categories). Signed in, it is
 * `apiClient`, so the server can add per-user fields such as `is_liked`;
 * as a guest it is `publicClient`, with no token and no refresh.
 */
export function readClient() {
  return session ? apiClient : publicClient;
}

export function subscribeToSessionInvalidation(listener: () => void) {
  invalidationListeners.add(listener);
  return () => {
    invalidationListeners.delete(listener);
  };
}

async function invalidateSession() {
  const removal = endSession();
  invalidationListeners.forEach(listener => listener());
  await removal;
}

export function statusOf(error: unknown) {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const payload = record(error.response?.data);
    if (typeof payload.message === 'string' && payload.message.trim()) {
      return payload.message;
    }
    if (typeof payload.error === 'string' && payload.error.trim()) {
      return payload.error;
    }
    if (!error.response) {
      return 'Không kết nối được với máy chủ. Kiểm tra mạng và thử lại.';
    }
    if (error.response.status === 403) {
      return 'Tài khoản của bạn không có quyền thực hiện thao tác này.';
    }
    return 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.';
  }
  return error instanceof Error
    ? error.message
    : 'Có lỗi xảy ra. Vui lòng thử lại.';
}

function refreshSession(tokens: SessionTokens, currentRevision: number) {
  if (refresh?.revision === currentRevision) {
    return refresh.promise;
  }
  const promise = publicClient
    .post('/auth/refresh-token', { refresh_token: tokens.refreshToken })
    .then(async ({ data }) => {
      const next = parseTokens(data);
      if (currentRevision !== revision) {
        publicClient
          .post('/auth/logout', { refresh_token: next.refreshToken })
          .catch(() => {});
        throw new Error('Phiên đăng nhập đã thay đổi.');
      }
      session = next;
      await persist(next);
      return next;
    })
    .catch(async error => {
      const status = statusOf(error);
      if (
        currentRevision === revision &&
        (status === 400 || status === 401 || status === 403)
      ) {
        await invalidateSession();
      }
      throw error;
    })
    .finally(() => {
      if (refresh?.revision === currentRevision) {
        refresh = undefined;
      }
    });
  refresh = { revision: currentRevision, promise };
  return promise;
}

apiClient.interceptors.request.use((request: AuthRequest) => {
  if (
    request.sessionRevision !== undefined &&
    request.sessionRevision !== revision
  ) {
    throw new Error('Phiên đăng nhập đã thay đổi.');
  }
  if (!session) {
    throw new Error('Bạn cần đăng nhập để tiếp tục.');
  }
  request.sessionRevision = revision;
  request.headers.set('Authorization', `Bearer ${session.accessToken}`);
  return request;
});

apiClient.interceptors.response.use(
  response => {
    if ((response.config as AuthRequest).sessionRevision !== revision) {
      throw new Error('Phiên đăng nhập đã thay đổi.');
    }
    return response;
  },
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401) {
      throw error;
    }
    const request: AuthRequest | undefined = error.config;
    const tokens = session;
    if (
      !request ||
      !tokens ||
      request.sessionRevision !== revision ||
      request.signal?.aborted
    ) {
      throw error;
    }
    if (request.retried) {
      if (
        request.headers.get('Authorization') === `Bearer ${tokens.accessToken}`
      ) {
        await invalidateSession();
      }
      throw error;
    }
    if (
      request.headers.get('Authorization') === `Bearer ${tokens.accessToken}`
    ) {
      await refreshSession(tokens, revision);
    }
    request.retried = true;
    return apiClient.request(request);
  },
);

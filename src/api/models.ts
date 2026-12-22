export type Role = 'user' | 'admin';
export type EntityId = number | string;

export interface User {
  id: EntityId;
  name: string;
  email: string;
  role: Role;
  avatar?: string | null;
  bio?: string | null;
  is_active?: boolean | number | string;
  created_at?: string;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export interface Page<T> {
  items: T[];
  hasNext: boolean;
}

export function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function responseData(value: unknown) {
  return record(value).data ?? value;
}

export function parseTokens(value: unknown): SessionTokens {
  const payload = record(responseData(value));
  const tokens = record(payload.tokens ?? payload);
  const accessToken = tokens.access_token ?? tokens.accessToken ?? tokens.token;
  const refreshToken = tokens.refresh_token ?? tokens.refreshToken;
  if (
    typeof accessToken !== 'string' ||
    !accessToken ||
    typeof refreshToken !== 'string' ||
    !refreshToken
  ) {
    throw new Error('Máy chủ không trả về phiên đăng nhập hợp lệ.');
  }
  return { accessToken, refreshToken };
}

export function parseUser(value: unknown): User {
  const payload = record(responseData(value));
  const user = record(payload.user ?? payload);
  if (
    (typeof user.id !== 'number' && typeof user.id !== 'string') ||
    typeof user.name !== 'string' ||
    typeof user.email !== 'string' ||
    (user.role !== 'user' && user.role !== 'admin')
  ) {
    throw new Error('Không đọc được thông tin tài khoản từ máy chủ.');
  }
  return user as unknown as User;
}

export function parsePage<T>(
  value: unknown,
  key: string,
  page: number,
  limit: number,
  { stopOnShortPage = false } = {},
): Page<T> {
  const data = responseData(value);
  const payload = record(data);
  const items = Array.isArray(data) ? data : payload[key] ?? payload.items;
  if (!Array.isArray(items)) {
    throw new Error('Máy chủ trả về danh sách không hợp lệ.');
  }
  const pagination = record(payload.pagination ?? record(value).pagination);
  const total = Number(payload.total ?? pagination.total);
  const totalPages = Number(
    payload.totalPages ?? pagination.totalPages ?? pagination.total_pages,
  );
  const pageSize = Number(payload.limit ?? pagination.limit) || limit;
  const hasPageCount = Number.isFinite(totalPages);
  const hasMore = hasPageCount
    ? page < totalPages
    : Number.isFinite(total)
    ? page * pageSize < total
    : items.length >= pageSize;
  // A short page can override a stale total when the API gives no page count.
  const hasNext = hasMore && (!stopOnShortPage ||
    (items.length > 0 && (hasPageCount || items.length >= pageSize)));
  return { items: items as T[], hasNext };
}

export function isTrue(value: unknown) {
  return (
    value === true ||
    value === 1 ||
    value === 'true' ||
    value === '1' ||
    value === 't'
  );
}

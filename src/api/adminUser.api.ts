import { apiClient } from './client';
import {
  parsePage,
  record,
  responseData,
  type EntityId,
  type User,
} from './models';

export interface AdminStats {
  users: number;
  posts: number;
  comments: number;
  pendingPosts: number;
  pendingReports: number;
}

function count(value: unknown) {
  if (
    (typeof value === 'number' ||
      (typeof value === 'string' && value.trim())) &&
    Number.isFinite(Number(value))
  ) {
    return Number(value);
  }
  throw new Error('Máy chủ trả về số liệu thống kê không hợp lệ.');
}

export const adminUserApi = {
  async stats(signal: AbortSignal): Promise<AdminStats> {
    const { data } = await apiClient.get('/admin/stats', { signal });
    const payload = record(responseData(data));
    const stats = record(payload.stats ?? payload);
    return {
      users: count(stats.total_users),
      posts: count(stats.total_posts),
      comments: count(stats.total_comments),
      pendingPosts: count(stats.pending_posts),
      pendingReports: count(stats.pending_reports),
    };
  },
  async list(page: number, limit: number, search: string, signal: AbortSignal) {
    const { data } = await apiClient.get('/admin/users', {
      params: { page, limit, search: search || undefined },
      signal,
    });
    return parsePage<User>(data, 'users', page, limit);
  },
  async toggleActive(id: EntityId) {
    const { data } = await apiClient.patch(
      `/admin/users/${encodeURIComponent(String(id))}/toggle-active`,
    );
    const payload = record(responseData(data));
    return record(payload.user).is_active ?? payload.is_active;
  },
};

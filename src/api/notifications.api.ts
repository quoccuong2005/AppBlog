import { apiClient } from './client';
import { parsePage, type EntityId } from './models';

export interface Notification {
  id: EntityId;
  title: string;
  message: string;
  is_read: boolean | number | string;
  created_at?: string;
}

export const notificationsApi = {
  async list(page: number, limit: number, signal: AbortSignal) {
    const { data } = await apiClient.get('/notifications', {
      params: { page, limit },
      signal,
    });
    return parsePage<Notification>(data, 'notifications', page, limit);
  },
  async read(id: EntityId) {
    await apiClient.patch(
      `/notifications/${encodeURIComponent(String(id))}/read`,
    );
  },
  async readAll() {
    await apiClient.patch('/notifications/read-all');
  },
};

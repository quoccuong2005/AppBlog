import { apiClient } from './client';
import { isTrue, parsePage, record, responseData, type EntityId } from './models';

export interface Notification {
  id: EntityId;
  title: string;
  message: string;
  type?: string;
  ref_id?: EntityId | null;
  is_read: boolean | number | string;
  created_at?: string;
}

export type ReportResult = {
  kind: 'report';
  report_id: number;
  status: 'resolved' | 'dismissed' | null;
  target_type: 'post' | 'comment' | null;
  reason: string | null;
};

type NotificationTarget =
  | { kind: 'comment'; slug: string; comment_id: number }
  | ReportResult;

export function notificationReference(value: unknown): number | undefined {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

function parseTarget(data: unknown): NotificationTarget {
  const target = record(record(responseData(data)).target);
  const commentId = notificationReference(target.comment_id);
  if (target.kind === 'comment' && commentId && typeof target.slug === 'string' && target.slug) {
    return { kind: 'comment', comment_id: commentId, slug: target.slug };
  }
  const reportId = notificationReference(target.report_id);
  if (target.kind === 'report' && reportId) {
    return {
      kind: 'report',
      report_id: reportId,
      status: target.status === 'resolved' || target.status === 'dismissed' ? target.status : null,
      target_type: target.target_type === 'comment' || target.target_type === 'post'
        ? target.target_type
        : null,
      reason: typeof target.reason === 'string' ? target.reason : null,
    };
  }
  throw new Error('Máy chủ trả về chi tiết thông báo không hợp lệ.');
}

async function list(page: number, limit: number, signal: AbortSignal) {
  const { data } = await apiClient.get('/notifications', {
    params: { page, limit },
    signal,
  });
  const payload = record(responseData(data));
  const envelope = record(data);
  const count =
    payload.unread_count ??
    payload.unreadCount ??
    envelope.unread_count ??
    envelope.unreadCount;
  const unreadCount =
    typeof count === 'number' ||
    (typeof count === 'string' && /^\d+$/.test(count))
      ? Number(count)
      : undefined;
  return {
    ...parsePage<Notification>(data, 'notifications', page, limit),
    unreadCount:
      unreadCount !== undefined &&
      Number.isSafeInteger(unreadCount) &&
      unreadCount >= 0
        ? unreadCount
        : undefined,
  };
}

export const notificationsApi = {
  list,
  async target(id: EntityId, signal: AbortSignal) {
    const { data } = await apiClient.get(
      `/notifications/${encodeURIComponent(String(id))}/target`,
      { signal },
    );
    return parseTarget(data);
  },
  async unreadCount(signal: AbortSignal) {
    const seen = new Set<string>();
    let unread = 0;
    for (let page = 1; ; page += 1) {
      const result = await list(page, 20, signal);
      if (result.unreadCount !== undefined) {
        return result.unreadCount;
      }
      const previousSize = seen.size;
      for (const item of result.items) {
        const id = String(item.id);
        if (!seen.has(id)) {
          seen.add(id);
          if (!isTrue(item.is_read)) {
            unread += 1;
          }
        }
      }
      if (!result.hasNext || seen.size === previousSize) {
        return unread;
      }
    }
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

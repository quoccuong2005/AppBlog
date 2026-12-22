import {apiClient} from './client';
import {parseAdminCommentsPage} from './adminComment.models';
import type {EntityId} from './models';
import {guardedHasNext, rawArrayLength, rawTotal} from './pageGuard';
export const adminCommentApi = {
  /** GET /admin/comments: default limit 20, includes replies and hidden comments (d20f099). */
  async list(page: number, limit: number, postId: string, signal: AbortSignal) {
    const {data} = await apiClient.get('/admin/comments', {params:{page, limit, post_id: postId || undefined}, signal});
    const result = parseAdminCommentsPage(data, page, limit);
    return {items: result.items, hasNext: guardedHasNext(rawArrayLength(data, 'comments'), page, limit, rawTotal(data))};
  },
  /** Admin delete emits no Socket.IO event (d20f099); open PostDetail screens sync via REST on focus/refresh. */
  async remove(id: EntityId) {
    await apiClient.delete(`/admin/comments/${encodeURIComponent(String(id))}`);
  },
};

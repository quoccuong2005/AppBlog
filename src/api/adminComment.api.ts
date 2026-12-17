import {apiClient} from './client';
import {parseAdminCommentsPage} from './adminComment.models';
import type {EntityId} from './models';
export const adminCommentApi = {
  async list(page: number, limit: number, postId: string, signal: AbortSignal) {
    const {data} = await apiClient.get('/admin/comments', {params:{page, post_id: postId || undefined}, signal});
    return parseAdminCommentsPage(data,page,limit);
  },
  async remove(id: EntityId) {
    await apiClient.delete(`/admin/comments/${encodeURIComponent(String(id))}`);
  },
};

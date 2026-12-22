import { apiClient, publicClient } from './client';
import { parseCommentPage, type CreateCommentRequest, type EditCommentRequest, type ReportCommentRequest } from './comment.models';
import type { EntityId } from './models';

const idPath = (id: EntityId) => encodeURIComponent(String(id));
export const commentApi = {
  async list(postId: EntityId, page = 1, limit = 20, signal?: AbortSignal, focusCommentId?: number) {
    const {data} = await publicClient.get(`/posts/${idPath(postId)}/comments`, {
      params: {page, limit, ...(focusCommentId === undefined ? {} : {focus_comment_id: focusCommentId})},
      signal,
    });
    return parseCommentPage(data, page, limit);
  },
  async create(postId: EntityId, body: CreateCommentRequest) {
    await apiClient.post(`/posts/${idPath(postId)}/comments`, body);
  },
  async edit(id: EntityId, body: EditCommentRequest) {
    await apiClient.patch(`/comments/${idPath(id)}`, body);
  },
  async remove(id: EntityId) {
    await apiClient.delete(`/comments/${idPath(id)}`);
  },
  async toggleHide(id: EntityId) {
    await apiClient.patch(`/comments/${idPath(id)}/hide`);
  },
  async report(id: EntityId, body: ReportCommentRequest) {
    await apiClient.post(`/comments/${idPath(id)}/report`, body);
  },
};

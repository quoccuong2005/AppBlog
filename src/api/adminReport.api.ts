import {apiClient} from './client';
import {parseAdminReportsPage, type ResolveReportRequest} from './adminReport.models';
import type {EntityId} from './models';
import {guardedHasNext, rawArrayLength, rawTotal} from './pageGuard';
export const adminReportApi = {
  /** GET /admin/reports: default limit 20 (d20f099). */
  async list(page: number, limit: number, status: string, signal: AbortSignal) {
    const {data} = await apiClient.get('/admin/reports', {params:{page, limit, status: status === 'all' ? undefined : status}, signal});
    const result = parseAdminReportsPage(data, page, limit);
    return {items: result.items, hasNext: guardedHasNext(rawArrayLength(data, 'reports'), page, limit, rawTotal(data))};
  },
  /** Resolution (incl. hide_comment/delete_comment) emits no Socket.IO event (d20f099). */
  async resolve(id: EntityId, body: ResolveReportRequest) {
    await apiClient.patch(`/admin/reports/${encodeURIComponent(String(id))}/resolve`, body);
  },
};

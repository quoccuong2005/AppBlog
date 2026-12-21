import {apiClient} from './client';
import {parseAdminReportsPage, type ResolveReportRequest} from './adminReport.models';
import type {EntityId} from './models';
export const adminReportApi = {
  async list(page: number, limit: number, status: string, signal: AbortSignal) {
    const {data} = await apiClient.get('/admin/reports', {params:{page, status: status === 'all' ? undefined : status}, signal});
    return parseAdminReportsPage(data,page,limit);
  },
  async resolve(id: EntityId, body: ResolveReportRequest) {
    await apiClient.patch(`/admin/reports/${encodeURIComponent(String(id))}/resolve`, body);
  },
};

import {parsePage, record, type EntityId, type Page} from './models';

export type ReportTargetType = 'post' | 'comment';
export type ReportStatus = 'pending' | 'resolved' | 'dismissed';
export type ResolveAction = 'dismiss' | 'delete_post' | 'hide_post' | 'delete_comment' | 'hide_comment';
export interface AdminReport {
  id: EntityId;
  reporterId: EntityId | null;
  reporterName: string | null;
  targetType: ReportTargetType;
  targetId: EntityId;
  targetContent: string | null;
  targetAuthorName: string | null;
  reason: string;
  status: ReportStatus;
  createdAt: string | null;
  resolvedAt: string | null;
  adminNote: string | null;
}
export interface ResolveReportRequest { action: ResolveAction; admin_note?: string; }
export function adminEntityId(value: unknown): EntityId | null {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim()) && Number(value) > 0) return value.trim();
  return null;
}
export function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}
export function parseAdminReport(value: unknown): AdminReport {
  const raw = record(value);
  const reporter = record(raw.reporter ?? raw.user);
  const target = record(raw.target ?? raw.post ?? raw.comment);
  const id = adminEntityId(raw.id);
  const targetId = adminEntityId(raw.target_id ?? raw.post_id ?? raw.comment_id ?? target.id);
  const targetType = raw.target_type ?? (adminEntityId(raw.post_id) !== null ? 'post' : adminEntityId(raw.comment_id) !== null ? 'comment' : null);
  const status = raw.status;
  if (id === null || targetId === null || (targetType !== 'post' && targetType !== 'comment') ||
      (status !== 'pending' && status !== 'resolved' && status !== 'dismissed') || typeof raw.reason !== 'string') {
    throw new Error('Máy chủ trả về báo cáo không hợp lệ.');
  }
  return {
    id, targetId, targetType, status, reason: raw.reason,
    reporterId: adminEntityId(raw.reporter_id ?? raw.user_id ?? reporter.id),
    reporterName: optionalText(raw.reporter_name ?? raw.user_name ?? reporter.name),
    targetContent: optionalText(raw.target_content ?? raw.post_title ?? raw.comment_content ?? target.title ?? target.content),
    targetAuthorName: optionalText(raw.target_author_name ?? raw.author_name ?? record(target.author).name),
    createdAt: optionalText(raw.created_at),
    resolvedAt: optionalText(raw.resolved_at),
    adminNote: optionalText(raw.admin_note),
  };
}
export function parseAdminReportsPage(value: unknown, page: number, limit: number): Page<AdminReport> {
  const result = parsePage<unknown>(value, 'reports', page, limit, {stopOnShortPage: true});
  return {items: result.items.map(parseAdminReport), hasNext: result.hasNext};
}
export function actionsForReport(type: ReportTargetType): ResolveAction[] {
  return type === 'post' ? ['dismiss','hide_post','delete_post'] : ['dismiss','hide_comment','delete_comment'];
}

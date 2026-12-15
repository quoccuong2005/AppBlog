// [TV2] Định dạng hiển thị cho bài viết.
import type { PostStatus } from '../api/feed.models';

export const STATUS_LABEL: Record<PostStatus, string> = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Bị từ chối',
  hidden: 'Đã ẩn',
};

export function formatDate(iso: string | null) {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(
    date.getMonth() + 1,
  )}/${date.getFullYear()}`;
}

export function timeAgo(iso: string | null, now = Date.now()) {
  if (!iso) {
    return '';
  }
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) {
    return '';
  }
  const seconds = (now - time) / 1000;
  if (seconds < 60) {
    return 'Vừa xong';
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)} phút trước`;
  }
  if (seconds < 86400) {
    return `${Math.floor(seconds / 3600)} giờ trước`;
  }
  if (seconds < 86400 * 7) {
    return `${Math.floor(seconds / 86400)} ngày trước`;
  }
  return formatDate(iso);
}

export function compactNumber(value: number) {
  const n = Number(value) || 0;
  const short = (x: number) => x.toFixed(1).replace(/\.0$/, '');
  if (n >= 1_000_000) {
    return `${short(n / 1_000_000)}M`;
  }
  if (n >= 1000) {
    return `${short(n / 1000)}K`;
  }
  return String(n);
}

/** Nội dung có thể là HTML (từ web editor) hoặc văn bản thuần. */
export function toHtml(content: string) {
  if (/<\/?[a-z][\s\S]*>/i.test(content)) {
    return content;
  }
  const escaped = content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .split(/\n{2,}/)
    .map(paragraph => `<p>${paragraph.replace(/\n/g, '<br/>')}</p>`)
    .join('');
}

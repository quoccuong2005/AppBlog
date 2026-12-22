// [TV2] Định dạng hiển thị cho bài viết.
import MarkdownIt from 'markdown-it';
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

/**
 * Bài từ web editor là HTML. Chỉ coi là HTML khi nội dung mở đầu bằng một thẻ
 * thật hoặc có thẻ đóng của khối, để `List<String>` hay `a<b và c>d` trong bài
 * thường không bị hiểu nhầm thành thẻ.
 */
const HTML_START =
  /^\s*<(p|div|h[1-6]|ul|ol|li|blockquote|pre|table|figure|img|br|hr|section|article|span|strong|em|b|i|u|a|code)(\s[^>]*)?\/?>/i;
const HTML_BLOCK_END = /<\/(p|div|h[1-6]|ul|ol|li|blockquote|pre|table)>/i;

export function isHtmlContent(content: string) {
  return HTML_START.test(content) || HTML_BLOCK_END.test(content);
}

const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  typographer: false,
});

function codeBlock(code: string, lang: string) {
  const attr = lang ? ` data-lang="${markdown.utils.escapeHtml(lang)}"` : '';
  return `<pre${attr}>${markdown.utils.escapeHtml(
    code.replace(/\n$/, ''),
  )}</pre>\n`;
}

markdown.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  return codeBlock(token.content, token.info.trim().split(/\s+/)[0] ?? '');
};
markdown.renderer.rules.code_block = (tokens, idx) =>
  codeBlock(tokens[idx].content, '');

const FENCE = /^\s{0,3}(```|~~~)/;

function tableRow(cells: string[]) {
  return `| ${cells
    .map(cell => cell.trim().replace(/\|/g, '\\|') || ' ')
    .join(' | ')} |`;
}

/**
 * Bảng dán từ Excel/Google Sheets là các dòng ngăn bằng Tab. Hai dòng liền
 * nhau trở lên có cùng số cột (>= 2) được đổi thành bảng Markdown; dòng đầu là
 * tiêu đề. Không đụng tới nội dung trong khối code.
 */
export function tabsToTables(content: string) {
  const lines = content.split('\n');
  const out: string[] = [];
  let inFence = false;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (FENCE.test(line)) {
      inFence = !inFence;
    }
    const cols = line.split('\t').length;
    if (!inFence && cols >= 2) {
      let end = i + 1;
      while (
        end < lines.length &&
        !FENCE.test(lines[end]) &&
        lines[end].split('\t').length === cols
      ) {
        end += 1;
      }
      if (end - i >= 2) {
        const rows = lines.slice(i, end).map(row => row.split('\t'));
        out.push(
          '',
          tableRow(rows[0]),
          tableRow(rows[0].map(() => '---')),
          ...rows.slice(1).map(tableRow),
          '',
        );
        i = end;
        continue;
      }
    }
    out.push(line);
    i += 1;
  }
  return out.join('\n');
}

/** Nội dung bài: HTML từ web editor giữ nguyên, còn lại hiển thị như Markdown. */
export function toHtml(content: string) {
  if (isHtmlContent(content)) {
    return content;
  }
  return markdown.render(tabsToTables(content.replace(/\r\n?/g, '\n')));
}

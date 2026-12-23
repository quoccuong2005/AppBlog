// [TV2] Định dạng hiển thị cho bài viết.
import MarkdownIt from 'markdown-it';
import type { StateInline } from 'markdown-it';
import type { PostStatus } from '../api/feed.models';
import { latexToHtml } from './latex';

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
  /^\s*<(p|div|h[1-6]|ul|ol|li|blockquote|pre|table|figure|img|section|article)(\s[^>]*)?\/?>/i;
const HTML_BLOCK_END = /<\/(p|div|h[1-6]|ul|ol|li|blockquote|pre|table)>/i;
/** Dấu hiệu khối Markdown: tiêu đề #, danh sách, trích dẫn, khối code, bảng. */
const MARKDOWN_SIGNAL = /^(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|```|~~~|\|.*\|\s*$)/m;

/**
 * Bài từ web editor là HTML (mở đầu bằng thẻ khối như <p>, <h2>). Bài Markdown
 * có chèn vài thẻ HTML (<u>, <mark>, <details>…) vẫn là Markdown.
 */
export function isHtmlContent(content: string) {
  if (HTML_START.test(content)) {
    return true;
  }
  return HTML_BLOCK_END.test(content) && !MARKDOWN_SIGNAL.test(content);
}

/** Thẻ HTML được phép trong bài Markdown; thẻ khác hiện nguyên văn như chữ. */
const ALLOWED_TAGS = new Set([
  'b',
  'strong',
  'i',
  'em',
  'u',
  'ins',
  's',
  'del',
  'strike',
  'mark',
  'sup',
  'sub',
  'small',
  'kbd',
  'code',
  'br',
  'hr',
  'span',
  'details',
  'summary',
  'p',
  'div',
  'blockquote',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'pre',
  'center',
  'img',
]);
const VOID_TAGS = new Set(['br', 'hr', 'img']);
const SAFE_STYLE =
  /^\s*(color|background-color)\s*:\s*(#[0-9a-f]{3,8}|[a-z]{3,20}|rgba?\(\s*[\d.\s,%]+\))\s*$/i;
const TAG = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*?)(\/?)>/g;

function escapeText(value: string) {
  return value.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * Giữ các thẻ định dạng an toàn (không thuộc tính, trừ `style` màu chữ/màu nền
 * trên <span>, <mark>); thẻ khác như <script>, <iframe>, <img onerror> bị
 * đổi thành chữ thường.
 */
export function sanitizeHtml(fragment: string) {
  let out = '';
  let last = 0;
  for (const match of fragment.matchAll(TAG)) {
    const start = match.index ?? 0;
    out += escapeText(fragment.slice(last, start));
    last = start + match[0].length;
    const [, closing, rawName, attrs] = match;
    const name = rawName.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) {
      out += escapeText(match[0]);
      continue;
    }
    if (closing) {
      out += VOID_TAGS.has(name) ? '' : `</${name}>`;
      continue;
    }
    if (name === 'img') {
      // Chỉ giữ src là địa chỉ web đầy đủ hoặc ảnh base64, và alt; bỏ mọi
      // thuộc tính khác (onerror, onload…).
      const attr = (key: string) => {
        const found = attrs.match(
          new RegExp(
            `\\b${key}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s"'>]+))`,
            'i',
          ),
        );
        return (found?.[2] ?? found?.[3] ?? found?.[4] ?? '').trim();
      };
      const src = attr('src');
      const alt = attr('alt').replace(/"/g, '&quot;');
      const safeSrc = /^(https?:\/\/|data:image\/)/i.test(src)
        ? ` src="${src.replace(/"/g, '%22')}"`
        : '';
      out += `<img${safeSrc}${alt ? ` alt="${alt}"` : ''}>`;
      continue;
    }
    let style = '';
    if (name === 'span' || name === 'mark') {
      const raw = attrs.match(/style\s*=\s*("([^"]*)"|'([^']*)')/i);
      const safe = (raw?.[2] ?? raw?.[3] ?? '')
        .split(';')
        .filter(rule => SAFE_STYLE.test(rule))
        .map(rule => rule.trim())
        .join('; ');
      style = safe ? ` style="${safe}"` : '';
    }
    out += VOID_TAGS.has(name) ? `<${name}>` : `<${name}${style}>`;
  }
  return out + escapeText(fragment.slice(last));
}

const markdown = new MarkdownIt({
  // Thẻ HTML trong bài được lọc qua sanitizeHtml (renderer bên dưới).
  html: true,
  linkify: true,
  breaks: true,
  typographer: false,
});
// "www.google.com", "blog.vn/abc" cũng thành link bấm được, như markdown.org.
// Link không có https:// chỉ nhận vài đuôi tên miền phổ biến, để tên file
// (README.md, main.rs) và tên thư viện (Socket.IO, Next.js) không thành link.
markdown.linkify
  .set({ fuzzyLink: true, fuzzyEmail: true })
  .tlds(['com', 'net', 'org', 'vn', 'edu', 'gov', 'info'], false);

/**
 * Cú pháp mở rộng hay gặp trên các trình Markdown (markdown.org, Obsidian,
 * Typora…): ==tô sáng==, ^chỉ số trên^, ~chỉ số dưới~. Nội dung bên trong
 * không có dấu cách ở hai đầu và không xuống dòng.
 */
function wrapRule(marker: string, tag: string) {
  return (state: StateInline, silent: boolean) => {
    const start = state.pos;
    const src = state.src;
    if (!src.startsWith(marker, start)) {
      return false;
    }
    // "~~gạch~~" là gạch ngang, không phải chỉ số dưới.
    if (marker === '~' && src[start + 1] === '~') {
      return false;
    }
    const end = src.indexOf(marker, start + marker.length);
    if (end <= start + marker.length) {
      return false;
    }
    const inner = src.slice(start + marker.length, end);
    if (/^\s|\s$|\n/.test(inner) || (marker !== '==' && /\s/.test(inner))) {
      return false;
    }
    if (!silent) {
      state.push(`${tag}_open`, tag, 1);
      const max = state.posMax;
      state.pos = start + marker.length;
      state.posMax = end;
      state.md.inline.tokenize(state);
      state.posMax = max;
      state.push(`${tag}_close`, tag, -1);
    }
    state.pos = end + marker.length;
    return true;
  };
}
markdown.inline.ruler.before('emphasis', 'mark', wrapRule('==', 'mark'));
markdown.inline.ruler.before('emphasis', 'sup', wrapRule('^', 'sup'));
markdown.inline.ruler.before('emphasis', 'sub', wrapRule('~', 'sub'));

function codeBlock(code: string, lang: string) {
  const attr = lang ? ` data-lang="${markdown.utils.escapeHtml(lang)}"` : '';
  return `<pre${attr}>${markdown.utils.escapeHtml(
    code.replace(/\n$/, ''),
  )}</pre>\n`;
}

markdown.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  const lang = token.info.trim().split(/\s+/)[0] ?? '';
  if (/^(math|latex|tex|katex)$/i.test(lang)) {
    return `<div class="math-block">${latexToHtml(token.content)}</div>\n`;
  }
  return codeBlock(token.content, lang);
};

/**
 * Công thức trong dòng $...$: sau $ mở và trước $ đóng không có dấu cách, $
 * đóng không đứng ngay trước chữ số. Nhờ vậy "giá $100 và $200" vẫn là chữ.
 */
function mathInline(state: StateInline, silent: boolean) {
  const start = state.pos;
  const src = state.src;
  if (
    src[start] !== '$' ||
    src[start + 1] === '$' ||
    /\s/.test(src[start + 1] ?? ' ')
  ) {
    return false;
  }
  let end = start + 1;
  for (;;) {
    end = src.indexOf('$', end);
    if (end < 0) {
      return false;
    }
    if (src[end - 1] !== '\\') {
      break;
    }
    end += 1;
  }
  const inner = src.slice(start + 1, end);
  if (
    !inner ||
    /\s$/.test(inner) ||
    inner.includes('\n') ||
    /\d/.test(src[end + 1] ?? '')
  ) {
    return false;
  }
  if (!silent) {
    const token = state.push('math_inline', 'span', 0);
    token.content = inner;
  }
  state.pos = end + 1;
  return true;
}
markdown.inline.ruler.before('escape', 'math_inline', mathInline);
markdown.renderer.rules.math_inline = (tokens, idx) =>
  `<span class="math">${latexToHtml(tokens[idx].content)}</span>`;
markdown.renderer.rules.html_inline = (tokens, idx) =>
  sanitizeHtml(tokens[idx].content);
markdown.renderer.rules.html_block = (tokens, idx) =>
  sanitizeHtml(tokens[idx].content);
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

const INVISIBLE = /[\u200B-\u200D\u2060\uFEFF\u00AD]/g;
const ODD_SPACES = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;
/**
 * Ký hiệu đầu dòng hay gặp khi dán từ Word, Notes, Facebook, web… Không gồm
 * gạch ngang – —, vì truyện tiếng Việt dùng nó mở đầu lời thoại.
 */
const BULLET = /^(\s*)[•●▪▫◦‣∙·○■□➢➤►▶]\s*(?=\S)/u;
const LIST_MARKER = /^\s*([-*+]|\d{1,2}[.)])\s/;
const NUMBER_PAREN = /^(\s*)\(?(\d{1,2})\)\s+(?=\S)/;
const BIG_NUMBER = /^(\s*)(\d{3,})\.(\s)/;
const SEPARATOR = /^\s*([-_*=─━—~])(\s*\1){2,}\s*$/u;
const HEADING_NO_SPACE = /^(#{1,6})([^\s#][^#]{0,78})$/;
const CALLOUT =
  /^(\s*>\s*)\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][+-]?\s*(.*)$/i;
const CALLOUT_LABEL: Record<string, string> = {
  NOTE: 'Ghi chú',
  TIP: 'Mẹo',
  IMPORTANT: 'Quan trọng',
  WARNING: 'Cảnh báo',
  CAUTION: 'Thận trọng',
};
const FOOTNOTE_DEF = /^\[\^([^\]\s]+)\]:\s*(.*)$/;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const EMOJI: Record<string, string> = {
  smile: '😄',
  grin: '😁',
  joy: '😂',
  wink: '😉',
  heart_eyes: '😍',
  thinking: '🤔',
  cry: '😢',
  sob: '😭',
  sunglasses: '😎',
  '+1': '👍',
  thumbsup: '👍',
  '-1': '👎',
  thumbsdown: '👎',
  clap: '👏',
  pray: '🙏',
  ok_hand: '👌',
  wave: '👋',
  muscle: '💪',
  eyes: '👀',
  heart: '❤️',
  fire: '🔥',
  star: '⭐',
  sparkles: '✨',
  tada: '🎉',
  rocket: '🚀',
  bulb: '💡',
  warning: '⚠️',
  x: '❌',
  white_check_mark: '✅',
  heavy_check_mark: '✔️',
  question: '❓',
  exclamation: '❗',
  memo: '📝',
  book: '📖',
  link: '🔗',
  pushpin: '📌',
  point_right: '👉',
  '100': '💯',
  coffee: '☕',
  bug: '🐛',
  lock: '🔒',
  calendar: '📅',
  chart: '📈',
};
const EMOJI_CODE = /:([a-z0-9_+-]+):/g;
const TASK = /^(\s*[-*+]\s+)\[( |x|X)\]\s+/;

/**
 * Làm gọn văn bản trước khi hiển thị, để nội dung gõ hay dán từ bất kỳ đâu
 * (Word, Notes, Facebook, trang web, ChatGPT…) đều ra bố cục dễ đọc. Chỉ đổi
 * cách hiển thị, không đổi nội dung đã lưu. Không đụng tới khối code ``` và
 * bảng Markdown.
 */
/** JSON dạng object/array hợp lệ thì trả về bản thụt lề 2 dấu cách, không thì null. */
export function prettyJson(source: string): string | null {
  const textValue = source.trim();
  if (!/^[[{]/.test(textValue) || !/[\]}]$/.test(textValue)) {
    return null;
  }
  try {
    const value: unknown = JSON.parse(textValue);
    if (value === null || typeof value !== 'object') {
      return null;
    }
    if (Object.keys(value).length === 0) {
      return null;
    }
    return JSON.stringify(value, null, 2);
  } catch {
    return null;
  }
}

const JSON_FENCE_LANGS = new Set(['', 'json', 'jsonc', 'json5']);
const MAX_JSON_LINES = 400;

/**
 * JSON dán vào bài (một dòng dài hay thụt lề lung tung) thành khối code `json`
 * thụt lề chuẩn; khối ```json đã có cũng được thụt lề lại nếu hợp lệ.
 */
function formatJsonBlocks(lines: string[]) {
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^\s{0,3}(```|~~~)\s*(\S*)/);
    if (fence) {
      let end = i + 1;
      while (end < lines.length && !lines[end].trim().startsWith(fence[1])) {
        end += 1;
      }
      const lang = fence[2].toLowerCase();
      const pretty =
        end < lines.length && JSON_FENCE_LANGS.has(lang)
          ? prettyJson(lines.slice(i + 1, end).join('\n'))
          : null;
      if (pretty) {
        out.push('```json', ...pretty.split('\n'), '```');
      } else {
        out.push(...lines.slice(i, Math.min(end + 1, lines.length)));
      }
      i = end + 1;
      continue;
    }
    if (/^\s*[[{]/.test(line)) {
      // Gom dòng tới khi thành JSON hợp lệ; chỉ thử parse ở dòng kết thúc
      // bằng } hoặc ] để văn bản dài mở đầu bằng [ không tốn công.
      let jsonEnd = -1;
      let pretty: string | null = null;
      for (
        let end = i;
        end < lines.length && end - i < MAX_JSON_LINES && !pretty;
        end += 1
      ) {
        if (end > i && FENCE.test(lines[end])) {
          break;
        }
        if (/[\]}]\s*$/.test(lines[end])) {
          pretty = prettyJson(lines.slice(i, end + 1).join('\n'));
          jsonEnd = end;
        }
      }
      if (pretty) {
        out.push('', '```json', ...pretty.split('\n'), '```', '');
        i = jsonEnd + 1;
        continue;
      }
    }
    out.push(line);
    i += 1;
  }
  return out;
}

function superscript(value: number) {
  return String(value)
    .split('')
    .map(digit => SUPERSCRIPT[Number(digit)])
    .join('');
}

/**
 * Chú thích kiểu [^1]: chỗ gọi thành số nhỏ ¹, phần định nghĩa gom xuống cuối
 * bài dưới mục "Chú thích", đánh số theo thứ tự xuất hiện.
 */
function moveFootnotes(lines: string[]) {
  const notes = new Map<string, string>();
  let inFence = false;
  const body = lines.filter(line => {
    if (FENCE.test(line)) {
      inFence = !inFence;
      return true;
    }
    const def = !inFence && line.match(FOOTNOTE_DEF);
    if (def) {
      notes.set(def[1], def[2]);
      return false;
    }
    return true;
  });
  if (notes.size === 0) {
    return lines;
  }
  const order: string[] = [];
  inFence = false;
  const out = body.map(line => {
    if (FENCE.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) {
      return line;
    }
    return line.replace(/\[\^([^\]\s]+)\]/g, (match, id: string) => {
      if (!notes.has(id)) {
        return match;
      }
      if (!order.includes(id)) {
        order.push(id);
      }
      return superscript(order.indexOf(id) + 1);
    });
  });
  const listed = [
    ...order,
    ...[...notes.keys()].filter(id => !order.includes(id)),
  ];
  out.push(
    '',
    '---',
    '',
    '**Chú thích**',
    '',
    ...listed.map((id, index) => `${index + 1}. ${notes.get(id)}`),
  );
  return out;
}

/** Khối công thức $$ … $$ (nhiều dòng hoặc một dòng) và \[ … \] thành ```math. */
function mathBlocks(lines: string[]) {
  const out: string[] = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (FENCE.test(line)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }
    const trimmed = line.trim();
    const single = !inFence && trimmed.match(/^\$\$(.+)\$\$$/);
    if (single) {
      out.push('```math', single[1].trim(), '```');
      continue;
    }
    const open = !inFence && (trimmed === '$$' || trimmed === '\\[');
    if (open) {
      const close = trimmed === '$$' ? '$$' : '\\]';
      const end = lines.findIndex((next, j) => j > i && next.trim() === close);
      if (end > i) {
        out.push('```math', ...lines.slice(i + 1, end), '```');
        i = end;
        continue;
      }
    }
    out.push(line);
  }
  return out;
}

export function tidyMarkdown(content: string) {
  const lines = formatJsonBlocks(
    content
      .replace(/\r\n?/g, '\n')
      .replace(INVISIBLE, '')
      .replace(ODD_SPACES, ' ')
      .split('\n'),
  );
  const prepared = moveFootnotes(mathBlocks(lines));
  const out: string[] = [];
  let inFence = false;
  for (const raw of prepared) {
    if (FENCE.test(raw)) {
      inFence = !inFence;
      out.push(raw.trimEnd());
      continue;
    }
    if (inFence) {
      out.push(raw);
      continue;
    }
    // Dòng dán từ Excel/Sheets (ngăn bằng Tab) để nguyên cho tabsToTables.
    if (/\S\t|\t\S/.test(raw)) {
      out.push(raw);
      continue;
    }
    let line = raw.replace(/[ \t]+$/, '');
    // Dòng kẻ ngang tự gõ (-----, ____, =====, ─────) thành đường phân cách,
    // không biến dòng chữ phía trên thành tiêu đề.
    if (SEPARATOR.test(line) && !line.includes('|')) {
      out.push('', '---', '');
      continue;
    }
    // Hộp ghi chú kiểu GitHub: > [!NOTE] thành trích dẫn có nhãn đậm.
    const callout = line.match(CALLOUT);
    if (callout) {
      const label = CALLOUT_LABEL[callout[2].toUpperCase()];
      out.push(`${callout[1]}**${callout[3] || label}**`);
      continue;
    }
    line = line
      .replace(EMOJI_CODE, (match, code: string) => EMOJI[code] ?? match)
      .replace(BULLET, '$1- ')
      .replace(NUMBER_PAREN, '$1$2. ')
      // "2024. Năm…" là câu văn, không phải danh sách đánh số từ 2024.
      .replace(BIG_NUMBER, '$1$2\\.$3')
      // Việc cần làm: hộp ☐/☑ thay cho dấu đầu dòng, như GitHub.
      .replace(TASK, (_m, _lead: string, mark: string) =>
        mark === ' ' ? '☐ ' : '☑ ',
      )
      .replace(HEADING_NO_SPACE, '$1 $2')
      // \**chữ\** : người viết muốn hiện nguyên hai dấu *, không phải nghiêng.
      .replace(/\\\*\*/g, '\\*\\*')
      // "** chữ đậm **" có khoảng trắng thừa thì Markdown không nhận.
      .replace(/\*\*[ \t]+([^*\n]+?)[ \t]+\*\*/g, '**$1**');
    // Thụt lề do dán từ Word/web khiến Markdown hiểu nhầm là khối code; chỉ
    // giữ thụt lề cho danh sách lồng nhau.
    if (/^[ \t]+\S/.test(line) && !LIST_MARKER.test(line)) {
      line = line.replace(/^[ \t]+/, '');
    }
    out.push(line);
  }
  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\n+$/g, '');
}

/** Nội dung bài: HTML từ web editor giữ nguyên, còn lại hiển thị như Markdown. */
export function toHtml(content: string) {
  if (isHtmlContent(content)) {
    return content;
  }
  return markdown.render(tabsToTables(tidyMarkdown(content)));
}

/**
 * A short plain-text preview of a post for list rows. The API's `excerpt` is
 * the start of the raw content (Markdown or HTML), so markup is dropped:
 * code blocks, math, tags, link targets, emphasis and heading markers.
 */
export function plainExcerpt(source: string | null | undefined, max = 220) {
  if (!source) {
    return '';
  }
  const plain = source
    .replace(/```[\s\S]*?(```|$)/g, ' ')
    .replace(/\$\$[\s\S]*?(\$\$|$)/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, '')
    .replace(/^\s*([-*_]\s*){3,}$/gm, ' ')
    .replace(/[*_~`|]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, max).trimEnd()}…` : plain;
}

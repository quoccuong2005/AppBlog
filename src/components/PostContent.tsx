// Hiển thị nội dung bài viết: HTML từ web editor hoặc Markdown (xem `toHtml`).
// Dùng chung cho PostDetail và phần "Xem trước" khi viết bài.
import React, {
  createContext,
  memo,
  useContext,
  useMemo,
  useState,
} from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import RenderHtml, {
  TChildrenRenderer,
  type CustomBlockRenderer,
  type MixedStyleRecord,
  type TNode,
} from 'react-native-render-html';
import { Icon } from '../design/Icon';
import { colors } from '../theme';
import { parseFlowchart } from '../utils/mermaid';
import { CodeHighlight, highlightLanguage } from './content/CodeHighlight';
import { MermaidDiagram } from './content/MermaidDiagram';
import { toHtml } from '../utils/postFormat';

/** Horizontal padding of the container, so code blocks and tables can run edge to edge. */
const BleedContext = createContext(0);

function childrenOf(node: TNode): readonly TNode[] {
  return node.children ?? [];
}

function collect(node: TNode, tag: string, out: TNode[] = []): TNode[] {
  for (const child of childrenOf(node)) {
    if (child.tagName === tag) {
      out.push(child);
    } else {
      collect(child, tag, out);
    }
  }
  return out;
}

function textOf(node: TNode): string {
  const data = (node as { data?: unknown }).data;
  if (typeof data === 'string') {
    return data;
  }
  return childrenOf(node).map(textOf).join('');
}

function alignOf(cell: TNode | undefined) {
  const style = cell?.attributes?.style ?? '';
  if (/text-align:\s*right/i.test(style)) {
    return styles.alignRight;
  }
  if (/text-align:\s*center/i.test(style)) {
    return styles.alignCenter;
  }
  return null;
}

const CodeBlockRenderer: CustomBlockRenderer = ({
  TDefaultRenderer,
  tnode,
  ...props
}) => {
  const bleed = useContext(BleedContext);
  const lang = tnode.attributes['data-lang'];
  const code = textOf(tnode);
  const chart = useMemo(
    () => (lang?.toLowerCase() === 'mermaid' ? parseFlowchart(code) : null),
    [lang, code],
  );
  if (chart) {
    return <MermaidDiagram chart={chart} />;
  }
  const language = highlightLanguage(lang);
  return (
    <View style={[styles.code, { marginHorizontal: -bleed }]}>
      {lang ? (
        <Text style={[styles.codeLang, { paddingHorizontal: bleed }]}>
          {lang}
        </Text>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: bleed }}
        accessibilityLabel={lang ? `Đoạn code ${lang}` : 'Đoạn code'}
      >
        {language ? (
          <CodeHighlight code={code} language={language} />
        ) : (
          <TDefaultRenderer tnode={tnode} {...props} />
        )}
      </ScrollView>
    </View>
  );
};

/**
 * Bảng dựng theo cột để các ô cùng cột tự bằng chiều rộng; mỗi ô một dòng nên
 * các hàng luôn thẳng nhau. Bảng rộng hơn màn hình thì vuốt ngang.
 * VoiceOver đọc cả bảng theo từng hàng qua accessibilityLabel.
 */
const TableRenderer: CustomBlockRenderer = ({ tnode }) => {
  const bleed = useContext(BleedContext);
  const rows = collect(tnode, 'tr').map(row =>
    childrenOf(row).filter(
      cell => cell.tagName === 'th' || cell.tagName === 'td',
    ),
  );
  const columnCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  if (!rows.length || !columnCount) {
    return null;
  }
  const label = rows
    .map(
      (cells, index) =>
        `Hàng ${index + 1}: ${cells
          .map(cell => textOf(cell).trim())
          .join(', ')}`,
    )
    .join('. ');
  const columns = Array.from({ length: columnCount }, (_, column) => column);

  return (
    <View
      accessible
      accessibilityLabel={`Bảng ${rows.length} hàng. ${label}`}
      style={[styles.table, { marginHorizontal: -bleed }]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.tableRow, { paddingHorizontal: bleed }]}
      >
        {columns.map(column => (
          <View key={column} style={styles.tableColumn}>
            {rows.map((cells, rowIndex) => {
              const cell = cells[column];
              const head = cell?.tagName === 'th';
              return (
                <View
                  key={rowIndex}
                  style={[
                    styles.cell,
                    head ? styles.headCell : null,
                    alignOf(cell),
                  ]}
                >
                  {cell ? (
                    <Text numberOfLines={1} style={styles.cellText}>
                      <TChildrenRenderer tchildren={cell.children} />
                    </Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

/** <details>: chạm vào dòng tóm tắt để mở/thu gọn phần nội dung. */
const DetailsRenderer: CustomBlockRenderer = ({ tnode }) => {
  const [open, setOpen] = useState(tnode.attributes.open !== undefined);
  const children = childrenOf(tnode);
  const summary = children.find(child => child.tagName === 'summary');
  const body = children.filter(child => child !== summary);
  const title = summary ? textOf(summary).trim() : 'Chi tiết';
  return (
    <View style={styles.details}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
        onPress={() => setOpen(value => !value)}
        style={styles.summary}
      >
        <Icon
          name={open ? 'chevron-down' : 'chevron-right'}
          size={18}
          color={colors.accentDark}
        />
        <Text style={styles.summaryText}>{title}</Text>
      </Pressable>
      {open ? (
        <View style={styles.detailsBody}>
          <TChildrenRenderer tchildren={body} />
        </View>
      ) : null}
    </View>
  );
};

/** Ảnh tải được: địa chỉ web đầy đủ hoặc ảnh nhúng base64. */
export function isLoadableImage(src: string | undefined) {
  return !!src && /^(https?:\/\/|data:image\/)/i.test(src.trim());
}

/**
 * Ảnh có đường dẫn tương đối hoặc rỗng (`![a](anh.png)`, `<img src="">`) bị
 * thư viện đổi thành about:///blank và iOS báo lỗi; hiện ô thay thế kèm chú
 * thích thay vì cố tải.
 */
const ImageRenderer: CustomBlockRenderer = ({
  TDefaultRenderer,
  tnode,
  ...props
}) => {
  const src = tnode.attributes.src;
  if (isLoadableImage(src)) {
    return <TDefaultRenderer tnode={tnode} {...props} />;
  }
  const alt = tnode.attributes.alt?.trim();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Không hiển thị được ảnh${alt ? `: ${alt}` : ''}`}
      style={styles.imageMissing}
    >
      <Icon name="image" size={18} color={colors.muted} />
      <Text style={styles.imageMissingText}>
        {alt ? `Không hiển thị được ảnh: ${alt}` : 'Không hiển thị được ảnh'}
      </Text>
    </View>
  );
};

const renderers = {
  pre: CodeBlockRenderer,
  table: TableRenderer,
  details: DetailsRenderer,
  img: ImageRenderer,
};

/**
 * Link http(s), mailto, tel mở bằng ứng dụng tương ứng; link tương đối hoặc
 * neo (#…) không có đích trong app thì báo rõ thay vì im lặng.
 */
export async function openContentLink(href: string) {
  if (!/^(https?:|mailto:|tel:)/i.test(href)) {
    Alert.alert(
      'Không mở được liên kết',
      `Liên kết "${href}" không phải địa chỉ web đầy đủ.`,
    );
    return;
  }
  try {
    await Linking.openURL(href);
  } catch {
    Alert.alert('Không mở được liên kết', href);
  }
}

const renderersProps = {
  a: { onPress: (_e: unknown, href: string) => openContentLink(href) },
};

const SYSTEM_FONTS = ['Menlo', 'Times New Roman'];

/** Công thức toán: chữ có chân như sách giáo khoa; khối $$ căn giữa. */
const classesStyles: MixedStyleRecord = {
  math: { fontFamily: 'Times New Roman', fontSize: 19 },
  'math-block': {
    fontFamily: 'Times New Roman',
    fontSize: 21,
    lineHeight: 30,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
};

/** Long-form reading style: system 17/27, the same as `text.reading`. */
const baseStyle = {
  fontSize: 17,
  lineHeight: 27,
  letterSpacing: -0.2,
  color: colors.ink,
};

const tagsStyles: MixedStyleRecord = {
  p: { marginTop: 0, marginBottom: 16 },
  h1: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 8,
  },
  h2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 8,
  },
  h3: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 6,
  },
  h4: { fontSize: 17, fontWeight: '700', marginTop: 8, marginBottom: 4 },
  h5: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 4,
  },
  h6: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: colors.muted,
    marginTop: 8,
    marginBottom: 4,
  },
  kbd: {
    fontFamily: 'Menlo',
    fontSize: 14,
    backgroundColor: colors.grouped,
  },
  a: {
    color: colors.accentDark,
    textDecorationLine: 'underline',
    textDecorationColor: colors.accent,
  },
  ul: { marginTop: 0, marginBottom: 16 },
  ol: { marginTop: 0, marginBottom: 16 },
  li: { marginBottom: 6 },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    paddingLeft: 16,
    marginLeft: 0,
    marginRight: 0,
    marginTop: 0,
    marginBottom: 16,
    // Upright text: Vietnamese italics are harder to read on small screens.
    color: colors.muted,
  },
  pre: {
    whiteSpace: 'pre',
    fontFamily: 'Menlo',
    color: colors.ink,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 0,
    marginBottom: 0,
  },
  code: {
    fontFamily: 'Menlo',
    backgroundColor: colors.grouped,
    color: colors.ink,
    fontSize: 15,
  },
  strong: { fontWeight: '700' },
  mark: { backgroundColor: '#FFEFA8', color: colors.ink },
  sup: { fontSize: 12 },
  sub: { fontSize: 12 },
  b: { fontWeight: '700' },
  em: { fontStyle: 'italic' },
  i: { fontStyle: 'italic' },
  u: { textDecorationLine: 'underline' },
  del: { textDecorationLine: 'line-through' },
  s: { textDecorationLine: 'line-through' },
  th: { fontWeight: '600' },
  img: { borderRadius: 12 },
  hr: {
    backgroundColor: colors.line,
    height: 1,
    marginTop: 8,
    marginBottom: 24,
  },
};

function PostContentView({
  content,
  width,
  bleed = 0,
}: {
  content: string;
  /** Width available to the text column. */
  width: number;
  /** Padding around the text column; code blocks and tables extend into it. */
  bleed?: number;
}) {
  const source = useMemo(() => ({ html: toHtml(content) }), [content]);
  return (
    <BleedContext.Provider value={bleed}>
      <RenderHtml
        contentWidth={width}
        source={source}
        baseStyle={baseStyle}
        tagsStyles={tagsStyles}
        classesStyles={classesStyles}
        renderers={renderers}
        renderersProps={renderersProps}
        systemFonts={SYSTEM_FONTS}
        enableExperimentalMarginCollapsing
      />
    </BleedContext.Provider>
  );
}

export const PostContent = memo(PostContentView);

const styles = StyleSheet.create({
  code: {
    backgroundColor: colors.grouped,
    paddingVertical: 12,
    marginBottom: 16,
  },
  imageMissing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: colors.grouped,
  },
  imageMissingText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  details: {
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#C7C7CC',
    overflow: 'hidden',
  },
  summary: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    backgroundColor: colors.grouped,
  },
  summaryText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    color: colors.ink,
  },
  detailsBody: { paddingHorizontal: 12, paddingTop: 12 },
  codeLang: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
    marginBottom: 6,
  },
  table: { marginBottom: 16 },
  tableRow: { flexDirection: 'row' },
  tableColumn: { flexDirection: 'column' },
  cell: {
    height: 38,
    justifyContent: 'center',
    paddingRight: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  headCell: { borderBottomWidth: 1, borderBottomColor: '#C7C7CC' },
  alignRight: { alignItems: 'flex-end' },
  alignCenter: { alignItems: 'center' },
  cellText: { fontSize: 15, lineHeight: 20, color: colors.ink },
});

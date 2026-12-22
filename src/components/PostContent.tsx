// Hiển thị nội dung bài viết: HTML từ web editor hoặc Markdown (xem `toHtml`).
// Dùng chung cho PostDetail và phần "Xem trước" khi viết bài.
import React, { createContext, memo, useContext, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import RenderHtml, {
  TChildrenRenderer,
  type CustomBlockRenderer,
  type MixedStyleRecord,
  type TNode,
} from 'react-native-render-html';
import { colors } from '../theme';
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
        <TDefaultRenderer tnode={tnode} {...props} />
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

const renderers = { pre: CodeBlockRenderer, table: TableRenderer };

const SYSTEM_FONTS = ['Menlo'];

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
    marginTop: 12,
    marginBottom: 8,
  },
  h2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  h3: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 6,
  },
  h4: { fontSize: 17, fontWeight: '700', marginTop: 8, marginBottom: 4 },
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
    fontStyle: 'italic',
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
        renderers={renderers}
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

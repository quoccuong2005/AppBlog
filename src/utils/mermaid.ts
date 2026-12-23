// Đọc sơ đồ Mermaid dạng flowchart/graph để vẽ bằng View trong app (không cần
// WebView). Loại sơ đồ khác (sequence, pie, gantt…) trả về null và được hiển
// thị như khối code.

export type NodeShape = 'box' | 'round' | 'circle' | 'database' | 'decision';

export interface FlowNode {
  id: string;
  label: string;
  shape: NodeShape;
}

export interface FlowEdge {
  from: string;
  to: string;
  label: string;
  dashed: boolean;
}

export interface Flowchart {
  nodes: FlowNode[];
  edges: FlowEdge[];
  /** Các tầng từ trên xuống: id nút theo thứ tự xuất hiện. */
  levels: string[][];
  /** Cạnh đi ngược lên hoặc trong cùng tầng (vòng lặp, phản hồi). */
  backEdges: FlowEdge[];
}

const HEADER = /^(flowchart|graph)\b/i;
const IGNORED =
  /^(subgraph|end\b|classDef|class\s|style\s|linkStyle|click\s|direction\s|%%)/i;
/** Hình nút: [( db )], (( tròn )), ([ viên thuốc ]), [[ ]], {{ }}, [ ], ( ), { }, > ]. */
const SHAPES: Array<[RegExp, NodeShape]> = [
  [/^\[\((.*?)\)\]/, 'database'],
  [/^\(\((.*?)\)\)/, 'circle'],
  [/^\(\[(.*?)\]\)/, 'round'],
  [/^\[\[(.*?)\]\]/, 'box'],
  [/^\{\{(.*?)\}\}/, 'decision'],
  [/^\[(.*?)\]/, 'box'],
  [/^\((.*?)\)/, 'round'],
  [/^\{(.*?)\}/, 'decision'],
  [/^>(.*?)\]/, 'box'],
];
/** Mũi tên: -->, ---, ==>, -.->, --o, --x, kèm nhãn |chữ| hoặc -- chữ -->. */
const ARROW =
  /^\s*(?:<?(?:--|==|-\.)\s*([^-=|>][^|>]*?)\s*(?:-->|==>|-\.->|---)|<?(-{2,}>?|={2,}>?|-\.+->?|--[ox]))\s*(?:\|([^|]*)\|)?\s*/;

function cleanLabel(raw: string) {
  return raw
    .trim()
    .replace(/^"(.*)"$/, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/&quot;/g, '"')
    .trim();
}

export function parseFlowchart(source: string): Flowchart | null {
  const lines = source
    .split(/\n|;/)
    .map(line => line.trim())
    .filter(Boolean);
  if (!lines.length || !HEADER.test(lines[0])) {
    return null;
  }
  const nodes = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];

  const readNode = (text: string): [FlowNode, string] | null => {
    const idMatch = text.match(/^\s*([\p{L}\p{N}_]+)/u);
    if (!idMatch) {
      return null;
    }
    const id = idMatch[1];
    let rest = text.slice(idMatch[0].length);
    let label: string | null = null;
    let shape: NodeShape = 'box';
    for (const [pattern, kind] of SHAPES) {
      const found = rest.match(pattern);
      if (found) {
        label = cleanLabel(found[1]);
        shape = kind;
        rest = rest.slice(found[0].length);
        break;
      }
    }
    const known = nodes.get(id);
    const node: FlowNode = known
      ? { ...known, ...(label !== null ? { label, shape } : null) }
      : { id, label: label ?? id, shape };
    nodes.set(id, node);
    return [node, rest];
  };

  for (const line of lines.slice(1)) {
    if (IGNORED.test(line)) {
      continue;
    }
    let rest = line;
    let previous: string[] = [];
    let pending: { label: string; dashed: boolean } | null = null;
    while (rest.trim()) {
      // "A & B --> C": nhiều nút một vế.
      const group: string[] = [];
      for (;;) {
        const read = readNode(rest);
        if (!read) {
          break;
        }
        group.push(read[0].id);
        rest = read[1];
        const amp = rest.match(/^\s*&\s*/);
        if (!amp) {
          break;
        }
        rest = rest.slice(amp[0].length);
      }
      if (!group.length) {
        break;
      }
      if (pending) {
        for (const from of previous) {
          for (const to of group) {
            edges.push({ from, to, ...pending });
          }
        }
      }
      previous = group;
      const arrow = rest.match(ARROW);
      if (!arrow) {
        break;
      }
      pending = {
        label: cleanLabel(arrow[1] ?? arrow[3] ?? ''),
        dashed: /\./.test(arrow[0]),
      };
      rest = rest.slice(arrow[0].length);
    }
  }
  if (!nodes.size) {
    return null;
  }

  // Tầng = khoảng cách ngắn nhất từ nút gốc (không có cạnh vào).
  const order = [...nodes.keys()];
  const incoming = new Set(edges.map(edge => edge.to));
  const roots = order.filter(id => !incoming.has(id));
  const level = new Map<string, number>();
  const queue = roots.length ? [...roots] : [order[0]];
  queue.forEach(id => level.set(id, 0));
  while (queue.length) {
    const id = queue.shift() as string;
    for (const edge of edges) {
      if (edge.from === id && !level.has(edge.to)) {
        level.set(edge.to, (level.get(id) ?? 0) + 1);
        queue.push(edge.to);
      }
    }
    if (!queue.length) {
      const orphan = order.find(node => !level.has(node));
      if (orphan) {
        level.set(orphan, 0);
        queue.push(orphan);
      }
    }
  }
  const depth = Math.max(...level.values());
  const levels = Array.from({ length: depth + 1 }, (_, index) =>
    order.filter(id => level.get(id) === index),
  );
  const backEdges = edges.filter(
    edge => (level.get(edge.to) ?? 0) !== (level.get(edge.from) ?? 0) + 1,
  );
  return {
    nodes: order.map(id => nodes.get(id) as FlowNode),
    edges,
    levels,
    backEdges,
  };
}

// Vẽ sơ đồ Mermaid dạng flowchart bằng View: các tầng từ trên xuống, nối bằng
// mũi tên; cạnh quay ngược (vòng lặp) liệt kê bên dưới. Hợp màn hình điện
// thoại hơn bố cục ngang của Mermaid gốc.
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../design/Icon';
import { colors } from '../../theme';
import type { FlowEdge, FlowNode, Flowchart } from '../../utils/mermaid';

function NodeBox({ node }: { node: FlowNode }) {
  return (
    <View
      style={[
        styles.node,
        node.shape === 'round' && styles.round,
        node.shape === 'circle' && styles.circle,
        node.shape === 'decision' && styles.decision,
      ]}
    >
      {node.shape === 'database' ? (
        <Icon name="database" size={14} color={colors.accentDark} />
      ) : null}
      <Text style={styles.nodeText}>{node.label}</Text>
    </View>
  );
}

function edgeText(edge: FlowEdge, label: (id: string) => string) {
  return `${label(edge.from)} → ${label(edge.to)}${
    edge.label ? ` (${edge.label})` : ''
  }`;
}

export function MermaidDiagram({ chart }: { chart: Flowchart }) {
  const byId = useMemo(
    () => new Map(chart.nodes.map(node => [node.id, node])),
    [chart],
  );
  const label = (id: string) => byId.get(id)?.label ?? id;
  const summary = chart.edges.map(edge => edgeText(edge, label)).join('. ');
  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityLabel={`Sơ đồ ${chart.nodes.length} bước. ${summary}`}
    >
      {chart.levels.map((row, index) => {
        // Nhãn trên mũi tên: nhãn của các cạnh từ tầng trước vào tầng này.
        const labels =
          index === 0
            ? []
            : chart.edges
                .filter(
                  edge =>
                    edge.label &&
                    row.includes(edge.to) &&
                    chart.levels[index - 1].includes(edge.from),
                )
                .map(edge => edge.label);
        return (
          <View key={row.join('|')} style={styles.level}>
            {index > 0 ? (
              <View style={styles.arrow}>
                <Icon name="arrow-down" size={18} color={colors.muted} />
                {labels.length ? (
                  <Text style={styles.edgeLabel}>{labels.join(' · ')}</Text>
                ) : null}
              </View>
            ) : null}
            <View style={styles.row}>
              {row.map(id => (
                <NodeBox key={id} node={byId.get(id) as FlowNode} />
              ))}
            </View>
          </View>
        );
      })}
      {chart.backEdges.length ? (
        <View style={styles.back}>
          {chart.backEdges.map(edge => (
            <View key={`${edge.from}-${edge.to}`} style={styles.backRow}>
              <Icon name="corner-up-left" size={14} color={colors.muted} />
              <Text style={styles.backText}>{edgeText(edge, label)}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    marginBottom: 16,
    borderRadius: 12,
    backgroundColor: colors.grouped,
  },
  level: { alignItems: 'center', alignSelf: 'stretch' },
  arrow: { alignItems: 'center', paddingVertical: 4 },
  edgeLabel: { fontSize: 12, lineHeight: 16, color: colors.muted },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  node: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 260,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7C7CC',
    backgroundColor: '#FFFFFF',
  },
  round: { borderRadius: 999 },
  circle: { borderRadius: 999, paddingHorizontal: 18 },
  decision: { borderColor: colors.accent, backgroundColor: '#F3F0FD' },
  nodeText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.ink,
    textAlign: 'center',
  },
  back: { alignSelf: 'stretch', gap: 4, marginTop: 12 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.muted },
});

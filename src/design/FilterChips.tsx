// [TV3] Filter chips. The selected chip is filled and announced as selected;
// it is never rendered as disabled (which used to look inactive).
import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { PressableScale } from './Motion';
import { COMPACT_FONT_SCALE, ev, space } from './tokens';

export interface FilterOption<T extends string> {
  key: T;
  label: string;
  count?: number;
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
  accessibilityLabel = 'Bộ lọc',
  bleed = 0,
  itemLabelPrefix,
}: {
  options: ReadonlyArray<FilterOption<T>>;
  value: T;
  onChange: (key: T) => void;
  /** Blocks changes (e.g. during a mutation) without dimming the selection. */
  disabled?: boolean;
  accessibilityLabel?: string;
  /** Page gutter to scroll edge-to-edge instead of clipping at the margin. */
  bleed?: number;
  /** Prefix for each chip's spoken label, e.g. "Lọc" -> "Lọc Đã duyệt". */
  itemLabelPrefix?: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={accessibilityLabel}
      style={bleed ? { marginHorizontal: -bleed } : undefined}
      contentContainerStyle={[
        styles.row,
        bleed ? { paddingHorizontal: bleed } : null,
      ]}
    >
      {options.map(option => {
        const selected = option.key === value;
        const text =
          option.count === undefined
            ? option.label
            : `${option.label} · ${option.count}`;
        return (
          <PressableScale
            key={option.key}
            accessibilityRole="button"
            accessibilityLabel={
              itemLabelPrefix ? `${itemLabelPrefix} ${text}` : text
            }
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            hitSlop={{ top: 4, bottom: 4 }}
            onPress={() => {
              if (!selected) {
                onChange(option.key);
              }
            }}
            style={[styles.chip, selected ? styles.on : styles.off]}
          >
            <Text
              maxFontSizeMultiplier={COMPACT_FONT_SCALE}
              style={[
                styles.label,
                selected ? styles.onLabel : styles.offLabel,
              ]}
            >
              {text}
            </Text>
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.xs, paddingVertical: space.xxs },
  chip: {
    minHeight: 34,
    paddingHorizontal: space.sm,
    borderRadius: 8,
    justifyContent: 'center',
  },
  on: { backgroundColor: ev.ink },
  off: { backgroundColor: ev.neutralBg },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '500' },
  onLabel: { color: '#FFFFFF' },
  offLabel: { color: ev.ink },
});

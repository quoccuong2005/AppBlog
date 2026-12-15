// [TV2] Thanh chọn dạng segment: sắp xếp feed, lọc trạng thái kiểm duyệt.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FeedSort } from '../../api/feed.models';
import { colors } from '../../theme';

export interface SegmentOption<K extends string> {
  key: K;
  label: string;
}

export const SORT_OPTIONS: SegmentOption<FeedSort>[] = [
  { key: 'newest', label: 'Mới nhất' },
  { key: 'oldest', label: 'Cũ nhất' },
  { key: 'popular', label: 'Phổ biến' },
];

export function SegmentedTabs<K extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
}) {
  return (
    <View style={styles.row} accessibilityRole="tablist">
      {options.map(option => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.key)}
            style={[styles.tab, active && styles.active]}
          >
            <Text
              numberOfLines={1}
              style={[styles.label, active && styles.activeLabel]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    backgroundColor: colors.lavender,
    borderRadius: 14,
    padding: 3,
  },
  tab: {
    flex: 1,
    minHeight: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  active: { backgroundColor: colors.surface },
  label: { fontSize: 13, fontWeight: '600', color: colors.muted },
  activeLabel: { color: colors.accentDark, fontWeight: '800' },
});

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
  { key: 'popular', label: 'Phổ biến' },
  { key: 'oldest', label: 'Cũ nhất' },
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
              maxFontSizeMultiplier={1.6}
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
    backgroundColor: '#EEEEF0',
    borderRadius: 9,
    padding: 2,
  },
  tab: {
    flex: 1,
    minHeight: 36,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  active: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#D1D1D6',
  },
  label: { fontSize: 14, fontWeight: '500', color: colors.ink },
  activeLabel: { color: colors.ink, fontWeight: '600' },
});

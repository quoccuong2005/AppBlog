// [TV2] Cuối danh sách: đang tải thêm / lỗi tải thêm + "Tải tiếp" / đã hết.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../../theme';
import { Notice, TextButton } from '../ui';

export function FeedFooter({
  loadingMore,
  hasMore,
  count,
  error,
  onRetry,
  endLabel = 'Đã hết bài viết',
}: {
  loadingMore: boolean;
  hasMore: boolean;
  count: number;
  error?: string;
  onRetry?: () => void;
  endLabel?: string;
}) {
  if (loadingMore) {
    return <ActivityIndicator color={colors.accent} style={styles.footer} />;
  }
  if (error) {
    return (
      <View style={styles.footer}>
        <Notice message={error} />
        {onRetry && <TextButton label="Tải tiếp" onPress={onRetry} />}
      </View>
    );
  }
  if (!hasMore && count > 0) {
    return (
      <View style={styles.endRow} accessible accessibilityLabel={endLabel}>
        <View style={styles.rule} />
        <Text style={[type.small, styles.end]}>{endLabel}</Text>
        <View style={styles.rule} />
      </View>
    );
  }
  return <View style={styles.footer} />;
}

const styles = StyleSheet.create({
  footer: { paddingVertical: 18, gap: 4 },
  endRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 22,
  },
  rule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
  },
  end: { textAlign: 'center', color: colors.soft },
});

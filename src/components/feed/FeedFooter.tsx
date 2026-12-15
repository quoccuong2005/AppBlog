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
    return <Text style={[type.small, styles.end]}>{endLabel}</Text>;
  }
  return <View style={styles.footer} />;
}

const styles = StyleSheet.create({
  footer: { paddingVertical: 18, gap: 4 },
  end: { textAlign: 'center', paddingVertical: 18 },
});

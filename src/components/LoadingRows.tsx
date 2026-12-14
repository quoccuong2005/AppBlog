import React from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { shared } from './ui';

export function LoadingRows() {
  return (
    <View
      accessibilityLabel="Đang tải dữ liệu"
      accessibilityState={{ busy: true }}
      accessible
      style={styles.rows}
    >
      {[1, 2, 3].map(row => (
        <View key={row} style={[shared.card, shared.row]}>
          <View style={styles.icon} />
          <View style={styles.text}>
            <View style={styles.title} />
            <View style={styles.detail} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 10 },
  icon: {
    width: 41,
    height: 41,
    borderRadius: 13,
    backgroundColor: colors.lavender,
  },
  text: { flex: 1, gap: 8 },
  title: {
    width: '58%',
    height: 13,
    borderRadius: 5,
    backgroundColor: colors.lavender,
  },
  detail: {
    width: '88%',
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.line,
  },
});

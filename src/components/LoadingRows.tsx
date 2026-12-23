// Generic list placeholder (icon + two lines) on the shared skeleton pulse.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SkeletonBlock, SkeletonGroup } from '../design/Skeleton';
import { ev, space } from '../design/tokens';

export function LoadingRows({ count = 3 }: { count?: number }) {
  return (
    <SkeletonGroup style={styles.rows}>
      {Array.from({ length: count }, (_, row) => (
        <View key={row} style={styles.row}>
          <SkeletonBlock width={44} height={44} round={22} />
          <View style={styles.text}>
            <SkeletonBlock width="58%" height={14} />
            <SkeletonBlock width="88%" height={11} />
          </View>
        </View>
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  rows: {},
  // Flat list rows divided by a hairline, like the rows they stand in for.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: ev.hairline,
  },
  text: { flex: 1, gap: space.xs },
});

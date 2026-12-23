// Grouped navigation rows (iOS inset-grouped list): a `MenuGroup` holds
// `MenuRow`s separated by inset hairlines. Use on a grouped (#F2F2F7) screen.
import React, { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ev, space, text } from '../design/tokens';
import { Icon, type IconName } from './ui';

export function MenuGroup({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  const rows = Children.toArray(children).filter(Boolean);
  return (
    <View style={styles.groupWrap}>
      {title && (
        <Text accessibilityRole="header" style={styles.groupTitle}>
          {title}
        </Text>
      )}
      <View style={styles.group}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={styles.separator} />}
            {row}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

export function MenuRow({
  icon,
  title,
  detail,
  onPress,
  prominent = false,
  tone = 'default',
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
  /** Semibold title for the one key destination on a screen. */
  prominent?: boolean;
  tone?: 'default' | 'danger';
}) {
  const danger = tone === 'danger';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name={icon} size={21} color={danger ? ev.danger : ev.accent} />
      <View style={styles.label}>
        <Text
          style={[
            styles.title,
            prominent && styles.prominentText,
            danger && styles.dangerText,
          ]}
        >
          {title}
        </Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      {!danger && <Icon name="chevron-right" size={18} color="#C4C4C7" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  groupWrap: { gap: 6 },
  groupTitle: {
    ...StyleSheet.flatten(text.caption),
    paddingHorizontal: space.md,
  },
  group: {
    borderRadius: 12,
    backgroundColor: ev.surface,
    overflow: 'hidden',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 50,
    backgroundColor: '#D1D1D6',
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    backgroundColor: ev.surface,
  },
  pressed: { backgroundColor: '#E5E5EA' },
  label: { flex: 1, gap: 1 },
  title: { ...StyleSheet.flatten(text.body), lineHeight: 22 },
  prominentText: { fontWeight: '600' },
  dangerText: { color: ev.danger },
  detail: { ...StyleSheet.flatten(text.caption) },
});

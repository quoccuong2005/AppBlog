// Flat settings sections (Threads style): a `MenuGroup` opens with an 8-pt
// grey band and a small grey heading, then full-width `MenuRow`s divided by
// hairlines. Use inside the gutter-padded `Content` of a white screen.
import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ev } from '../design/tokens';
import { spacing } from '../theme';
import { Icon, type IconName } from './ui';

export function MenuGroup({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.group}>
      {title ? (
        <Text accessibilityRole="header" style={styles.groupTitle}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export function MenuRow({
  title,
  detail,
  onPress,
  prominent = false,
  tone = 'default',
}: {
  /** Kept for callers; the flat rows show no leading icon. */
  icon?: IconName;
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
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {!danger && <Icon name="chevron-right" size={18} color="#C7C7CC" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: {
    marginHorizontal: -spacing.gutter,
    borderTopWidth: 8,
    borderTopColor: ev.highlight,
  },
  groupTitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: ev.muted,
    paddingHorizontal: spacing.gutter,
    paddingTop: 14,
    paddingBottom: 6,
  },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: spacing.gutter,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
    backgroundColor: ev.surface,
  },
  pressed: { backgroundColor: ev.highlight },
  label: { flex: 1, gap: 1 },
  title: { fontSize: 17, lineHeight: 22, color: ev.ink },
  prominentText: { fontWeight: '600' },
  dangerText: { color: ev.danger },
  detail: { fontSize: 13, lineHeight: 18, color: ev.muted },
});

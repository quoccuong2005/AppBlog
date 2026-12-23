// [TV3] Status badge: icon + text, so the state never relies on colour alone.
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { COMPACT_FONT_SCALE, ev, space } from './tokens';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const tones: Record<BadgeTone, { fg: string; bg: string }> = {
  neutral: { fg: ev.muted, bg: ev.neutralBg },
  accent: { fg: ev.accentDark, bg: ev.lavender },
  success: { fg: ev.success, bg: ev.successBg },
  warning: { fg: ev.amber, bg: ev.amberBg },
  danger: { fg: ev.danger, bg: ev.dangerBg },
};

export function StatusBadge({
  label,
  tone = 'neutral',
  icon,
}: {
  label: string;
  tone?: BadgeTone;
  icon?: IconName;
}) {
  const { fg, bg } = tones[tone];
  return (
    <View
      accessible
      accessibilityLabel={`Trạng thái: ${label}`}
      style={[styles.badge, { backgroundColor: bg }]}
    >
      {icon && <Icon name={icon} size={13} color={fg} />}
      <Text
        maxFontSizeMultiplier={COMPACT_FONT_SCALE}
        style={[styles.label, { color: fg }]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xxs,
    paddingHorizontal: space.xs,
    paddingVertical: 3,
    borderRadius: 6,
  },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
});

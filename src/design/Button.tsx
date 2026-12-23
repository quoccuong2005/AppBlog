// [TV3] Buttons. Primary / secondary / outline / danger / ghost, two sizes.
// Busy keeps the label (with a spinner) so the width does not jump.
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './Motion';
import { COMPACT_FONT_SCALE, ev, iconSize, radius, space } from './tokens';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'danger'
  | 'ghost';

const palette: Record<
  ButtonVariant,
  { background: string; foreground: string; border?: string }
> = {
  primary: { background: ev.accent, foreground: ev.onSelected },
  secondary: { background: ev.lavender, foreground: ev.accentDark },
  outline: {
    background: ev.surface,
    foreground: ev.accentDark,
    border: ev.controlBorder,
  },
  danger: { background: ev.dangerBg, foreground: ev.danger },
  ghost: { background: 'transparent', foreground: ev.accentDark },
};

export function EVButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  size = 'md',
  busy = false,
  busyLabel,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  variant?: ButtonVariant;
  size?: 'md' | 'sm';
  busy?: boolean;
  /** Label shown while busy, e.g. „Đang gửi…“. Defaults to `label`. */
  busyLabel?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}) {
  const colors = palette[variant];
  const inactive = disabled || busy;
  const shown = busy && busyLabel ? busyLabel : label;
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      disabled={inactive}
      onPress={onPress}
      hitSlop={size === 'sm' ? 4 : undefined}
      style={[
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        fullWidth && styles.full,
        {
          backgroundColor: colors.background,
          borderColor: colors.border ?? 'transparent',
        },
        disabled && !busy && styles.disabled,
      ]}
    >
      <View style={styles.row}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.foreground} />
        ) : (
          icon && (
            <Icon
              name={icon}
              size={size === 'sm' ? iconSize.sm : iconSize.md}
              color={colors.foreground}
            />
          )
        )}
        <Text
          maxFontSizeMultiplier={COMPACT_FONT_SCALE}
          style={[
            styles.label,
            size === 'sm' && styles.smLabel,
            { color: colors.foreground },
          ]}
        >
          {shown}
        </Text>
      </View>
    </PressableScale>
  );
}

/** Square icon-only action (e.g. „…“ menu) with a 44-pt target. */
export function IconAction({
  icon,
  label,
  onPress,
  disabled = false,
  tone = 'neutral',
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'neutral' | 'accent' | 'danger';
}) {
  const color =
    tone === 'danger' ? ev.danger : tone === 'accent' ? ev.accent : ev.muted;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      scaleTo={0.9}
      style={[styles.icon, disabled && styles.disabled]}
    >
      <Icon name={icon} size={iconSize.md} color={color} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  md: { minHeight: 52, paddingHorizontal: space.lg },
  sm: {
    minHeight: 36,
    paddingHorizontal: space.sm,
    borderRadius: radius.sm,
  },
  full: { alignSelf: 'stretch' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
    paddingVertical: space.xs,
  },
  label: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    textAlign: 'center',
    flexShrink: 1,
  },
  smLabel: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  disabled: { opacity: 0.45 },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

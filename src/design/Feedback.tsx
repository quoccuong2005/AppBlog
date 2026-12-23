// [TV3] Notices and full-area states (empty / error with an action).
import React, { useEffect, useRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Icon, type IconName } from './Icon';
import { EVButton } from './Button';
import { FadeIn } from './Motion';
import { ev, iconSize, motion, radius, space, text } from './tokens';
import { useReducedMotion } from './useReducedMotion';

export type NoticeTone = 'error' | 'success' | 'info' | 'warning';

const noticeTones: Record<
  NoticeTone,
  { fg: string; bg: string; icon: IconName }
> = {
  error: { fg: ev.danger, bg: ev.dangerBg, icon: 'alert-circle' },
  success: { fg: ev.success, bg: ev.successBg, icon: 'check-circle' },
  info: { fg: ev.info, bg: ev.infoBg, icon: 'info' },
  warning: { fg: ev.amber, bg: ev.amberBg, icon: 'alert-triangle' },
};

/**
 * Inline notice that slides/fades in each time `message` changes and is read
 * by VoiceOver (iOS has no live regions, so it is announced explicitly).
 */
export function AnimatedNotice({
  message,
  tone = 'error',
  title,
  action,
  announce = true,
}: {
  message: string;
  tone?: NoticeTone;
  title?: string;
  action?: ReactNode;
  announce?: boolean;
}) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const colors = noticeTones[tone];

  useEffect(() => {
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: reduced ? motion.fast : motion.base,
      easing: motion.enterEasing,
      useNativeDriver: true,
    });
    animation.start();
    if (announce && message) {
      AccessibilityInfo.announceForAccessibility(
        title ? `${title}. ${message}` : message,
      );
    }
    return () => animation.stop();
  }, [announce, message, progress, reduced, title]);

  const translateY = reduced
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [-6, 0] });

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      style={[
        styles.notice,
        { backgroundColor: colors.bg },
        { opacity: progress, transform: [{ translateY }] },
      ]}
    >
      <Icon name={colors.icon} size={iconSize.md} color={colors.fg} />
      <View style={styles.noticeBody}>
        {title && (
          <Text style={[text.label, { color: colors.fg }]}>{title}</Text>
        )}
        <Text style={[styles.noticeText, { color: colors.fg }]}>{message}</Text>
        {action}
      </View>
    </Animated.View>
  );
}

/** Centered empty or error state with an optional primary action. */
export function StateView({
  icon,
  title,
  detail,
  actionLabel,
  onAction,
  tone = 'neutral',
}: {
  icon: IconName;
  title: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error';
}) {
  const error = tone === 'error';
  return (
    <FadeIn style={styles.state}>
      <View style={[styles.mark, error && styles.markError]}>
        <Icon
          name={icon}
          size={iconSize.lg}
          color={error ? ev.danger : ev.accent}
        />
      </View>
      <Text accessibilityRole="header" style={[text.title, styles.center]}>
        {title}
      </Text>
      {detail && <Text style={[text.caption, styles.center]}>{detail}</Text>}
      {actionLabel && onAction && (
        <View style={styles.action}>
          <EVButton
            label={actionLabel}
            onPress={onAction}
            variant={error ? 'primary' : 'secondary'}
            icon={error ? 'refresh-cw' : undefined}
          />
        </View>
      )}
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
  },
  noticeBody: { flex: 1, gap: space.xxs },
  noticeText: { fontSize: 14, lineHeight: 20 },
  state: {
    alignItems: 'center',
    paddingVertical: space.xxl,
    paddingHorizontal: space.lg,
    gap: space.xs,
  },
  mark: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: ev.lavender,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.xxs,
  },
  markError: { backgroundColor: ev.dangerBg },
  center: { textAlign: 'center' },
  action: { marginTop: space.sm },
});

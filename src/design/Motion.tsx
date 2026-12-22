// [TV3] Motion primitives on React Native's built-in Animated API.
// Only transform and opacity are animated, always with the native driver, so
// the JS thread (and the Socket.IO handlers on it) is never blocked.
// Reduce Motion: movement is replaced by an opacity change.
import React, { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ev, motion } from './tokens';
import { useReducedMotion } from './useReducedMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  /** Scale while pressed; 0.97 for cards and buttons. */
  scaleTo?: number;
};

/** Pressable with a subtle press-in scale (or an opacity dim with Reduce Motion). */
export function PressableScale({
  style,
  children,
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  ...props
}: PressableScaleProps) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animate = (pressed: boolean) => {
    if (reduced) {
      opacity.setValue(pressed ? 0.7 : 1);
      return;
    }
    Animated.timing(scale, {
      toValue: pressed ? scaleTo : 1,
      duration: motion.press,
      easing: pressed ? motion.exitEasing : motion.enterEasing,
      useNativeDriver: true,
    }).start();
  };

  // Keep a static opacity from `style` (e.g. disabled dim) under the press dim.
  const baseOpacity = StyleSheet.flatten(style)?.opacity ?? 1;
  const shownOpacity =
    baseOpacity === 1 ? opacity : Animated.multiply(opacity, baseOpacity);

  return (
    <AnimatedPressable
      {...props}
      onPressIn={(event: GestureResponderEvent) => {
        animate(true);
        onPressIn?.(event);
      }}
      onPressOut={(event: GestureResponderEvent) => {
        animate(false);
        onPressOut?.(event);
      }}
      style={[style, { opacity: shownOpacity, transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Fades (and, without Reduce Motion, lifts) its children in once on mount. */
export function FadeIn({
  children,
  index = 0,
  offset = 8,
  disabled = false,
  style,
}: {
  children: ReactNode;
  /** Position in a list; staggers the first few items by 40 ms. */
  index?: number;
  offset?: number;
  /** Render immediately (e.g. rows appended by pagination). */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(disabled ? 1 : 0)).current;

  useEffect(() => {
    if (disabled) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: reduced ? motion.fast : motion.base,
      delay: Math.min(index, motion.maxStaggerItems) * motion.stagger,
      easing: motion.enterEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // Runs once per mount by design; later prop changes must not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const translateY = reduced
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [offset, 0] });

  return (
    <Animated.View
      style={[style, { opacity: progress, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Briefly tints the background behind its children, then fades out. Used for
 * comments that arrive in realtime. Pure opacity, so it is kept with Reduce Motion.
 */
export function FlashHighlight({
  active,
  children,
  style,
  color = ev.highlight,
}: {
  active: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  color?: string;
}) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      return;
    }
    opacity.setValue(1);
    const animation = Animated.timing(opacity, {
      toValue: 0,
      duration: motion.flash,
      delay: motion.slow,
      easing: motion.enterEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [active, opacity]);

  return (
    <Animated.View style={style}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.flash,
          { backgroundColor: color, opacity },
        ]}
      />
      {children}
    </Animated.View>
  );
}

/**
 * Pops its child when `active` turns true (like). No pop with Reduce Motion;
 * the state is still conveyed by the icon colour and label.
 */
export function Pop({
  active,
  children,
  style,
}: {
  active: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const previous = useRef(active);

  useEffect(() => {
    const turnedOn = active && !previous.current;
    previous.current = active;
    if (!turnedOn || reduced) {
      return;
    }
    scale.setValue(0.85);
    const animation = Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [active, reduced, scale]);

  return (
    <Animated.View style={[style, { transform: [{ scale }] }]}>
      {children}
    </Animated.View>
  );
}

const BURST_DOTS = [0, 45, 90, 135, 180, 225, 270, 315];
const BURST_COLORS = [ev.lilac, ev.accent, '#F3A07A'];

/**
 * Like burst: when `active` turns true, a ring and eight dots spread from the
 * centre of the child and fade (one native-driver value, ~500 ms). Nothing
 * plays on mount, on un-like or with Reduce Motion. The burst never takes
 * touches, so taps go straight to the button underneath.
 */
export function Burst({
  active,
  size = 22,
  children,
}: {
  active: boolean;
  /** Diameter of the icon the burst surrounds. */
  size?: number;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(1)).current;
  const previous = useRef(active);

  useEffect(() => {
    const turnedOn = active && !previous.current;
    previous.current = active;
    if (!turnedOn || reduced) {
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 520,
      easing: motion.enterEasing,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [active, reduced, progress]);

  const fade = progress.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [0, 1, 0],
  });
  const ringScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1.9],
  });
  const travel = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -size * 1.25],
  });
  const box = { width: size, height: size };

  return (
    <Animated.View style={box}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            borderRadius: size / 2,
            opacity: fade,
            transform: [{ scale: ringScale }],
          },
        ]}
      />
      {BURST_DOTS.map((angle, index) => (
        <Animated.View
          key={angle}
          pointerEvents="none"
          style={[styles.dotTrack, { transform: [{ rotate: `${angle}deg` }] }]}
        >
          <Animated.View
            style={[
              styles.dot,
              {
                backgroundColor: BURST_COLORS[index % BURST_COLORS.length],
                opacity: fade,
                transform: [{ translateY: travel }],
              },
            ]}
          />
        </Animated.View>
      ))}
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  flash: { borderRadius: 14 },
  ring: {
    ...StyleSheet.absoluteFill,
    borderWidth: 2,
    borderColor: ev.lilac,
  },
  dotTrack: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
});

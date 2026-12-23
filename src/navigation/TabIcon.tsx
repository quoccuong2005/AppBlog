// Tab bar icon (direction A): a plain iOS glyph tinted by the navigator. The
// selected tab gets a short scale bump so the change of tab is felt; no bump
// with Reduce Motion.
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Icon, type IconName } from '../design/Icon';
import { useReducedMotion } from '../design/useReducedMotion';

export function TabIcon({
  name,
  focused,
  color,
}: {
  name: IconName;
  focused: boolean;
  color: string;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!focused || reduced) {
      scale.setValue(1);
      return;
    }
    scale.setValue(0.86);
    const animation = Animated.spring(scale, {
      toValue: 1,
      friction: 5,
      tension: 220,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [focused, reduced, scale]);

  return (
    <Animated.View style={[styles.slot, { transform: [{ scale }] }]}>
      <Icon name={name} size={24} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slot: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/**
 * The compose tab: a "+" in a grey tile instead of a labelled glyph, so the
 * one action that creates content stands apart from the places you visit.
 */
export function ComposeTabIcon({ focused }: { focused: boolean }) {
  return (
    <View style={[composeStyles.tile, focused && composeStyles.tileFocused]}>
      <Icon
        name="plus"
        size={24}
        color={focused ? colors.surface : colors.ink}
      />
    </View>
  );
}

const composeStyles = StyleSheet.create({
  tile: {
    width: 56,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#ECECF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileFocused: { backgroundColor: colors.ink },
});

import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import {
  BottomTabBar,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../design/Icon';
import { useReducedMotion } from '../design/useReducedMotion';
import { colors } from '../theme';
import { useTabBarControl, useTabBarHidden } from './tabBarVisibility';

/**
 * The reader tab bar, floating over the screens. When the Home feed scrolls
 * down it slides out and a round "+" (Viết bài) takes its place at the bottom
 * right; scrolling up brings it back, as in Threads.
 */
export function HideableTabBar(props: BottomTabBarProps) {
  const hidden = useTabBarHidden();
  const { setHidden, setBarHeight } = useTabBarControl();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: hidden ? 1 : 0,
      duration: reduced ? 0 : hidden ? 220 : 260,
      easing: hidden ? Easing.in(Easing.cubic) : Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [hidden, reduced, progress]);

  // Another tab opened: always show the bar there.
  const index = props.state.index;
  useEffect(() => setHidden(false), [index, setHidden]);

  const compose = () => props.navigation.navigate('Create');

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View
        pointerEvents={hidden ? 'none' : 'auto'}
        accessibilityElementsHidden={hidden}
        importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
        onLayout={e => {
          const next = Math.round(e.nativeEvent.layout.height);
          setHeight(next);
          setBarHeight(next);
        }}
        style={{
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, height + 2],
              }),
            },
          ],
        }}
      >
        <BottomTabBar {...props} />
      </Animated.View>
      <Animated.View
        pointerEvents={hidden ? 'auto' : 'none'}
        accessibilityElementsHidden={!hidden}
        importantForAccessibility={hidden ? 'auto' : 'no-hide-descendants'}
        style={[
          styles.fabSlot,
          { bottom: insets.bottom + 12 },
          {
            opacity: progress,
            transform: [
              {
                scale: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.6, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Viết bài"
          onPress={compose}
          style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        >
          <Icon name="plus" size={26} color={colors.surface} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fabSlot: { position: 'absolute', right: 20 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  fabPressed: { transform: [{ scale: 0.94 }] },
});

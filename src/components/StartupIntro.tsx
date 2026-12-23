import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { HEADING_FONT_SCALE } from '../design/tokens';
import { useReducedMotion } from '../design/useReducedMotion';
import { colors } from '../theme';

/** When the intro starts fading out, and when the app opens. */
const EXIT_AT_MS = 2050;
export const INTRO_DURATION_MS = 2350;

const WORD = 'AppBlog';
const TYPE_START_MS = 950;
const TYPE_STEP_MS = 60;

const MARK = 96;
const UNIT = MARK / 1024; // the mark's geometry is drawn on a 1024 grid

/**
 * Startup intro: the AppBlog mark draws itself (tile pops in, the "b" stem
 * grows, the bowl springs open, the cursor slides in), "AppBlog" is typed
 * out beside a blinking cursor, then everything lifts away into the app.
 * The native launch screen is plain white so this starts from a clean page.
 * With Reduce Motion on, the finished mark simply shows, then fades out.
 */
export function StartupIntro({ onFinish }: { onFinish: () => void }) {
  const reduceMotion = useReducedMotion();
  const tile = useRef(new Animated.Value(0)).current;
  const stem = useRef(new Animated.Value(0)).current;
  const bowl = useRef(new Animated.Value(0)).current;
  const cursor = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const exit = useRef(new Animated.Value(0)).current;
  const [typed, setTyped] = useState(0);

  // Timeline timers: typing, exit and finish.
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (reduceMotion) {
      setTyped(WORD.length);
    } else {
      for (let i = 1; i <= WORD.length; i += 1) {
        timers.push(
          setTimeout(() => setTyped(i), TYPE_START_MS + i * TYPE_STEP_MS),
        );
      }
    }
    timers.push(
      setTimeout(() => {
        Animated.timing(exit, {
          toValue: 1,
          duration: INTRO_DURATION_MS - EXIT_AT_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }).start();
      }, EXIT_AT_MS),
    );
    timers.push(setTimeout(onFinish, INTRO_DURATION_MS));
    return () => timers.forEach(clearTimeout);
  }, [reduceMotion, exit, onFinish]);

  // Drawing the mark.
  useEffect(() => {
    if (reduceMotion) {
      [tile, stem, bowl, cursor].forEach(value => value.setValue(1));
      return;
    }
    const draw = Animated.parallel([
      Animated.spring(tile, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(stem, {
        toValue: 1,
        duration: 340,
        delay: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(bowl, {
        toValue: 1,
        delay: 480,
        friction: 5,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(cursor, {
        toValue: 1,
        duration: 260,
        delay: 760,
        easing: Easing.out(Easing.back(1.6)),
        useNativeDriver: true,
      }),
    ]);
    const blinking = Animated.loop(
      Animated.sequence([
        Animated.delay(380),
        Animated.timing(blink, {
          toValue: 0,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.delay(320),
        Animated.timing(blink, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
      ]),
    );
    draw.start();
    const blinkStart = setTimeout(() => blinking.start(), 1100);
    return () => {
      clearTimeout(blinkStart);
      draw.stop();
      blinking.stop();
    };
  }, [reduceMotion, tile, stem, bowl, cursor, blink]);

  const tileStyle = {
    opacity: tile.interpolate({
      inputRange: [0, 0.4, 1],
      outputRange: [0, 1, 1],
    }),
    transform: [
      {
        scale: tile.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
      },
      {
        rotate: tile.interpolate({
          inputRange: [0, 1],
          outputRange: ['-14deg', '0deg'],
        }),
      },
    ],
  };
  const groupStyle = {
    opacity: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
    transform: [
      {
        scale: exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }),
      },
    ],
  };

  return (
    <View
      style={styles.screen}
      accessible
      accessibilityRole="image"
      accessibilityLabel="AppBlog đang mở"
    >
      <Animated.View style={[styles.group, groupStyle]}>
        <Animated.View style={[styles.tile, tileStyle]}>
          <Animated.View
            style={[styles.stem, { transform: [{ scaleY: stem }] }]}
          />
          <Animated.View
            style={[
              styles.bowl,
              { opacity: bowl, transform: [{ scale: bowl }] },
            ]}
          />
          <Animated.View
            style={[
              styles.cursorSlot,
              {
                opacity: cursor,
                transform: [
                  {
                    translateX: cursor.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-MARK * 0.18, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <Animated.View style={[styles.cursor, { opacity: blink }]} />
          </Animated.View>
        </Animated.View>
        <Text maxFontSizeMultiplier={HEADING_FONT_SCALE} style={styles.word}>
          {WORD.slice(0, typed)}
          <Text style={styles.untyped}>{WORD.slice(typed)}</Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: { alignItems: 'center', gap: 18 },
  tile: {
    width: MARK,
    height: MARK,
    borderRadius: MARK * 0.224,
    backgroundColor: '#000',
    overflow: 'hidden',
  },
  stem: {
    position: 'absolute',
    left: 236 * UNIT,
    top: 260 * UNIT,
    width: 112 * UNIT,
    height: 504 * UNIT,
    borderRadius: 10 * UNIT,
    backgroundColor: '#fff',
    transformOrigin: 'bottom',
  },
  bowl: {
    position: 'absolute',
    left: 236 * UNIT,
    top: 380 * UNIT,
    width: 384 * UNIT,
    height: 384 * UNIT,
    borderRadius: 192 * UNIT,
    borderWidth: 112 * UNIT,
    borderColor: '#fff',
  },
  cursorSlot: {
    position: 'absolute',
    left: 664 * UNIT,
    top: 704 * UNIT,
    width: 124 * UNIT,
    height: 60 * UNIT,
  },
  cursor: {
    flex: 1,
    borderRadius: 12 * UNIT,
    backgroundColor: '#fff',
  },
  word: {
    color: colors.accentDark,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  untyped: { color: 'transparent' },
});

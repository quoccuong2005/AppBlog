import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { useReducedMotion } from '../design/useReducedMotion';

/**
 * The AppBlog mark: a white "b" and a cursor bar on a black rounded tile.
 * Drawn from the same 1024-unit geometry as the iOS app icon
 * (ios/AppBlog/Images.xcassets/AppIcon.appiconset), so the in-app logo, the
 * launch screen and the home-screen icon always match.
 *
 * `blink` makes the cursor blink, which is the app's loading indicator. It is
 * off when the system "Reduce Motion" setting is on.
 */
const UNIT = 1024;
const CURSOR = { x: 664, y: 704, w: 124, h: 60, r: 12 };

export function LogoMark({
  size = 32,
  blink = false,
}: {
  size?: number;
  blink?: boolean;
}) {
  const cursor = useRef(new Animated.Value(1)).current;
  const scale = size / UNIT;

  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!blink || reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(420),
        Animated.timing(cursor, {
          toValue: 0,
          duration: 90,
          useNativeDriver: true,
        }),
        Animated.delay(420),
        Animated.timing(cursor, {
          toValue: 1,
          duration: 90,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      cursor.setValue(1);
    };
  }, [blink, reduceMotion, cursor]);

  return (
    <View
      accessible={false}
      style={[
        styles.tile,
        { width: size, height: size, borderRadius: size * 0.224 },
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${UNIT} ${UNIT}`}>
        <Rect x={236} y={260} width={112} height={504} rx={10} fill="#fff" />
        <Circle
          cx={428}
          cy={572}
          r={136}
          fill="none"
          stroke="#fff"
          strokeWidth={112}
        />
      </Svg>
      <Animated.View
        style={[
          styles.cursor,
          {
            left: CURSOR.x * scale,
            top: CURSOR.y * scale,
            width: CURSOR.w * scale,
            height: CURSOR.h * scale,
            borderRadius: CURSOR.r * scale,
            opacity: cursor,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: '#000', overflow: 'hidden' },
  cursor: { position: 'absolute', backgroundColor: '#fff' },
});

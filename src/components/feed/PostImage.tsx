// [TV2] Ảnh bìa bài viết: ẩn khung lỗi, hiện màu nền khi ảnh hỏng.
// Direction A: the photo fades in over a neutral placeholder once it has
// loaded (shown at once with Reduce Motion).
import React, { useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import { motion } from '../../design/tokens';
import { useReducedMotion } from '../../design/useReducedMotion';
import { colors } from '../../theme';

export function isImageUrl(uri: string | null | undefined): uri is string {
  return !!uri && /^https?:\/\//i.test(uri);
}

export function PostImage({
  uri,
  style,
}: {
  uri: string | null;
  style: StyleProp<ImageStyle>;
}) {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;

  if (!isImageUrl(uri) || failed === uri) {
    return <View style={[style, styles.placeholder]} />;
  }
  return (
    <View style={[style, styles.placeholder, styles.clip]}>
      <Animated.Image
        accessible={false}
        source={{ uri }}
        onError={() => setFailed(uri)}
        onLoad={() => {
          if (reduced) {
            opacity.setValue(1);
            return;
          }
          Animated.timing(opacity, {
            toValue: 1,
            duration: motion.slow,
            easing: motion.enterEasing,
            useNativeDriver: true,
          }).start();
        }}
        style={[StyleSheet.absoluteFill, { opacity }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { backgroundColor: colors.grouped },
  clip: { overflow: 'hidden' },
});

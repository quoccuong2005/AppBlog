// [TV3] Skeleton loading. One pulse loop per group drives every block in it.
// Reduce Motion: static placeholders, no pulse.
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from 'react';
import {
  Animated,
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ev, radius, space } from './tokens';
import { useReducedMotion } from './useReducedMotion';

const PulseContext = createContext<Animated.Value | number>(1);

export function SkeletonGroup({
  children,
  label = 'Đang tải dữ liệu',
  style,
}: {
  children: ReactNode;
  label?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.5,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);

  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={style}
    >
      <PulseContext.Provider value={pulse}>{children}</PulseContext.Provider>
    </View>
  );
}

export function SkeletonBlock({
  width = '100%',
  height = 12,
  round = radius.xs,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  round?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const opacity = useContext(PulseContext);
  return (
    <Animated.View
      style={[
        styles.block,
        { width, height, borderRadius: round, opacity },
        style,
      ]}
    />
  );
}

/** Placeholder shaped like a post row (avatar, byline, title, excerpt, actions). */
export function PostCardSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonBlock width={36} height={36} round={radius.pill} />
      <View style={styles.lines}>
        <SkeletonBlock width="48%" height={13} />
        <SkeletonBlock width="86%" height={17} />
        <SkeletonBlock width="96%" height={12} />
        <SkeletonBlock width="30%" height={14} />
      </View>
    </View>
  );
}

/** Placeholder shaped like a comment (avatar, name, two lines). */
export function CommentSkeleton() {
  return (
    <View style={styles.comment}>
      <SkeletonBlock width={36} height={36} round={radius.pill} />
      <View style={styles.lines}>
        <SkeletonBlock width="38%" height={13} />
        <SkeletonBlock width="94%" height={12} />
        <SkeletonBlock width="70%" height={12} />
      </View>
    </View>
  );
}

/** Placeholder shaped like an article (kicker, title, byline, paragraphs). */
export function ArticleSkeleton({ label }: { label?: string }) {
  return (
    <SkeletonGroup label={label} style={styles.article}>
      <SkeletonBlock width={90} height={14} />
      <View style={styles.lines}>
        <SkeletonBlock width="92%" height={28} />
        <SkeletonBlock width="64%" height={28} />
      </View>
      <View style={styles.comment}>
        <SkeletonBlock width={40} height={40} round={radius.pill} />
        <View style={styles.lines}>
          <SkeletonBlock width="40%" height={13} />
          <SkeletonBlock width="56%" height={12} />
        </View>
      </View>
      <SkeletonBlock height={190} round={radius.lg} />
      <View style={styles.lines}>
        <SkeletonBlock width="100%" height={14} />
        <SkeletonBlock width="96%" height={14} />
        <SkeletonBlock width="88%" height={14} />
        <SkeletonBlock width="60%" height={14} />
      </View>
    </SkeletonGroup>
  );
}

export function ListSkeleton({
  variant,
  count = 3,
  label,
}: {
  variant: 'post' | 'comment';
  count?: number;
  label?: string;
}) {
  const Row = variant === 'post' ? PostCardSkeleton : CommentSkeleton;
  return (
    <SkeletonGroup label={label} style={styles.list}>
      {Array.from({ length: count }, (_, index) => (
        <Row key={index} />
      ))}
    </SkeletonGroup>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: ev.lavender },
  list: { gap: space.sm },
  article: { gap: space.lg, paddingTop: space.xs },
  card: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: ev.hairline,
  },
  comment: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs },
  lines: { flex: 1, gap: space.xs, justifyContent: 'center' },
});

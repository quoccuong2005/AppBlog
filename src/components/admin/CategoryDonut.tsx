// [TV3] Admin dashboard: posts per category as a donut that re-splits when a
// category is hidden. Pure presentation over GET /categories post_count.
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { ev, text } from '../../design/tokens';
import { useReducedMotion } from '../../design/useReducedMotion';
import type { Category } from '../../api/content.models';

/** Validated categorical order (light surface); never cycled. */
const SERIES = [
  '#257DE0',
  '#F47230',
  '#00B894',
  '#F2A600',
  '#EE7FAC',
  '#008A17',
  '#6A4CE2',
];
const OTHER_COLOR = '#8E8E93';
const SIZE = 200;
const STROKE = 24;
const STROKE_FOCUS = 30;
const RADIUS = (SIZE - STROKE_FOCUS) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3;
const DURATION = 520;

export interface DonutSlice {
  key: string;
  name: string;
  count: number;
  color: string;
}

/** Categories with posts, largest first; past the palette they fold into "Khác". */
export function donutSlices(categories: Category[]): DonutSlice[] {
  const withPosts = categories
    .filter(category => category.post_count > 0)
    .sort((a, b) => b.post_count - a.post_count || a.id - b.id);
  const named = withPosts.slice(0, SERIES.length);
  const rest = withPosts.slice(SERIES.length);
  const slices = named.map((category, index) => ({
    key: String(category.id),
    name: category.name,
    count: category.post_count,
    color: SERIES[index],
  }));
  if (rest.length) {
    slices.push({
      key: 'other',
      name: `Khác (${rest.length})`,
      count: rest.reduce((sum, category) => sum + category.post_count, 0),
      color: OTHER_COLOR,
    });
  }
  return slices;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Arc lengths for the visible slices, laid out clockwise from 12 o'clock. */
function layout(slices: DonutSlice[], hidden: Set<string>): number[] {
  const total = slices.reduce(
    (sum, slice) => sum + (hidden.has(slice.key) ? 0 : slice.count),
    0,
  );
  return slices.map(slice =>
    total && !hidden.has(slice.key) ? (slice.count / total) * CIRCUMFERENCE : 0,
  );
}

/** Tweens arc lengths between layouts; jumps straight there under Reduce Motion. */
function useTweenedLengths(target: number[], reduced: boolean): number[] {
  const [lengths, setLengths] = useState(target);
  const shown = useRef(target);
  const key = target.join(',');

  useEffect(() => {
    const from = shown.current;
    const to = target;
    if (reduced || from.length !== to.length) {
      shown.current = to;
      setLengths(to);
      return;
    }
    let frame = 0;
    const startedAt = Date.now();
    const step = () => {
      const t = Math.min(1, (Date.now() - startedAt) / DURATION);
      const k = easeOut(t);
      const next = to.map((value, i) => from[i] + (value - from[i]) * k);
      shown.current = next;
      setLengths(next);
      if (t < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
    // `key` captures the numeric content of `target`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced]);

  return lengths;
}

function percent(count: number, total: number) {
  return total ? Math.round((count / total) * 100) : 0;
}

export const CategoryDonut = memo(function CategoryDonutView({
  categories,
}: {
  categories: Category[];
}) {
  const reduced = useReducedMotion();
  const slices = useMemo(() => donutSlices(categories), [categories]);
  const empty = categories.length - categories.filter(c => c.post_count).length;
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [focus, setFocus] = useState<string | null>(null);

  // Drop hidden/focus keys that no longer exist after a refresh.
  useEffect(() => {
    const keys = new Set(slices.map(slice => slice.key));
    setHidden(current => {
      const next = new Set([...current].filter(key => keys.has(key)));
      return next.size === current.size ? current : next;
    });
    setFocus(current => (current && keys.has(current) ? current : null));
  }, [slices]);

  const target = layout(slices, hidden);
  const lengths = useTweenedLengths(target, reduced);
  const visible = slices.filter(slice => !hidden.has(slice.key));
  const total = visible.reduce((sum, slice) => sum + slice.count, 0);
  const focused = visible.find(slice => slice.key === focus) ?? null;

  const toggle = (key: string) => {
    const isHidden = hidden.has(key);
    if (!isHidden && visible.length <= 1) {
      return; // Always keep at least one category on the ring.
    }
    const next = new Set(hidden);
    if (isHidden) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setHidden(next);
    setFocus(isHidden ? key : null);
  };

  if (!slices.length) {
    return (
      <Text style={styles.note}>
        Chưa có bài viết nào thuộc chuyên mục để vẽ biểu đồ.
      </Text>
    );
  }

  let offset = 0;
  const summary = visible
    .map(slice => `${slice.name} ${percent(slice.count, total)}%`)
    .join(', ');

  return (
    <View style={styles.root}>
      <Pressable
        style={styles.chart}
        accessibilityRole="image"
        accessibilityLabel={`Biểu đồ bài viết theo chuyên mục: ${summary}`}
        onPress={event => {
          // Dashed circles share one hit area, so resolve the arc from the
          // touch angle (clockwise from 12 o'clock) against the final layout.
          const { locationX, locationY } = event.nativeEvent;
          const dx = locationX - SIZE / 2;
          const dy = locationY - SIZE / 2;
          const distance = Math.hypot(dx, dy);
          const reach = STROKE_FOCUS / 2 + 10;
          if (Math.abs(distance - RADIUS) > reach) {
            setFocus(null);
            return;
          }
          let angle = Math.atan2(dx, -dy);
          if (angle < 0) {
            angle += 2 * Math.PI;
          }
          const along = angle * RADIUS;
          let edge = 0;
          const hit = slices.find((slice, index) => {
            edge += target[index];
            return target[index] > 0 && along < edge;
          });
          setFocus(current => (hit && current !== hit.key ? hit.key : null));
        }}
      >
        <Svg width={SIZE} height={SIZE} pointerEvents="none">
          <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={ev.neutralBg}
              strokeWidth={STROKE}
            />
            {slices.map((slice, index) => {
              const length = lengths[index] ?? 0;
              const start = offset;
              offset += length;
              if (length <= 0.5) {
                return null;
              }
              const isFocus = focus === slice.key;
              return (
                <Circle
                  key={slice.key}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isFocus ? STROKE_FOCUS : STROKE}
                  strokeDasharray={`${Math.max(
                    length - GAP,
                    0.01,
                  )} ${CIRCUMFERENCE}`}
                  strokeDashoffset={-start}
                  opacity={focus && !isFocus ? 0.35 : 1}
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.center} pointerEvents="none">
          <Text style={styles.centerLabel} numberOfLines={1}>
            {focused ? focused.name : 'Đang hiển thị'}
          </Text>
          <Text style={styles.centerValue}>
            {`${focused ? focused.count : total} bài`}
          </Text>
          <Text style={styles.centerLabel}>
            {focused
              ? `${percent(focused.count, total)}% số bài`
              : `${visible.length}/${slices.length} chuyên mục`}
          </Text>
        </View>
      </Pressable>

      <View style={styles.legend}>
        {slices.map(slice => {
          const off = hidden.has(slice.key);
          return (
            <Pressable
              key={slice.key}
              accessibilityRole="switch"
              accessibilityState={{ checked: !off }}
              accessibilityLabel={`${slice.name}, ${slice.count} bài`}
              accessibilityHint={
                off ? 'Hiện lại trên biểu đồ' : 'Ẩn khỏi biểu đồ'
              }
              onPress={() => toggle(slice.key)}
              style={({ pressed }) => [
                styles.chip,
                off && styles.chipOff,
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.swatch,
                  { borderColor: slice.color },
                  !off && { backgroundColor: slice.color },
                ]}
              />
              <Text
                numberOfLines={1}
                style={[styles.chipName, off && styles.chipNameOff]}
              >
                {slice.name}
              </Text>
              <Text style={styles.chipCount}>{slice.count}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.note}>
        Chạm chuyên mục để ẩn hoặc hiện, chạm một cung để xem tỉ lệ.
        {empty > 0 ? ` ${empty} chuyên mục chưa có bài không được vẽ.` : ''}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  root: { gap: 14 },
  chart: {
    width: SIZE,
    height: SIZE,
    alignSelf: 'center',
    marginTop: 4,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: STROKE_FOCUS + 8,
  },
  centerLabel: { ...StyleSheet.flatten(text.caption), color: ev.muted },
  centerValue: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: ev.ink,
    fontVariant: ['tabular-nums'],
  },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: ev.neutralBg,
  },
  chipOff: { backgroundColor: ev.surface, opacity: 0.55 },
  pressed: { opacity: 0.6 },
  swatch: { width: 12, height: 12, borderRadius: 4, borderWidth: 2 },
  chipName: { flex: 1, fontSize: 15, fontWeight: '600', color: ev.ink },
  chipNameOff: { textDecorationLine: 'line-through' },
  chipCount: { fontSize: 15, color: ev.muted, fontVariant: ['tabular-nums'] },
  note: { ...StyleSheet.flatten(text.caption), color: ev.muted },
});

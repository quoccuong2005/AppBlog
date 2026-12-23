// Minimal iOS (direction A) design tokens (app-wide). Built on the colours and page
// metrics in `theme.ts`; every screen and shared component uses these.
import { Easing, StyleSheet } from 'react-native';
import { colors } from '../theme';

export const ev = {
  ...colors,
  /** Control border with >= 3:1 contrast on white (3.52:1) and on background (3.32:1). */
  controlBorder: '#8E8E93',
  /** Hairline for card edges and dividers (decorative, not a control boundary). */
  hairline: '#E5E5EA',
  subtleSurface: '#F7F7F9',
  /** Neutral badge fill, visible on both background and surface. */
  neutralBg: '#F2F2F7',
  /** Bottom-sheet grabber. */
  handle: '#C7C7CC',
  pressedOverlay: 'rgba(60, 60, 67, 0.08)',
  selected: colors.accent,
  onSelected: '#FFFFFF',
  scrim: 'rgba(0, 0, 0, 0.35)',
  highlight: '#F2F2F7',
  infoBg: colors.violetWash,
  /** Text and chrome on the deep-ink hero surface. */
  onHero: '#FFFFFF',
  onHeroMuted: '#D1D1D6',
  heroChip: 'rgba(255, 255, 255, 0.14)',
  heroRing: 'rgba(255, 255, 255, 0.55)',
  /** Darkening shade over photos so overlaid text keeps contrast. */
  imageShade: 'rgba(0, 0, 0, 0.32)',
  imageShadeStrong: 'rgba(0, 0, 0, 0.55)',
  info: colors.accentDark,
} as const;

/** 4-pt spacing scale. Page gutters use `spacing.gutter` from theme.ts. */
export const space = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const iconSize = { sm: 16, md: 20, lg: 24 } as const;

/** Type roles follow the iOS text styles; everything uses the system font. */
export const text = StyleSheet.create({
  display: {
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: 0.37,
    fontWeight: '700',
    color: ev.ink,
  },
  headline: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0.35,
    fontWeight: '700',
    color: ev.ink,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.41,
    fontWeight: '600',
    color: ev.ink,
  },
  body: { fontSize: 17, lineHeight: 24, letterSpacing: -0.41, color: ev.ink },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: ev.ink },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.08,
    color: ev.muted,
  },
  /** Small sentence-case kicker (category, section context). Never uppercase.
   *  Grey so it reads as a label above the title, not as a second heading. */
  overline: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: ev.muted,
  },
  /** Long-form reading text (post body). */
  reading: {
    fontSize: 17,
    lineHeight: 27,
    letterSpacing: -0.2,
    color: ev.ink,
  },
  /** Root-screen large title (tabs). */
  largeTitle: {
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: 0.37,
    fontWeight: '700',
    color: ev.ink,
  },
  mono: {
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
    color: ev.muted,
  },
});

/** Three elevation levels. iOS shadows; elevation is kept for completeness. */
export const elevation = StyleSheet.create({
  /** Direction A is flat: cards separate by hairlines, not shadows. */
  card: {
    shadowOpacity: 0,
    elevation: 0,
  },
  sheet: {
    shadowColor: ev.hero,
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  floating: {
    shadowColor: ev.hero,
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
});

/** Motion tokens (ms). Exit is shorter than enter. */
export const motion = {
  press: 110,
  fast: 160,
  base: 220,
  exit: 150,
  slow: 320,
  flash: 1200,
  stagger: 40,
  maxStaggerItems: 8,
  enterEasing: Easing.out(Easing.cubic),
  exitEasing: Easing.in(Easing.cubic),
} as const;

/** Caps text growth on compact chrome (chips, badges) while still scaling. */
export const COMPACT_FONT_SCALE = 1.6;

/** Caps large headings (they are already big); body text scales freely. */
export const HEADING_FONT_SCALE = 1.4;

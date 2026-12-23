// Minimal iOS (direction A) — app-wide foundation (colours, type roles, page metrics).
// Every screen reads these names; component-level tokens live in src/design/tokens.ts.
import { Platform, StyleSheet } from 'react-native';

export const colors = {
  /** Page colour: plain white, content first. */
  background: '#FFFFFF',
  /** iOS grouped background, for settings-style screens (profile, admin). */
  grouped: '#F2F2F7',
  surface: '#FFFFFF',
  ink: '#1C1C1E',
  muted: '#6C6C70',
  soft: '#6E6E73',
  line: '#E5E5EA',
  /** Monochrome: interactive elements and selection use ink, not a brand hue. */
  accent: '#1C1C1E',
  accentDark: '#000000',
  /** Neutral fill for secondary buttons, skeletons and avatars. */
  lavender: '#F2F2F7',
  violetWash: '#F7F7F9',
  roseWash: '#F7F7F9',
  /** Kept for compatibility; direction A has no dark hero surfaces. */
  hero: '#1C1C1E',
  lilac: '#C7C7CC',
  danger: '#C8102E',
  dangerBg: '#FDECEE',
  success: '#1F7A45',
  successBg: '#E6F4EB',
  amber: '#8A5A00',
  amberBg: '#FBF1DC',
};

export const type = StyleSheet.create({
  /** Large title (iOS 34 bold). */
  display: {
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: 0.37,
    fontWeight: '700',
    color: colors.ink,
  },
  /** Section / page heading (iOS title 2). */
  heading: {
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: 0.35,
    fontWeight: '700',
    color: colors.ink,
  },
  title: {
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: -0.41,
    fontWeight: '600',
    color: colors.ink,
  },
  body: {
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.41,
    color: colors.ink,
  },
  muted: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.24,
    color: colors.muted,
  },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.ink },
  small: {
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.08,
    color: colors.muted,
  },
  mono: {
    fontFamily: Platform.select({ android: 'monospace', ios: 'Menlo' }),
    fontSize: 12,
    letterSpacing: 0.3,
  },
});

export const spacing = { gutter: 20, pageMaxWidth: 600 };

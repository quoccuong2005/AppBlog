import { Platform, StyleSheet } from 'react-native';

export const colors = {
  background: '#FAF8F5',
  surface: '#FFFFFF',
  ink: '#21182E',
  muted: '#64596F',
  soft: '#766B82',
  line: '#EAE4ED',
  accent: '#603CD2',
  accentDark: '#4A29AA',
  lavender: '#EFE8FF',
  violetWash: '#F5F0FF',
  roseWash: '#FAEEF2',
  hero: '#1D1337',
  lilac: '#E2D4FE',
  danger: '#AD2446',
  dangerBg: '#FCECF0',
  success: '#236748',
  successBg: '#E7F5EB',
  amber: '#81530C',
  amberBg: '#F9F1DB',
};

export const type = StyleSheet.create({
  display: {
    fontFamily: Platform.select({ android: 'serif', ios: 'Georgia' }),
    fontSize: 42,
    lineHeight: 51,
    letterSpacing: -1.25,
    fontWeight: '700',
    color: colors.ink,
  },
  heading: {
    fontSize: 26,
    lineHeight: 33,
    letterSpacing: -0.65,
    fontWeight: '800',
    color: colors.ink,
  },
  title: { fontSize: 17, lineHeight: 24, fontWeight: '700', color: colors.ink },
  body: { fontSize: 15, lineHeight: 23, color: colors.ink },
  muted: { fontSize: 14, lineHeight: 21, color: colors.muted },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.ink },
  small: { fontSize: 12, lineHeight: 17, color: colors.muted },
  mono: {
    fontFamily: Platform.select({ android: 'monospace', ios: 'Menlo' }),
    fontSize: 12,
    letterSpacing: 0.3,
  },
});

export const spacing = { gutter: 22, pageMaxWidth: 600 };

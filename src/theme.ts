import { Platform, StyleSheet } from 'react-native';

export const colors = {
  background: '#F8F7FB',
  surface: '#FFFFFF',
  ink: '#20192D',
  muted: '#645C72',
  soft: '#756D83',
  line: '#E8E3EF',
  accent: '#643DCF',
  accentDark: '#4E2BB0',
  lavender: '#EEE8FB',
  hero: '#190E27',
  lilac: '#D9C7FA',
  danger: '#AD2446',
  dangerBg: '#FCECF0',
  success: '#236748',
  successBg: '#E7F5EB',
  amber: '#81530C',
  amberBg: '#F9F1DB',
};

export const type = StyleSheet.create({
  display: {
    fontSize: 34,
    lineHeight: 42,
    letterSpacing: -1.1,
    fontWeight: '800',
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

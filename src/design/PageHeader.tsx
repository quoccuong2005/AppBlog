// Root-screen header (tabs and top-level lists), iOS style: a 44-pt toolbar
// row holding the optional trailing control, then the large title and one line
// of context. Titles line up with the home screen. Stack screens use Screen's bar.
import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HEADING_FONT_SCALE, space, text } from './tokens';

export function PageHeader({
  title,
  subtitle,
  action,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Smaller title for stack screens that still want a page heading. */
  compact?: boolean;
}) {
  return (
    <View style={styles.header}>
      {compact ? null : <View style={styles.toolbar}>{action ?? null}</View>}
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={HEADING_FONT_SCALE}
        style={compact ? text.headline : text.largeTitle}
      >
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {compact && action ? <View style={styles.inline}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingBottom: space.xs },
  toolbar: {
    minHeight: 44,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  subtitle: { ...text.caption, fontSize: 15, lineHeight: 20, marginTop: 2 },
  inline: { marginTop: space.xs, alignSelf: 'flex-start' },
});

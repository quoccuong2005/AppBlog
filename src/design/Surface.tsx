// [TV3] Card surface and section header.
import React, { type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { PressableScale } from './Motion';
import {
  HEADING_FONT_SCALE,
  elevation,
  ev,
  radius,
  space,
  text,
} from './tokens';

export function Card({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  padded = true,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const cardStyle = [styles.card, padded && styles.padded, style];
  if (!onPress) {
    return <View style={cardStyle}>{children}</View>;
  }
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      scaleTo={0.985}
      style={cardStyle}
    >
      {children}
    </PressableScale>
  );
}

export function SectionHeader({
  title,
  overline,
  detail,
  action,
}: {
  title: string;
  overline?: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        {overline && <Text style={text.overline}>{overline}</Text>}
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={HEADING_FONT_SCALE}
          style={text.headline}
        >
          {title}
        </Text>
        {detail && <Text style={text.caption}>{detail}</Text>}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: ev.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: ev.hairline,
    ...elevation.card,
  },
  padded: { padding: space.md },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: space.sm,
  },
  headerText: { flex: 1, gap: space.xxs },
});

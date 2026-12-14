import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlogCover } from '../../components/BlogCover';
import {
  Brand,
  Content,
  IconButton,
  Screen,
  shared,
} from '../../components/ui';
import { type } from '../../theme';

export function AuthFrame({
  children,
  title,
  detail,
  back,
  cover = false,
}: {
  children: ReactNode;
  title: string;
  detail: string;
  back?: () => void;
  cover?: boolean;
}) {
  return (
    <Screen bottom>
      <Content keyboard contentContainerStyle={styles.content}>
        <View style={styles.brandRow}>
          {back && (
            <IconButton name="arrow-left" label="Quay lại" onPress={back} />
          )}
          <Brand />
        </View>
        {cover && <BlogCover />}
        <View style={[shared.card, styles.panel]}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={type.display}>
              {title}
            </Text>
            <Text style={type.muted}>{detail}</Text>
          </View>
          {children}
        </View>
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { maxWidth: 510, gap: 16, paddingTop: 18, paddingBottom: 26 },
  brandRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heading: { gap: 2, marginBottom: 1 },
  panel: {
    borderRadius: 26,
    paddingHorizontal: 18,
    paddingVertical: 18,
    gap: 15,
    boxShadow: '0px 8px 28px rgba(39, 25, 60, 0.07)',
  },
});

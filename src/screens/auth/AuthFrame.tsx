import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlogCover } from '../../components/BlogCover';
import { Brand, Content, IconButton, Screen } from '../../components/ui';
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
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={type.display}>
            {title}
          </Text>
          <Text style={type.muted}>{detail}</Text>
        </View>
        {children}
      </Content>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { maxWidth: 480, gap: 17, paddingTop: 17, paddingBottom: 20 },
  brandRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heading: { gap: 3 },
});

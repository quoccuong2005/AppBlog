import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../theme';
import { Button } from './ui';

export function BlogCover({
  onOpen,
  opening = false,
}: {
  onOpen?: () => void;
  opening?: boolean;
}) {
  return (
    <View style={[styles.cover, onOpen && styles.featureCover]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image
          accessible={false}
          source={
            onOpen
              ? require('../assets/blog-editorial.jpg')
              : require('../assets/devlog-cover.jpg')
          }
          style={styles.image}
        />
        <View style={[StyleSheet.absoluteFill, styles.tint]} />
      </View>
      <View style={styles.copy}>
        <Text
          accessibilityRole="header"
          style={[type.display, styles.title, onOpen && styles.featureTitle]}
        >
          {onOpen ? 'Bài viết\ncông nghệ' : 'Blog\ncông nghệ'}
        </Text>
        {onOpen && (
          <View style={styles.action}>
            <Button
              label="Đọc trên web"
              variant="light"
              icon="arrow-up-right"
              busy={opening}
              onPress={onOpen}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    minHeight: 150,
    backgroundColor: colors.hero,
    borderRadius: 27,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  featureCover: { minHeight: 265 },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  tint: { backgroundColor: 'rgba(23, 13, 43, 0.16)' },
  copy: { padding: 23, gap: 17 },
  title: {
    fontSize: 31,
    lineHeight: 39,
    letterSpacing: -0.9,
    color: colors.surface,
    alignSelf: 'flex-start',
  },
  featureTitle: { fontSize: 37, lineHeight: 45 },
  action: { alignSelf: 'flex-start' },
});

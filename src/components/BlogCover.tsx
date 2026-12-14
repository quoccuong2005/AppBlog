import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function BlogCover() {
  return (
    <View style={styles.cover}>
      <Image
        accessible={false}
        source={require('../assets/devlog-cover.jpg')}
        style={styles.image}
      />
      <Text style={styles.title}>{'Blog\ncông nghệ'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    height: 170,
    backgroundColor: colors.hero,
    borderRadius: 22,
    padding: 19,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  image: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 31,
    letterSpacing: -0.75,
    color: colors.surface,
    alignSelf: 'flex-start',
  },
});

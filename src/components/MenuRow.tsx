import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../theme';
import { Icon, shared, type IconName } from './ui';

export function MenuRow({
  icon,
  title,
  detail,
  onPress,
  prominent = false,
  tile,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
  prominent?: boolean;
  tile?: 'violet' | 'rose';
}) {
  const color = prominent ? colors.surface : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        shared.card,
        shared.row,
        prominent && styles.prominent,
        tile && styles.tile,
        tile === 'rose' && styles.roseTile,
        pressed && styles.dim,
      ]}
    >
      <View
        style={[
          styles.mark,
          prominent && styles.prominentMark,
          tile && styles.tileMark,
        ]}
      >
        <Icon
          name={icon}
          size={20}
          color={prominent ? colors.lilac : colors.accent}
        />
      </View>
      <View style={[shared.grow, tile && styles.tileLabel]}>
        <Text style={[type.title, { color }]}>{title}</Text>
        {detail && (
          <Text style={[type.small, prominent && styles.prominentDetail]}>
            {detail}
          </Text>
        )}
      </View>
      <View style={tile ? styles.tileArrow : undefined}>
        <Icon
          name={tile ? 'arrow-up-right' : 'chevron-right'}
          size={tile ? 17 : 20}
          color={prominent ? colors.lilac : colors.muted}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.lavender,
  },
  prominent: { backgroundColor: colors.hero, borderColor: colors.hero },
  prominentMark: { backgroundColor: '#3D2A58' },
  prominentDetail: { color: colors.lilac },
  tile: {
    flexBasis: '46%',
    flexGrow: 1,
    flexDirection: 'column',
    alignItems: 'flex-start',
    backgroundColor: colors.violetWash,
    borderColor: colors.lavender,
    minHeight: 137,
    gap: 8,
  },
  roseTile: { backgroundColor: colors.roseWash, borderColor: '#F5DDE7' },
  tileMark: { backgroundColor: colors.surface, marginBottom: 3 },
  tileLabel: { gap: 3, alignSelf: 'stretch' },
  tileArrow: { position: 'absolute', top: 17, right: 16 },
  dim: { opacity: 0.73 },
});

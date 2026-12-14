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
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
  prominent?: boolean;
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
        pressed && styles.dim,
      ]}
    >
      <View style={[styles.mark, prominent && styles.prominentMark]}>
        <Icon
          name={icon}
          size={20}
          color={prominent ? colors.lilac : colors.accent}
        />
      </View>
      <View style={shared.grow}>
        <Text style={[type.title, { color }]}>{title}</Text>
        {detail && (
          <Text style={[type.small, prominent && styles.prominentDetail]}>
            {detail}
          </Text>
        )}
      </View>
      <Icon
        name="chevron-right"
        size={20}
        color={prominent ? colors.lilac : colors.muted}
      />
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
  dim: { opacity: 0.73 },
});

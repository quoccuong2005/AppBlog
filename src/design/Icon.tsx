// Icon system: Feather (one stroke family, 2 px stroke) everywhere.
// Sizes come from `iconSize` in tokens; decorative icons are hidden from VoiceOver.
import React, { type ComponentProps } from 'react';
import { Feather } from '@react-native-vector-icons/feather/static';
import { colors } from '../theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export function Icon({
  name,
  size = 20,
  color = colors.accent,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  return <Feather name={name} size={size} color={color} accessible={false} />;
}

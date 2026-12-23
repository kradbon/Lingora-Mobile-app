import React from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from '../theme';

export type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export default function Icon({
  name,
  size = 20,
  color = colors.text,
  style,
}: {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <MaterialCommunityIcons
      accessible={false}
      allowFontScaling={false}
      name={name}
      size={size}
      color={color}
      style={style}
    />
  );
}

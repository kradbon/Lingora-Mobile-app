import React from 'react';
import type { ViewStyle } from 'react-native';
import { Button } from '../academy/ui';

type Props = { title: string; onPress: () => void; loading?: boolean; disabled?: boolean; style?: ViewStyle };
export default function PrimaryButton({ loading, ...props }: Props) {
  return <Button {...props} busy={loading} />;
}

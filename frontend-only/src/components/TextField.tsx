import React, { forwardRef, useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { P, s, useColors } from '../academy/ui';
import { useWords } from '../academy/labels';
import Icon, { type IconName } from './Icon';

type Props = TextInputProps & { icon: IconName; label: string; invalid?: boolean };
export default forwardRef<TextInput, Props>(function TextField(
  { icon, label, invalid, secureTextEntry, ...props },
  ref,
) {
  const c = useColors(),
    w = useWords();
  const [focused, focus] = useState(false);
  const [revealed, reveal] = useState(false);
  return (
    <View style={s.group}>
      <P strong style={s.caption}>
        {label}
      </P>
      <View
        style={[
          s.row,
          {
            paddingHorizontal: 12,
            paddingRight: secureTextEntry ? 2 : 12,
            borderWidth: 2,
            borderRadius: 14,
            gap: 10,
            backgroundColor: c.panel,
            borderColor: invalid ? c.error : focused ? c.accent : c.line,
          },
        ]}
      >
        <Icon name={icon} color={invalid ? c.error : focused ? c.accent : c.sub} size={20} />
        <TextInput
          ref={ref}
          autoCapitalize="none"
          autoCorrect={false}
          {...props}
          onFocus={() => focus(true)}
          onBlur={() => focus(false)}
          secureTextEntry={!!secureTextEntry && !revealed}
          placeholder={label}
          accessibilityLabel={label}
          placeholderTextColor={c.sub}
          selectionColor={c.accent}
          style={{ color: c.ink, fontSize: 16, flex: 1, minWidth: 0, minHeight: 50, paddingVertical: 10 }}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={w(revealed ? 'hidePassword' : 'showPassword')}
            onPress={() => reveal(!revealed)}
            style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <Icon name={revealed ? 'eye-off-outline' : 'eye-outline'} color={c.accent} size={22} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

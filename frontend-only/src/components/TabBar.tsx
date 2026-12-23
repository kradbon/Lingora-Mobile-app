import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useColors, useLayout } from '../academy/ui';
import { tokens } from '../theme';
import Icon, { type IconName } from './Icon';
import { groupKeys } from './keyboard';

type Tab = { title: string; icon: IconName; select: () => void; selected: boolean };
export default function TabBar({ items }: { items: Tab[] }) {
  const c = useColors();
  const { compact, short, wide } = useLayout();
  return (
    <View style={{ backgroundColor: c.panel, borderTopColor: c.line, borderTopWidth: 1 }}>
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          width: '100%',
          alignSelf: 'center',
          maxWidth: tokens.wide,
          paddingVertical: short ? 2 : 8,
          paddingHorizontal: 4,
          gap: 4,
        }}
      >
        {items.map(({ title, icon, select, selected }, index) => (
          <Pressable
            key={icon}
            {...groupKeys('tab', index, selected, (i) => items[i].select())}
            accessibilityRole="tab"
            accessibilityLabel={title}
            aria-selected={selected}
            accessibilityState={{ selected }}
            onPress={select}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 48,
              alignItems: 'center',
              justifyContent: 'center',
              gap: wide ? 8 : 5,
              flexDirection: wide ? 'row' : 'column',
              opacity: pressed ? 0.7 : 1,
              borderRadius: 16,
              backgroundColor: wide && selected ? c.soft : 'transparent',
            })}
          >
            <View
              style={{
                backgroundColor: !wide && selected ? c.soft : 'transparent',
                borderRadius: 16,
                width: wide ? 26 : 46,
                height: 30,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={icon} color={selected ? c.accent : c.sub} size={24} />
            </View>
            {!compact && (!short || wide) ? (
              <Text
                style={{
                  maxWidth: '100%',
                  flexShrink: 1,
                  fontWeight: selected ? '700' : '500',
                  fontSize: wide ? 15 : 12,
                  lineHeight: wide ? 21 : 16,
                  color: selected ? c.accent : c.sub,
                  textAlign: 'center',
                }}
              >
                {title}
              </Text>
            ) : null}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

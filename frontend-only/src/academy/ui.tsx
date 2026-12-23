import React, { createContext, useContext, useState } from 'react';
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  Platform,
  ActivityIndicator,
  ScrollView,
  useWindowDimensions,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { palette, tokens } from '../theme';
import Icon, { type IconName } from '../components/Icon';
import { useWebFocus } from '../components/keyboard';

export type Mode = keyof typeof palette | 'system';
export const Theme = createContext<(typeof palette)['dark']>(palette.dark);
export const useColors = () => useContext(Theme);
export const mono = Platform.select({
  ios: 'Menlo',
  web: 'ui-monospace, Consolas, monospace',
  default: 'monospace',
});
export function useLayout() {
  const { width, fontScale, height } = useWindowDimensions();
  return {
    wide: width / fontScale >= 740,
    compact: width / fontScale < 356,
    short: height < 510,
    gutter: width < 360 ? 16 : width >= 740 ? 28 : tokens.page,
  };
}
export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  box: { borderRadius: tokens.radius, borderWidth: 1, padding: 16, gap: 12 },
  flow: { gap: 20 },
  section: { gap: tokens.section },
  group: { gap: tokens.gap },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: tokens.content,
    padding: 20,
    paddingBottom: 40,
    gap: 20,
  },
  caption: { fontSize: 14, lineHeight: 21 },
  tag: { fontWeight: '700', fontSize: 12, letterSpacing: 1.1, textTransform: 'uppercase' },
  body: { fontSize: tokens.body, lineHeight: 24 },
  h1: { fontSize: 29, lineHeight: 36, fontWeight: '700', letterSpacing: -0.7 },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.35 },
  code: { fontFamily: mono, fontSize: tokens.mono, lineHeight: 25 },
});
export function P({
  children,
  style,
  strong,
  muted,
  focusOnShow = false,
}: {
  children: React.ReactNode;
  style?: TextStyle;
  strong?: boolean;
  muted?: boolean;
  focusOnShow?: boolean;
}) {
  const c = useColors();
  const target = useWebFocus<Text>(focusOnShow);
  return (
    <Text
      {...(focusOnShow ? target : {})}
      accessibilityRole={style === s.h1 || style === s.h2 ? 'header' : undefined}
      style={[s.body, { color: muted ? c.sub : c.ink }, strong && { fontWeight: '700' }, style]}
    >
      {children}
    </Text>
  );
}
export function Button({
  title,
  buttonRef,
  onPress,
  icon,
  kind = 'primary',
  disabled,
  busy,
  selected,
  style,
}: {
  title: string;
  buttonRef?: React.Ref<View>;
  onPress: () => void;
  icon?: IconName;
  style?: ViewStyle;
  kind?: 'primary' | 'white' | 'soft' | 'plain';
  disabled?: boolean;
  busy?: boolean;
  selected?: boolean;
}) {
  const c = useColors();
  const [focused, focus] = useState(false);
  const bg = { primary: c.action, white: '#FFFFFF', soft: c.soft, plain: 'transparent' }[kind];
  const fg = kind === 'primary' ? '#FFFFFF' : kind === 'white' ? '#4929B2' : c.accent;
  return (
    <Pressable
      ref={buttonRef}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy, busy, selected }}
      aria-pressed={selected}
      disabled={disabled || busy}
      onPress={onPress}
      onFocus={() => focus(true)}
      onBlur={() => focus(false)}
      style={({ pressed }) => [
        s.row,
        {
          gap: 8,
          maxWidth: '100%',
          justifyContent: 'center',
          minWidth: tokens.target,
          minHeight: tokens.target,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: 14,
          backgroundColor: disabled ? c.line : bg,
          opacity: pressed ? 0.76 : 1,
          borderWidth: 2,
          borderColor: focused || selected ? fg : 'transparent',
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : icon ? (
        <Icon name={icon} size={20} color={disabled ? c.sub : fg} />
      ) : null}
      <Text
        style={{
          color: disabled ? c.sub : fg,
          fontSize: 16,
          lineHeight: 22,
          fontWeight: '700',
          maxWidth: '100%',
          flexShrink: 1,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}
export function Panel({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const c = useColors();
  return (
    <View style={[s.box, { backgroundColor: c.panel, borderColor: c.line, gap: 16 }, style]}>{children}</View>
  );
}
export function Heading({ icon, title }: { icon: IconName; title: string }) {
  const c = useColors();
  return (
    <View style={s.row}>
      <Icon color={c.accent} name={icon} size={22} />
      <Text accessibilityRole="header" style={[s.h2, { color: c.ink, flex: 1 }]}>
        {title}
      </Text>
    </View>
  );
}
export function Meter({ value, total, label }: { value: number; total: number; label: string }) {
  const c = useColors();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: value }}
      style={{ height: 7, borderRadius: 8, backgroundColor: c.line, overflow: 'hidden' }}
    >
      <View
        style={{
          backgroundColor: value === total && total > 0 ? c.ok : c.accent,
          height: 7,
          borderRadius: 8,
          width: (100 * Math.min(1, value / Math.max(total, 1)) + '%') as `${number}%`,
        }}
      />
    </View>
  );
}
export function Code({ lines, active }: { lines: string[]; active?: number }) {
  return (
    <View style={{ backgroundColor: tokens.code, borderRadius: 16, paddingVertical: 14 }}>
      <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ flexGrow: 1 }}>
          {lines.map((line, i) => (
            <View
              key={i}
              accessible
              accessibilityLabel={i + 1 + ' ' + line}
              style={[
                s.row,
                {
                  paddingHorizontal: 12,
                  paddingVertical: 4,
                  borderLeftWidth: 3,
                  borderColor: active === i ? tokens.cyan : 'transparent',
                  backgroundColor: active === i ? '#25394F' : 'transparent',
                },
              ]}
            >
              <Text style={[s.code, { color: '#96A1BF', fontSize: 13 }]}>{i + 1}</Text>
              <Text style={[s.code, { color: '#F8FAFF' }]}>
                {line.split(/("[^"]*"|'[^']*'|\$\w+|\becho\b|<\?php|\b\d+\b)/g).map((t, j) => (
                  <Text
                    key={j}
                    style={{
                      color: t.startsWith('$')
                        ? tokens.cyan
                        : /^['"]/.test(t)
                          ? '#FFE09B'
                          : /^(echo|<\?php)/.test(t)
                            ? '#C9ADFF'
                            : /^\d/.test(t)
                              ? '#FFAFAE'
                              : '#F8FAFF',
                    }}
                  >
                    {t}
                  </Text>
                ))}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

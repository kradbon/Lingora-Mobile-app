import React from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, P, s, useColors } from '../academy/ui';
import { useWords } from '../academy/labels';
import { useI18n } from '../i18n';
import TopBar from './TopBar';
import { usePlayerStats } from '../hooks/usePlayerStats';

type Props = {
  children: React.ReactNode;
  loading?: boolean;
  error?: string | null;
  retry: () => void;
  navigation: any;
  lesson?: boolean;
};
export function Library({ children, loading, error, retry, navigation, lesson }: Props) {
  const stats = usePlayerStats(),
    c = useColors(),
    w = useWords(),
    { t } = useI18n();
  return (
    <SafeAreaView
      edges={lesson ? ['top', 'left', 'right', 'bottom'] : ['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: c.canvas }}
    >
      <ScrollView contentContainerStyle={[s.content, { paddingTop: 12 }]}>
        <TopBar
          {...stats}
          lesson={lesson}
          back={() => (lesson ? navigation.goBack() : navigation.getParent().popToTop())}
        />
        {loading ? (
          <View
            accessibilityLiveRegion="polite"
            style={[s.flow, { alignItems: 'center', paddingVertical: 36 }]}
          >
            <ActivityIndicator size="large" color={c.accent} />
            <P muted>{t('common.loading')}</P>
          </View>
        ) : error ? (
          <View accessibilityLiveRegion="polite" style={s.flow}>
            <P style={s.h2}>{t('home.errorTitle')}</P>
            <P muted>{error}</P>
            <Button title={w('retry')} onPress={retry} />
          </View>
        ) : (
          children
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

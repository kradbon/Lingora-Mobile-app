import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUnits } from '../data/units';
import { useI18n } from '../i18n';
import { s, P, useColors } from '../academy/ui';
import Icon from '../components/Icon';
import { icons } from '../theme';

// Compatibility screen for the earlier standalone quiz listing.
export default function StudyScreen({ navigation }: any) {
  const { t, lang } = useI18n(),
    c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
      <FlatList
        data={getUnits(lang)}
        contentContainerStyle={s.content}
        ListHeaderComponent={<P style={s.h1}>{t('study.title')}</P>}
        keyExtractor={(unit) => unit.id}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Unit', { id: item.id, returnTo: 'Path' })}
            style={({ pressed }) => [
              s.box,
              s.row,
              { backgroundColor: pressed ? c.soft : c.panel, borderColor: c.line },
            ]}
          >
            <Icon name={icons.tests} color={c.accent} size={24} />
            <View style={[s.group, { flex: 1 }]}>
              <P strong>{item.title}</P>
              <P muted>{t('study.quizOnly')}</P>
            </View>
            <Icon name={icons.next} color={c.sub} />
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

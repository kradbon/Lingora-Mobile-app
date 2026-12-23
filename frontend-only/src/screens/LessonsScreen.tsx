import React from 'react';
import { Pressable, View } from 'react-native';
import { useI18n } from '../i18n';
import { P, s, useColors } from '../academy/ui';
import { Library } from '../components/Library';
import { useLibrary } from '../hooks/useLibrary';
import { icons } from '../theme';
import Icon from '../components/Icon';

export default function LessonsScreen({ navigation }: any) {
  const { t } = useI18n(),
    c = useColors();
  const { sections, next, solved, status } = useLibrary();
  return (
    <Library {...status} navigation={navigation}>
      <P style={s.h1}>{t('lessons.title')}</P>
      <P muted>{t('lessons.subtitle')}</P>
      {sections.map((section) => (
        <View style={s.flow} key={section.id}>
          <P style={s.h2}>{section.title}</P>
          {section.units.map((unit) => {
            const total = unit.lessons.length;
            const count = unit.lessons.filter((q) => solved(q.id)).length;
            const done = total > 0 && count === total,
              locked = !done && !unit.lessons.some((q) => q.id === next?.id);
            return (
              <Pressable
                key={unit.id}
                accessibilityRole="button"
                accessibilityState={{ disabled: locked }}
                disabled={locked}
                onPress={() => navigation.getParent().navigate('Lesson', { id: unit.id })}
                style={({ pressed }) => [
                  s.row,
                  s.box,
                  {
                    borderColor: !locked && !done ? c.accent : c.line,
                    backgroundColor: pressed ? c.soft : c.panel,
                  },
                ]}
              >
                <Icon
                  name={locked ? icons.lock : done ? icons.done : icons.learn}
                  size={24}
                  color={locked ? c.sub : done ? c.ok : c.accent}
                />
                <View style={[s.group, { flex: 1 }]}>
                  <P strong>{unit.title}</P>
                  <P muted style={s.caption}>
                    {t('lesson.progress', { done: count, total })}
                  </P>
                </View>
                {!locked ? <Icon name={icons.next} color={c.sub} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </Library>
  );
}

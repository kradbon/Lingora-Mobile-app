import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useI18n } from '../i18n';
import { useWords } from '../academy/labels';
import { Button, Panel, P, s, useColors, Meter } from '../academy/ui';
import { Library } from '../components/Library';
import Icon from '../components/Icon';
import { useLibrary } from '../hooks/useLibrary';
import { icons } from '../theme';

export default function HomeScreen({ navigation }: any) {
  const { t } = useI18n(),
    w = useWords(),
    c = useColors();
  const { units, quizzes, completed, next, solved, status } = useLibrary();
  const [expanded, expand] = useState<string | null>(null);
  const current = units.find((l) => l.lessons.some((q) => q.id === next?.id));
  const open = (id: string) => navigation.getParent().navigate('Unit', { id, returnTo: 'Path' });
  return (
    <Library {...status} navigation={navigation}>
      <P style={s.h1}>{w('web')}</P>
      <Panel>
        <P muted>
          {w('solved')} · {completed.length} / {quizzes.length}
        </P>
        <Meter value={completed.length} total={quizzes.length} label={w('solved')} />
        {next && current ? (
          <>
            <P style={s.h2}>{current.title}</P>
            <Button
              icon="arrow-right"
              title={t('home.bannerMeta', {
                section: units.indexOf(current) + 1,
                unit: current.lessons.indexOf(next) + 1,
              })}
              onPress={() => open(next.id)}
            />
          </>
        ) : (
          <P strong>{t('profile.done')}</P>
        )}
        <Button
          title={t('lessons.title')}
          kind="soft"
          icon={icons.library}
          onPress={() => navigation.navigate('Lessons')}
        />
      </Panel>
      <P muted>{t('home.moreComingSub')}</P>
      {units.map((unit, i) => {
        const count = unit.lessons.filter((q) => solved(q.id)).length;
        const available = unit === current || count > 0;
        const show = available && (expanded ?? current?.id) === unit.id;
        return (
          <Panel key={unit.id} style={{ borderColor: unit === current ? c.accent : c.line }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: show, disabled: !available }}
              aria-expanded={show}
              disabled={!available}
              onPress={() => expand(show ? '' : unit.id)}
              style={[s.row, { minHeight: 48 }]}
            >
              <Icon
                name={!available ? icons.lock : unit === current ? icons.practice : icons.done}
                color={!available ? c.sub : unit === current ? c.accent : c.ok}
                size={26}
              />
              <View style={[s.group, { flex: 1 }]}>
                <P strong>{unit.title}</P>
                <P style={s.caption} muted>
                  {t('lesson.progress', { done: count, total: unit.lessons.length })}
                </P>
              </View>
              {available ? <Icon name={show ? 'chevron-up' : 'chevron-down'} color={c.sub} /> : null}
            </Pressable>
            {show ? (
              <View style={s.wrap}>
                {unit.lessons.map((q, j) => {
                  const done = solved(q.id),
                    active = next?.id === q.id,
                    locked = !active && !done;
                  const state = t(
                    done ? 'home.status.done' : active ? 'home.status.next' : 'home.status.locked',
                  );
                  return (
                    <Pressable
                      key={q.id}
                      accessibilityRole="button"
                      accessibilityLabel={t('home.nodeLabel', { section: i + 1, unit: j + 1, status: state })}
                      accessibilityState={{ disabled: locked }}
                      disabled={locked}
                      onPress={() => open(q.id)}
                      style={({ pressed }) => ({
                        minHeight: 68,
                        minWidth: 48,
                        flexGrow: 1,
                        flexBasis: '16%',
                        gap: 5,
                        padding: 6,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 14,
                        backgroundColor: active ? c.action : done ? c.soft : c.canvas,
                        opacity: pressed ? 0.75 : 1,
                      })}
                    >
                      <Icon
                        name={locked ? icons.lock : done ? icons.done : 'play'}
                        color={active ? 'white' : done ? c.ok : c.sub}
                      />
                      <P strong style={{ color: active ? 'white' : c.ink, fontSize: 14, lineHeight: 20 }}>
                        {j + 1}
                      </P>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </Panel>
        );
      })}
    </Library>
  );
}

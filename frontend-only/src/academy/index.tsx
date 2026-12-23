import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthProvider';
import { useI18n } from '../i18n';
import { icons, tokens } from '../theme';
import TabBar from '../components/TabBar';
import { useReturnFocus } from '../components/keyboard';
import Icon from '../components/Icon';
import { Mark } from './Art';
import { Learn, Profile, Review, Skills } from './Screens';
import { Studio } from './Studio';
import { Exercise, Lens } from './Lesson';
import { useAcademy } from './state';
import { Button, P, s, useColors, useLayout } from './ui';
import { useWords } from './labels';
import { finished, keyOf, lessons, type Lesson } from './engine';
import { lessonKey, startAnswer, type Answer, type Bookmark } from './resume';
import { useBookmark } from './useBookmark';

const tabs = ['learn', 'studio', 'review', 'skills', 'profile'] as const;
type Tab = (typeof tabs)[number];
function Page({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  const c = useColors();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, alignSelf: 'center', width: '100%', maxWidth: wide ? tokens.wide : tokens.content }}
      >
        {children}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function AcademyScreen({ navigation }: any) {
  const [tab, select] = useState<Tab>('learn');
  const { user, unavailable, refreshMe, localLogout } = useAuth();
  const w = useWords();
  const c = useColors();
  const { gutter, short, wide } = useLayout();
  const remember = useReturnFocus();
  const visit = (screen: string, params?: object) => {
    remember();
    navigation.navigate(screen, params);
  };
  const open = (l: Lesson, index = -1, review = false, bookmark?: Bookmark) =>
    visit('Workshop', { id: l.id, index, review, bookmark });
  const library = () => visit('Main');
  const [studioMounted, setup] = useState(false);
  return (
    <Page wide>
      {!short ? (
        <View style={[s.spread, { paddingHorizontal: gutter, paddingTop: 10, paddingBottom: 10 }]}>
          <View style={[s.row, { gap: 9, flexShrink: 1 }]}>
            <Mark />
            <Text
              style={{ fontSize: 23, flexShrink: 1, fontWeight: '700', letterSpacing: -0.8, color: c.ink }}
            >
              Lingora
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={w('profile')}
            onPress={() => select('profile')}
            style={({ pressed }) => [
              s.row,
              {
                gap: 8,
                minHeight: 48,
                minWidth: 52,
                paddingHorizontal: 12,
                backgroundColor: c.panel,
                borderWidth: 1,
                borderColor: c.line,
                borderRadius: 24,
                flexShrink: 1,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Icon name={icons.profile} color={c.accent} size={23} />
            <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '600', color: c.sub, flexShrink: 1 }}>
              {user?.name ?? w('guest')}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {localLogout ? (
        <View style={{ paddingHorizontal: gutter, paddingBottom: 12 }}>
          <P>{w('localLogout')}</P>
        </View>
      ) : null}
      {unavailable ? (
        <View style={{ paddingHorizontal: gutter, gap: 8, paddingBottom: 12 }}>
          <P>{w('unavailable')}</P>
          <Button title={w('retry')} kind="soft" onPress={refreshMe} />
        </View>
      ) : null}
      {studioMounted ? (
        <ScrollView
          style={{ display: tab === 'studio' ? 'flex' : 'none' }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: gutter, paddingTop: 12, paddingBottom: 40 }}
        >
          <Studio />
        </ScrollView>
      ) : null}
      {tab !== 'studio' ? (
        <ScrollView
          key={tab}
          contentContainerStyle={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: wide && tab !== 'review' ? tokens.wide : tokens.content,
            padding: gutter,
            paddingTop: 12,
            paddingBottom: 40,
          }}
        >
          {tab === 'learn' ? (
            <Learn open={open} library={library} />
          ) : tab === 'review' ? (
            <Review open={open} />
          ) : tab === 'skills' ? (
            <Skills />
          ) : (
            <Profile login={() => visit('Login')} library={library} />
          )}
        </ScrollView>
      ) : null}
      <TabBar
        items={tabs.map((id) => ({
          title: w(id),
          icon: icons[id],
          selected: tab === id,
          select: () => {
            if (id === 'studio') setup(true);
            select(id);
          },
        }))}
      />
    </Page>
  );
}
export function Workshop({ route, navigation }: any) {
  const w = useWords();
  const { progress } = useAcademy();
  const item = lessons.find((l) => l.id === route.params?.id);
  const close = () => navigation.goBack();
  if (
    !item ||
    item.requires.some(
      (id) =>
        !finished(
          lessons.find((l) => l.id === id)!,
          progress,
        ),
    )
  )
    return (
      <Page>
        <P>{w('prerequisite')}</P>
        <Button title={w('back')} onPress={close} />
      </Page>
    );
  return (
    <LessonSession
      item={item}
      initial={route.params.bookmark ?? null}
      start={route.params.index}
      review={route.params.review}
      close={close}
    />
  );
}
type Position = { line: number } | Answer | null;
function LessonSession({
  item,
  initial,
  start,
  review,
  close,
}: {
  item: Lesson;
  initial: Bookmark | null;
  start: number;
  review: boolean;
  close: () => void;
}) {
  const { lang } = useI18n();
  const c = useColors(),
    w = useWords();
  const { progress } = useAcademy();
  const scroll = useRef<ScrollView>(null);
  const draft = useBookmark(initial);
  const [position, set] = useState<Position>(() => {
    if (initial) {
      if ('line' in initial || initial.event) return initial;
      // Hint evidence may have been committed just before an interrupted autosave.
      const q = item.exercises.find((q) => keyOf(q) === initial.question)!;
      const { hints } = startAnswer(q, progress, Date.now());
      return { ...initial, hints: Math.max(hints, initial.hints) };
    }
    return item.exercises[start] ? startAnswer(item.exercises[start], progress, Date.now()) : { line: 0 };
  });
  const index = !position
    ? item.exercises.length
    : 'line' in position
      ? -1
      : item.exercises.findIndex((q) => keyOf(q) === position.question);
  const q = item.exercises[index];
  function move(next: Position) {
    set(next);
    if (!review) draft.save(next ? { lesson: lessonKey(item), ...next } : null);
  }
  function go(next: number) {
    const question = item.exercises[next];
    move(question ? startAnswer(question, progress, Date.now()) : null);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  return (
    <Page>
      <View style={[s.row, { paddingHorizontal: 12, paddingVertical: 8, gap: 8 }]}>
        <Button kind="plain" title={w('back')} icon="chevron-left" onPress={close} />
        <View style={{ flex: 1, backgroundColor: c.line, height: 6, borderRadius: 4 }}>
          <View
            style={{
              backgroundColor: c.accent,
              borderRadius: 4,
              height: 6,
              width: ((review ? 1 : Math.min(1, (index + 1) / item.exercises.length)) * 100 +
                '%') as `${number}%`,
            }}
          />
        </View>
        <P muted style={{ flexShrink: 1 }}>
          {review ? w('review') : Math.min(index + 1, item.exercises.length) + ' / ' + item.exercises.length}
        </P>
      </View>
      {draft.status === 'failed' ? (
        <View style={{ paddingHorizontal: 20 }}>
          <Text accessibilityRole="alert" style={{ color: c.error }}>
            {w('failed')}
          </Text>
          <View style={[s.wrap]}>
            <Button title={w('retry')} kind="soft" onPress={draft.retry} />
            <Button title={w('leaveUnsaved')} kind="plain" onPress={draft.discard} />
          </View>
        </View>
      ) : null}
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 48 }}
      >
        {position ? (
          'line' in position ? (
            <Lens lesson={item} line={position.line} setLine={(line) => move({ line })} start={() => go(0)} />
          ) : (
            <Exercise
              key={q.id}
              q={q}
              answer={position}
              save={move}
              advance={() => (review ? close() : go(index + 1))}
              last={!review && index === item.exercises.length - 1}
            />
          )
        ) : (
          <View style={s.flow}>
            <Icon name="check-circle-outline" size={48} color={c.ok} />
            <P focusOnShow style={s.h1}>
              {w('complete')}
            </P>
            <P>{item.summary[lang]}</P>
            {draft.status === 'saved' ? <P muted>{w('saved')}</P> : null}
            <Button title={w('learn')} onPress={close} />
          </View>
        )}
      </ScrollView>
    </Page>
  );
}

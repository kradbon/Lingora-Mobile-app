import React, { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useAuth } from '../context/AuthProvider';
import { LANGUAGE_OPTIONS, useI18n } from '../i18n';
import { useAcademy } from './state';
import { useWords } from './labels';
import { Button, P, s, useColors, Panel, Heading, Meter, useLayout } from './ui';
import { icons } from '../theme';
import { StackArt } from './Art';
import { StudyPlan } from './StudyPlan';
import Icon from '../components/Icon';
import { lessons, questions, dueQuestions, finished, keyOf, type Lesson, type Question } from './engine';

import { restore, type Bookmark } from './resume';

function NextReview() {
  const { progress, now } = useAcademy(),
    { lang } = useI18n(),
    c = useColors(),
    w = useWords();
  const upcoming = questions.map((q) => progress[keyOf(q)]?.due).filter((time) => time > now);
  if (!upcoming.length) return null;
  const date = new Date(Math.min(...upcoming)).toLocaleString(lang, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return (
    <View style={s.row}>
      <Icon name={icons.time} color={c.accent} />
      <P muted style={{ ...s.caption, flex: 1 }}>
        {w('later')} · {date}
      </P>
    </View>
  );
}
type Open = (l: Lesson, index?: number, review?: boolean, bookmark?: Bookmark) => void;
export function Learn({ open, library }: { open: Open; library: () => void }) {
  const { lang } = useI18n();
  const { user } = useAuth();
  const c = useColors();
  const w = useWords();
  const { progress: p, now, bookmarks, reloadBookmarks } = useAcademy();
  const due = dueQuestions(p, now);
  const { width, fontScale } = useWindowDimensions();
  const { wide } = useLayout();
  const saved = (bookmarks ?? []).map((b) => restore(b, p)).filter((b) => b !== null);
  const current = saved[0];
  const describe = ({ lesson, index, bookmark }: typeof current) =>
    'line' in bookmark
      ? w('step') + ' ' + (bookmark.line + 1) + ' / ' + lesson.steps.length
      : w('exercise') + ' ' + (index + 1) + ' / ' + lesson.exercises.length;
  const next = current?.lesson ?? lessons.find((l) => !finished(l, p)) ?? lessons[0];
  const target = due.length ? lessons.find((l) => l.exercises.includes(due[0]))! : next;
  const cursor = target.exercises.findIndex((q) => !p[keyOf(q)]?.completed);
  const started = target.exercises.some((q) => !!p[keyOf(q)]);
  const action = due.length
    ? 'due'
    : current
      ? 'resume'
      : cursor === -1
        ? 'open'
        : started
          ? 'resume'
          : 'start';
  const solved = questions.filter((q) => p[keyOf(q)]?.completed).length;
  const artSize = wide ? 106 : width > 480 ? 136 : width < 375 ? 86 : 102;
  const hero = (
    <View style={{ padding: 20, borderRadius: 24, gap: 18, backgroundColor: '#4931AD', overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          backgroundColor: '#533AC1',
          right: -96,
          top: -134,
          width: 316,
          height: 316,
          borderRadius: 158,
        }}
      />
      <View style={[s.spread, { gap: 10 }]}>
        <View style={{ flex: 1, gap: 10 }}>
          <Text style={[s.tag, { color: '#E0DEFF' }]}>
            PHP 8 · {String(lessons.indexOf(target) + 1).padStart(2, '0')} /{' '}
            {String(lessons.length).padStart(2, '0')}
          </Text>
          <Text style={[s.h1, { color: 'white', fontSize: 26, lineHeight: 32 }]}>{target.title[lang]}</Text>
          <View style={[s.row, { gap: 6 }]}>
            <Icon name={icons.time} size={18} color="#E4E2FF" />
            <Text style={{ fontSize: 14, color: '#F4F4FF', fontWeight: '600' }}>
              {due.length ? 2 : target.minutes} {w('minutes')}
            </Text>
          </View>
        </View>
        {width / fontScale >= 340 ? <StackArt size={artSize} /> : null}
      </View>
      <P style={{ color: '#F1EFFF' }}>{due.length ? w('reason') : target.goal[lang]}</P>
      {!due.length && current ? (
        <P strong style={{ color: 'white' }}>
          {describe(current)}
        </P>
      ) : null}
      <Button
        title={w(action)}
        kind="white"
        icon={due.length ? icons.review : 'arrow-right'}
        onPress={() =>
          due.length
            ? open(target, target.exercises.indexOf(due[0]), true)
            : open(target, started ? cursor : -1, false, current?.bookmark)
        }
      />
    </View>
  );
  return (
    <View style={s.section}>
      <View style={{ gap: 12 }}>
        <P style={s.h1}>{w('path')}</P>
        <View style={s.spread}>
          <P muted style={{ flexShrink: 1 }}>
            {w('solved')} · {solved} / {questions.length}
          </P>
          <View style={{ flexDirection: 'row', gap: 4, width: '43%' }}>
            {questions.map((q) => (
              <View
                key={q.id}
                style={{
                  height: 7,
                  flex: 1,
                  borderRadius: 5,
                  backgroundColor: p[keyOf(q)]?.completed ? c.accent : c.line,
                }}
              />
            ))}
          </View>
        </View>
      </View>
      <View style={[s.section, wide && { flexDirection: 'row' }]}>
        <View style={[s.flow, wide && { flex: 1 }]}>
          {hero}
          {bookmarks === null ? (
            <View style={s.group}>
              <Text accessibilityRole="alert" style={{ color: c.error }}>
                {w('readError')}
              </Text>
              <Button title={w('retry')} kind="soft" onPress={reloadBookmarks} />
            </View>
          ) : null}
          <StudyPlan />
          <NextReview />
        </View>
        <View style={[s.flow, wide && { flex: 1 }]}>
          <Heading title={w('map')} icon={icons.learn} />
          <View style={{ gap: 12 }}>
            {lessons.map((l, i) => {
              const done = finished(l, p);
              const blocked = l.requires.some(
                (id) =>
                  !finished(
                    lessons.find((a) => a.id === id)!,
                    p,
                  ),
              );
              const [latest, ...others] = saved.filter((b) => b.lesson === l);
              return (
                <Panel
                  key={l.id}
                  style={{ padding: 0, gap: 8, borderColor: !done && !blocked ? c.accent : c.line }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: blocked }}
                    disabled={blocked}
                    onPress={() => open(l, -1, false, latest?.bookmark)}
                    style={({ pressed }) => [
                      s.row,
                      { padding: 14, minHeight: 80, opacity: pressed ? 0.66 : 1 },
                    ]}
                  >
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: blocked ? c.canvas : c.soft,
                        borderRadius: 16,
                      }}
                    >
                      {done || blocked ? (
                        <Icon name={done ? icons.done : icons.lock} color={done ? c.ok : c.sub} />
                      ) : (
                        <P strong style={{ color: c.accent }}>
                          0{i + 1}
                        </P>
                      )}
                    </View>
                    <View style={{ flex: 1, gap: 5 }}>
                      <P strong>{l.title[lang]}</P>
                      <P muted style={{ fontSize: 14, lineHeight: 21 }}>
                        {blocked
                          ? w('prerequisite')
                          : latest
                            ? w('resume') + ' · ' + describe(latest)
                            : l.minutes +
                              ' ' +
                              w('minutes') +
                              '  ·  ' +
                              l.exercises.filter((q) => p[keyOf(q)]?.completed).length +
                              ' / ' +
                              l.exercises.length}
                      </P>
                    </View>
                    {!blocked ? <Icon name="chevron-right" color={c.sub} /> : null}
                  </Pressable>
                  {others.map((b, n) => (
                    <Button
                      key={n}
                      kind="soft"
                      title={w('restore') + ' ' + (others.length - n) + ' · ' + describe(b)}
                      onPress={() => open(l, -1, false, b.bookmark)}
                    />
                  ))}
                  {latest ? <Button title={w('fromStart')} kind="plain" onPress={() => open(l)} /> : null}
                </Panel>
              );
            })}
          </View>
          {user ? <Button title={w('web')} kind="soft" icon="web" onPress={library} /> : null}
          <View style={[s.row, { justifyContent: 'center', gap: 6 }]}>
            <Icon name="cellphone-check" color={c.sub} size={18} />
            <P muted style={{ fontSize: 14 }}>
              {w('scope')}
            </P>
          </View>
        </View>
      </View>
    </View>
  );
}
export function Review({ open }: { open: Open }) {
  const { progress: p, now } = useAcademy();
  const w = useWords(),
    c = useColors();
  const { lang } = useI18n();
  const due = dueQuestions(p, now);

  const card = (q: Question) => {
    const lesson = lessons.find((l) => l.exercises.includes(q))!;
    const evidence = p[keyOf(q)];
    const last = evidence.events?.[evidence.events.length - 1];
    const reason = evidence.hints
      ? 'afterHelp'
      : evidence.assisted
        ? 'afterMiss'
        : last?.assisted
          ? 'afterSupport'
          : 'recallDue';
    return (
      <Panel key={q.id}>
        <View style={s.row}>
          <Icon name={icons.review} color={c.accent} size={24} />
          <P strong style={{ flex: 1 }}>
            {lesson.title[lang]} · {w(q.kind)}
          </P>
        </View>
        <P>{q.prompt[lang]}</P>
        <P muted style={s.caption}>
          {w(reason)}
        </P>
        <Button title={w('review')} onPress={() => open(lesson, lesson.exercises.indexOf(q), true)} />
      </Panel>
    );
  };
  return (
    <View style={s.section}>
      <P style={s.h1}>{w('review')}</P>
      <Heading icon={icons.review} title={w('due') + ' · ' + due.length} />
      {due.length ? (
        due.map(card)
      ) : (
        <Panel>
          <View style={s.row}>
            <Icon name={icons.done} size={28} color={c.ok} />
            <P style={{ flex: 1 }}>{w('clear')}</P>
          </View>
        </Panel>
      )}
      <NextReview />
      <P muted>{w('reason')}</P>
    </View>
  );
}
export function Skills() {
  const { progress: p } = useAcademy();
  const c = useColors(),
    w = useWords();
  const { lang } = useI18n();
  const { wide } = useLayout();
  return (
    <View style={s.section}>
      <View style={{ gap: 12 }}>
        <P style={s.h1}>{w('skills')}</P>
        <P muted style={{ maxWidth: 660 }}>
          {w('evidence')}
        </P>
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', flexWrap: 'wrap', gap: 18 }}>
        {lessons.map((l, index) => (
          <Panel key={l.id} style={wide ? { flexGrow: 1, flexBasis: 270 } : {}}>
            <View style={s.row}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: c.soft,
                }}
              >
                <P strong style={{ color: c.accent }}>
                  0{index + 1}
                </P>
              </View>
              <P strong style={{ flex: 1, fontSize: 18 }}>
                {l.title[lang]}
              </P>
            </View>
            <P muted style={{ flexGrow: 1 }}>
              {l.goal[lang]}
            </P>
            {(['solved', 'solo', 'retained'] as const).map((k, i) => {
              const count = l.exercises.filter((q) => {
                const e = p[keyOf(q)];
                return e && [e.completed, e.independent, e.retained > 0][i];
              }).length;
              return (
                <View key={k} style={s.group}>
                  <View style={s.spread}>
                    <P style={{ flexShrink: 1 }}>{w(k)}</P>
                    <P strong style={{ color: c.accent, fontVariant: ['tabular-nums'] }}>
                      {count} / {l.exercises.length}
                    </P>
                  </View>
                  <Meter label={w(k)} value={count} total={l.exercises.length} />
                </View>
              );
            })}
          </Panel>
        ))}
      </View>
    </View>
  );
}
export function Profile({ login, library }: { login: () => void; library: () => void }) {
  const { lang, setLang, t } = useI18n(),
    { user, logout, refreshMe, unavailable } = useAuth();
  const { mode, changeMode } = useAcademy();
  const w = useWords();
  const c = useColors();
  const [error, fail] = useState(false);
  async function save(fn: () => Promise<void>) {
    fail(false);
    try {
      await fn();
    } catch {
      fail(true);
    }
  }
  const { wide } = useLayout();
  return (
    <View style={[s.section, wide && { flexDirection: 'row' }]}>
      <View style={[s.flow, wide && { flex: 1 }]}>
        <View style={s.row}>
          <Icon name={icons.profile} size={42} color={c.accent} />
          <P style={{ ...s.h1, flex: 1 }}>{user?.name ?? w('guest')}</P>
        </View>
        <P muted>{w('local')}</P>
        <StudyPlan profile />
        {error ? (
          <Text accessibilityRole="alert" style={{ color: c.error }}>
            {w('failed')}
          </Text>
        ) : null}
      </View>
      <View style={[s.flow, wide && { flex: 1 }]}>
        <Panel>
          <Heading title={t('profile.language')} icon={icons.language} />
          <View style={s.wrap}>
            {LANGUAGE_OPTIONS.map((l) => (
              <Button
                selected={lang === l.id}
                style={{ flexGrow: 1, paddingHorizontal: 6 }}
                kind={lang === l.id ? 'soft' : 'plain'}
                key={l.id}
                title={l.label}
                onPress={() => void save(() => setLang(l.id))}
              />
            ))}
          </View>
          <View style={{ height: 1, backgroundColor: c.line }} />
          <Heading title={w('theme')} icon={icons.theme} />
          <View style={s.wrap}>
            {(['system', 'light', 'dark'] as const).map((m) => (
              <Button
                selected={mode === m}
                style={{ flexGrow: 1, flexDirection: 'column', paddingHorizontal: 6 }}
                kind={mode === m ? 'soft' : 'plain'}
                key={m}
                title={w(m)}
                icon={m === 'system' ? 'cellphone' : m === 'dark' ? 'weather-night' : 'white-balance-sunny'}
                onPress={() => void save(() => changeMode(m))}
              />
            ))}
          </View>
        </Panel>
        {user ? (
          <>
            <Button title={w('web')} icon={icons.library} onPress={library} />
            <Button title={t('profile.refresh')} icon="refresh" kind="soft" onPress={refreshMe} />
            <Button
              title={t('profile.logout')}
              icon="logout"
              kind="plain"
              onPress={() => void save(logout)}
            />
          </>
        ) : unavailable ? (
          <Button title={w('retry')} kind="soft" onPress={refreshMe} />
        ) : (
          <Button title={w('account')} icon="login" onPress={login} />
        )}
      </View>
    </View>
  );
}

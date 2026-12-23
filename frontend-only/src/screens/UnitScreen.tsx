import React, { useEffect, useMemo, useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, P, Panel, Heading, s, useColors } from '../academy/ui';
import { useWords } from '../academy/labels';
import Icon from '../components/Icon';
import { groupKeys, useWebFocus } from '../components/keyboard';
import { icons } from '../theme';
import { OFFLINE_MODE } from '../config';
import { getLesson, getUnit, submitAnswer, type LessonDetail, type UnitDetail } from '../api/study';
import { getLessonById, getQuizIdsByLessonId, getQuizMetaById, getQuizOrder } from '../data/lessons';
import { getUnitById } from '../data/units';
import { useI18n } from '../i18n';
import { getHearts, setHearts, getGems, setGems } from '../player';

type Step = 'quiz' | 'done';
type ReturnMode = 'Lesson' | 'Path' | 'Back';

export default function UnitScreen({ route, navigation }: any) {
  const { t, lang } = useI18n();
  const unitId: string | undefined = route.params?.id;
  const returnTo: ReturnMode = route.params?.returnTo ?? 'Path';
  const [unit, setUnit] = useState<UnitDetail | null>(null);
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>('quiz');
  const [choice, setChoice] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const retry = useRef<{ unit: string; choice: number; id: string } | null>(null);
  const [heartsLeft, setHeartsLeft] = useState(5);

  const c = useColors(),
    w = useWords();
  const [generation, reload] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      setOfflineMode(OFFLINE_MODE);
      setStep('quiz');
      setChoice(null);
      setFeedback(null);
      setBusy(false);
      const hearts = await getHearts().catch(() => null);
      if (cancelled) return;
      if (hearts === null) {
        setError(w('readError'));
        setLoading(false);
        return;
      }
      setHeartsLeft(hearts);
      try {
        if (!unitId) throw new Error('missing_unit_id');
        const data = await getUnit(unitId);
        const lessonData = await getLesson(data.lessonId);
        if (cancelled) return;
        setUnit(data);
        setLesson(lessonData);
      } catch (e: any) {
        const fallback = unitId ? getUnitById(lang, unitId) : null;
        const lessonFallback = fallback ? getLessonById(lang, fallback.lessonId) : null;
        if (fallback) {
          if (cancelled) return;
          setOfflineMode(true);
          setUnit({
            id: fallback.id,
            title: fallback.title,
            lessonId: fallback.lessonId,
            quiz: { question: fallback.quiz.question, choices: fallback.quiz.choices },
          });
          setLesson(
            lessonFallback
              ? {
                  id: lessonFallback.id,
                  title: lessonFallback.title,
                  learn: lessonFallback.learn,
                  quizIds: lessonFallback.quizIds,
                }
              : null,
          );
        } else {
          if (cancelled) return;
          setError(t('errors.loadUnitFailed'));
          setUnit(null);
          setLesson(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [unitId, t, lang, generation]);

  const resetQuiz = () => {
    setChoice(null);
    setFeedback(null);
  };

  const check = async () => {
    if (!unit || choice === null || sending.current || feedback !== null) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      if (retry.current?.unit !== unit.id || retry.current.choice !== choice) {
        retry.current = { unit: unit.id, choice, id: randomUUID() };
      }
      const res = await submitAnswer(unit.id, choice, { offline: offlineMode, attemptId: retry.current.id });
      retry.current = null;
      if (res.correct) {
        setFeedback('correct');
      } else {
        setFeedback('incorrect');
        const newHearts = Math.max(0, heartsLeft - 1);
        setHeartsLeft(newHearts);
        await setHearts(newHearts);
      }
    } catch (e: any) {
      setError(t('errors.submitAnswerFailed'));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const quizMeta = useMemo(() => (unit ? getQuizMetaById(unit.id) : null), [unit]);
  const lessonQuizIds = useMemo(() => (unit ? getQuizIdsByLessonId(unit.lessonId) : []), [unit]);

  const nextQuizInLesson = useMemo(() => {
    if (!unit || !lessonQuizIds.length) return null;
    const idx = lessonQuizIds.indexOf(unit.id);
    if (idx === -1) return null;
    return lessonQuizIds[idx + 1] ?? null;
  }, [unit, lessonQuizIds]);

  const nextQuizInPath = useMemo(() => {
    if (!unit) return null;
    const order = getQuizOrder();
    const idx = order.indexOf(unit.id);
    if (idx === -1) return null;
    return order[idx + 1] ?? null;
  }, [unit]);

  const nextQuizId = returnTo === 'Lesson' ? nextQuizInLesson : returnTo === 'Back' ? null : nextQuizInPath;

  const advance = async () => {
    if (busy || sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      const nextGems = (await getGems()) + 10;
      await setGems(nextGems);
    } catch {
      setError(w('failed'));
      return;
    } finally {
      setBusy(false);
    }
    resetQuiz();
    if (nextQuizId) {
      navigation.replace('Unit', { id: nextQuizId, returnTo });
    } else {
      setStep('done');
    }
  };

  const goToLessons = () => {
    navigation.navigate('Main', { screen: 'Lessons' });
  };

  const summary = lesson?.learn.summary ?? [];
  const locked = feedback !== null || busy;
  const correct = feedback === 'correct';
  const feedbackFocus = useWebFocus<View>(feedback !== null);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScrollView contentContainerStyle={[s.content, { paddingTop: 12 }]}>
        <View style={s.spread}>
          <Button title={w('back')} icon="chevron-left" kind="plain" onPress={() => navigation.goBack()} />
          <View style={s.row} accessible accessibilityLabel={t('hearts.title') + ' ' + heartsLeft}>
            <Icon name="heart" color={c.error} size={22} />
            <P strong>{heartsLeft}</P>
          </View>
        </View>
        {loading ? (
          <ActivityIndicator color={c.accent} />
        ) : !unit ? (
          <>
            <P style={s.h1}>{t('unit.errorTitle')}</P>
            <P muted>{error}</P>
            <Button title={w('retry')} onPress={() => reload((n) => n + 1)} />
          </>
        ) : (
          <>
            <View style={s.group}>
              {quizMeta ? (
                <P style={{ ...s.tag, color: c.accent }}>
                  {t('home.bannerMeta', { section: quizMeta.lessonIndex, unit: quizMeta.quizIndex })}
                </P>
              ) : null}
              <P style={s.h2}>{lesson?.title ?? unit.title}</P>
              {offlineMode ? (
                <P muted style={s.caption}>
                  {t('unit.offline')}
                </P>
              ) : null}
            </View>
            {step === 'quiz' ? (
              <>
                <P focusOnShow={!feedback} strong>
                  {unit.quiz.question}
                </P>
                <View
                  accessibilityRole="radiogroup"
                  accessibilityLabel={unit.quiz.question}
                  style={{ gap: 12 }}
                >
                  {unit.quiz.choices.map((value, i) => {
                    const selected = choice === i;
                    const tint = selected ? (correct ? c.ok : feedback ? c.error : c.accent) : c.sub;
                    return (
                      <Pressable
                        key={i}
                        {...groupKeys('radio', i, i === (choice ?? 0), setChoice, locked)}
                        accessibilityRole="radio"
                        accessibilityLabel={value}
                        aria-checked={selected}
                        accessibilityState={{ checked: selected, disabled: locked }}
                        disabled={locked}
                        onPress={() => setChoice(i)}
                        style={({ pressed }) => [
                          s.box,
                          s.row,
                          {
                            minHeight: 56,
                            borderColor: selected ? tint : c.line,
                            backgroundColor: pressed || selected ? c.soft : c.panel,
                          },
                        ]}
                      >
                        <Icon
                          name={
                            selected
                              ? correct
                                ? icons.done
                                : feedback
                                  ? 'close-circle-outline'
                                  : 'radiobox-marked'
                              : 'radiobox-blank'
                          }
                          color={tint}
                          size={22}
                        />
                        <P style={{ flex: 1 }}>{value}</P>
                      </Pressable>
                    );
                  })}
                </View>
                {error ? (
                  <Text accessibilityRole="alert" style={{ color: c.error }}>
                    {error}
                  </Text>
                ) : null}
                {feedback ? (
                  <View
                    {...feedbackFocus}
                    accessibilityLiveRegion="polite"
                    style={[
                      s.box,
                      s.row,
                      { backgroundColor: c.panel, borderColor: correct ? c.ok : c.error },
                    ]}
                  >
                    <Icon
                      name={correct ? icons.done : 'close-circle-outline'}
                      size={22}
                      color={correct ? c.ok : c.error}
                    />
                    <P strong style={{ flex: 1 }}>
                      {t(correct ? 'unit.correct' : 'unit.incorrect')}
                    </P>
                  </View>
                ) : null}
                <Button
                  title={t(
                    correct
                      ? 'unit.continue'
                      : feedback
                        ? 'unit.tryAgain'
                        : choice === null
                          ? 'unit.selectAnswer'
                          : 'unit.check',
                  )}
                  disabled={choice === null}
                  busy={busy}
                  onPress={correct ? advance : feedback ? resetQuiz : check}
                />
              </>
            ) : (
              <Panel>
                <Heading title={t('unit.complete')} icon={icons.done} />
                {summary.length ? (
                  <>
                    <P strong>{t('unit.summary')}</P>
                    {summary.map((line, i) => (
                      <P key={i}>{line}</P>
                    ))}
                  </>
                ) : (
                  <P muted>{t('unit.keepGoing')}</P>
                )}
                <Button
                  title={t(
                    returnTo === 'Lesson'
                      ? 'lesson.backToLessons'
                      : returnTo === 'Back'
                        ? 'unit.goBack'
                        : 'unit.backToPath',
                  )}
                  onPress={returnTo === 'Lesson' ? goToLessons : () => navigation.goBack()}
                />
              </Panel>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

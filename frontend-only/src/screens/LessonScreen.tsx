import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getLesson, getProgress, type LessonDetail, type UnitProgress } from '../api/study';
import { useI18n } from '../i18n';
import { Library } from '../components/Library';
import { Button, Panel, P, Code, s, Heading, Meter } from '../academy/ui';
import { icons } from '../theme';

export default function LessonScreen({ navigation, route }: any) {
  const { t, lang } = useI18n();
  const lessonId: string | undefined = route.params?.id;
  const [lesson, setLesson] = useState<LessonDetail | null>(null);
  const [progress, setProgress] = useState<UnitProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllDetails, setShowAllDetails] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      if (!lessonId) throw new Error('missing_lesson_id');
      const [l, p] = await Promise.all([getLesson(lessonId), getProgress()]);
      setLesson(l);
      setProgress(p);
    } catch (e: any) {
      setError(t('errors.loadCurriculumFailed'));
      setLesson(null);
      setProgress([]);
    } finally {
      setLoading(false);
    }
  }, [lessonId, t]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load, lang]),
  );

  const progressById = useMemo(() => new Map(progress.map((p) => [p.unit_id, p])), [progress]);
  const quizTotal = lesson?.quizIds.length ?? 0;
  const completedCount = useMemo(() => {
    if (!lesson) return 0;
    return lesson.quizIds.filter((id) => progressById.get(id)?.completed).length;
  }, [lesson, progressById]);

  const details = lesson?.learn.details ?? [];
  const visibleDetails = showAllDetails ? details : details.slice(0, 3);

  const startQuizzes = () => {
    if (!lesson?.quizIds.length) return;
    navigation.navigate('Unit', { id: lesson.quizIds[0], returnTo: 'Lesson' });
  };

  return (
    <Library lesson navigation={navigation} loading={loading} error={error} retry={load}>
      {lesson ? (
        <>
          <P style={s.h1}>{lesson.title}</P>
          <View style={s.group}>
            <P muted>
              {t('lesson.quizCount', { count: quizTotal })} ·{' '}
              {t('lesson.progress', { done: completedCount, total: quizTotal })}
            </P>
            <Meter label={lesson.title} value={completedCount} total={quizTotal} />
          </View>
          <P>{lesson.learn.text}</P>
          {lesson.learn.code ? <Code lines={lesson.learn.code.split('\n')} /> : null}
          {details.length ? (
            <Panel>
              <Heading icon={icons.learn} title={t('unit.details')} />
              {visibleDetails.map((line, i) => (
                <View key={i} style={[s.row, { alignItems: 'flex-start' }]}>
                  <P strong>{i + 1}.</P>
                  <P style={{ flex: 1 }}>{line}</P>
                </View>
              ))}
              {details.length > 3 ? (
                <Button
                  kind="soft"
                  title={t(showAllDetails ? 'unit.showLess' : 'unit.showMore')}
                  icon={showAllDetails ? 'chevron-up' : 'chevron-down'}
                  onPress={() => setShowAllDetails((v) => !v)}
                />
              ) : null}
            </Panel>
          ) : null}
          <Button
            title={t('lesson.startQuizzes')}
            icon="arrow-right"
            disabled={!quizTotal}
            onPress={startQuizzes}
          />
        </>
      ) : null}
    </Library>
  );
}

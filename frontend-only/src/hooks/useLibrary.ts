import { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { getCurriculum, getProgress, type CurriculumSection, type UnitProgress } from '../api/study';
import { useI18n } from '../i18n';

export function useLibrary() {
  const { t } = useI18n();
  const [sections, setSections] = useState<CurriculumSection[]>([]);
  const [progress, setProgress] = useState<UnitProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let live = true;
      setError(null);
      setLoading(true);
      Promise.all([getCurriculum(), getProgress()])
        .then(([data, result]) => {
          if (live) {
            setSections(data.sections);
            setProgress(result);
          }
        })
        .catch(() => {
          if (live) setError(t('errors.loadCurriculumFailed'));
        })
        .finally(() => {
          if (live) setLoading(false);
        });
      return () => {
        live = false;
      };
    }, [t, revision]),
  );
  const results = new Map(progress.map((p) => [p.unit_id, p]));
  const units = sections.flatMap((section) => section.units);
  const quizzes = units.flatMap((unit) => unit.lessons);
  const solved = (id: string) => !!results.get(id)?.completed;
  const completed = quizzes.filter((q) => solved(q.id));
  const mistakes = quizzes.filter((q) => !solved(q.id) && (results.get(q.id)?.attempts ?? 0) > 0);
  const next = quizzes.find((q) => !solved(q.id));
  return {
    sections,
    units,
    quizzes,
    completed,
    mistakes,
    next,
    solved,
    status: { loading, error, retry: () => setRevision((n) => n + 1) },
  };
}

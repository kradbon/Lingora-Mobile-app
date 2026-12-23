import React from 'react';
import { useWords } from '../academy/labels';
import { Button, P, Panel, s, Heading, Meter } from '../academy/ui';
import { Library } from '../components/Library';
import { useLibrary } from '../hooks/useLibrary';
import { icons } from '../theme';

// Preserve the legacy route. Only show results derived from this learner's progress.
export default function LeagueScreen({ navigation }: any) {
  const w = useWords();
  const { sections, completed, solved, quizzes, status } = useLibrary();
  return (
    <Library {...status} navigation={navigation}>
      <P style={s.h1}>{w('skills')}</P>
      <Heading title={w('web')} icon={icons.library} />
      <P>
        {w('solved')} · {completed.length} / {quizzes.length}
      </P>
      <P strong>{completed.length * 10} XP</P>
      {sections.map((section) => {
        const questions = section.units.flatMap((unit) => unit.lessons);
        const count = questions.filter((q) => solved(q.id)).length;
        return (
          <Panel key={section.id}>
            <P strong>{section.title}</P>
            <Meter value={count} total={questions.length} label={section.title} />
            <P muted>
              {w('solved')} · {count} / {questions.length}
            </P>
          </Panel>
        );
      })}
      <Button title={w('learn')} icon={icons.learn} onPress={() => navigation.navigate('Home')} />
    </Library>
  );
}

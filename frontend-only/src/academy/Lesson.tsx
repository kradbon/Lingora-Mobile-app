import React, { useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, Text, TextInput, View } from 'react-native';
import Icon from '../components/Icon';
import { groupKeys, useWebFocus } from '../components/keyboard';
import { useI18n } from '../i18n';
import { grade, keyOf, type Lesson, type Question } from './engine';
import { useAcademy } from './state';
import { Button, Code, P, s, useColors } from './ui';
import { useWords } from './labels';
import { StaleExercise } from './storage';
import { startAnswer, type Answer } from './resume';

export function Lens({
  lesson,
  start,
  line,
  setLine,
}: {
  lesson: Lesson;
  start: () => void;
  line: number;
  setLine: (line: number) => void;
}) {
  const { lang } = useI18n();
  const w = useWords();
  const c = useColors();
  const step = lesson.steps[line];
  return (
    <View style={s.flow}>
      <P focusOnShow style={s.h1}>
        {lesson.title[lang]}
      </P>
      <P strong>{lesson.goal[lang]}</P>
      <View style={{ borderLeftWidth: 3, borderColor: c.accent, paddingLeft: 14, gap: 4 }}>
        <P style={{ ...s.tag, color: c.accent }}>{w('before')}</P>
        <P>{lesson.recall[lang]}</P>
      </View>
      <P muted>{lesson.concept[lang]}</P>
      <View style={[s.spread, { flexWrap: 'wrap' }]}>
        <P strong style={{ flexShrink: 1 }}>
          {w('lens')}
        </P>
        <P muted>
          {line + 1} / {lesson.steps.length}
        </P>
      </View>
      <Code lines={lesson.steps.map((t) => t.line)} active={line} />
      <View
        accessibilityLiveRegion="polite"
        style={[s.box, { backgroundColor: c.panel, borderColor: c.line }]}
      >
        {(
          [
            ['memory', step.memory],
            ['output', step.output],
          ] as const
        ).map(([key, value]) => (
          <View key={key} style={[s.spread, { flexWrap: 'wrap', gap: 8 }]}>
            <P muted>{w(key)}</P>
            <P style={{ ...s.code, color: c.accent, flexShrink: 1 }}>{value || w('empty')}</P>
          </View>
        ))}
        <View style={{ height: 1, backgroundColor: c.line }} />
        <P>{step.note[lang]}</P>
      </View>
      <View style={s.wrap}>
        <View style={{ flexGrow: 1, flexBasis: 120 }}>
          <Button
            kind="soft"
            title={w('previousStep')}
            disabled={line === 0}
            onPress={() => setLine(line - 1)}
          />
        </View>
        <View style={{ flexGrow: 2, flexBasis: 128 }}>
          {line < lesson.steps.length - 1 ? (
            <Button title={w('next')} icon="step-forward" onPress={() => setLine(line + 1)} />
          ) : (
            <Button title={w('practice')} onPress={start} />
          )}
        </View>
      </View>
    </View>
  );
}

function OrderLines({
  q,
  input,
  change,
  locked,
  checkButton,
}: {
  q: Extract<Question, { kind: 'order' }>;
  input: string;
  change: (value: string) => void;
  locked: boolean;
  checkButton: React.RefObject<View | null>;
}) {
  const c = useColors(),
    w = useWords();
  const lines = q.code.split('\n');
  const chosen = input ? input.split(',').map(Number) : [];
  const buttons = useRef<Record<number, View | null>>({});
  const pendingFocus = useRef<number | 'check' | null>(null);
  React.useEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    if (target !== null) {
      const node = target === 'check' ? checkButton.current : buttons.current[target];
      node?.focus();
    }
  }, [input, checkButton]);
  function update(next: number[], undone?: number) {
    // Selecting a line disables that button. Move by display order without
    // revealing the answer, or back to the line restored by Undo.
    if (Platform.OS === 'web' && document.activeElement?.matches(':focus-visible')) {
      pendingFocus.current = undone ?? q.order.find((i) => !next.includes(i)) ?? 'check';
    }
    change(next.join(','));
  }
  return (
    <View style={{ gap: 12 }}>
      <View accessibilityLiveRegion="polite">
        <Code lines={[lines[0], ...chosen.map((i) => lines[i])]} />
      </View>
      <Button
        title={w('undoLine')}
        icon="undo"
        kind="plain"
        disabled={locked || !input}
        onPress={() => update(chosen.slice(0, -1), chosen[chosen.length - 1])}
      />
      {q.order.map((i) => {
        const position = chosen.indexOf(i);
        const disabled = locked || position >= 0;
        return (
          <Pressable
            key={i}
            ref={(node) => {
              buttons.current[i] = node;
            }}
            accessibilityRole="button"
            accessibilityLabel={lines[i]}
            aria-pressed={position >= 0}
            accessibilityState={{ disabled, selected: position >= 0 }}
            disabled={disabled}
            onPress={() => update([...chosen, i])}
            style={({ pressed }) => [
              s.row,
              s.box,
              {
                padding: 12,
                minHeight: 50,
                borderColor: c.line,
                backgroundColor: pressed || position >= 0 ? c.soft : c.panel,
              },
            ]}
          >
            <P strong style={{ color: c.accent }}>
              {position < 0 ? '+' : position + 1}
            </P>
            <P style={{ ...s.code, flexShrink: 1 }}>{lines[i]}</P>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Exercise({
  q,
  advance,
  last,
  answer,
  save,
}: {
  q: Question;
  advance: () => void;
  last: boolean;
  answer: Answer;
  save: (next: Answer) => void;
}) {
  const { lang } = useI18n();
  const w = useWords();
  const c = useColors();
  const { attempt, saveHint, progress } = useAcademy();
  const [stale, setStale] = useState(false);
  const { input, hints, attempts } = answer;
  const checkButton = useRef<View>(null);
  const [newHint, setNewHint] = useState<number | null>(null);
  const change = (value: string) => save({ ...answer, input: value });
  const ready = !!input && (q.kind !== 'order' || input.split(',').length === q.order.length);
  const result = answer.event ? grade(q, input) : null;
  const feedbackFocus = useWebFocus<View>(result !== null);
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const errorFocus = useWebFocus<Text>(error);
  const pending = useRef(false);
  const feedback =
    q.kind === 'choice' ? q.choices.find((x) => x.value === input)?.feedback?.[lang] : undefined;
  async function showHint() {
    if (pending.current || result !== null || hints >= q.hints.length) return;
    pending.current = true;
    wait(true);
    fail(false);
    try {
      await saveHint(q, hints + 1, attempts);
      save({ ...answer, hints: hints + 1 });
      setNewHint(hints);
    } catch (e) {
      if (e instanceof StaleExercise) setStale(true);
      else fail(true);
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  async function check() {
    if (pending.current || !ready || result !== null) return;
    setNewHint(null);
    Keyboard.dismiss();
    pending.current = true;
    wait(true);
    fail(false);
    const ok = grade(q, input);
    try {
      const event = await attempt(q, ok, hints > 0, attempts);
      save({ ...answer, attempts: attempts + 1, event });
    } catch (e) {
      if (e instanceof StaleExercise) setStale(true);
      else fail(true);
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  if (stale)
    return (
      <View style={s.flow}>
        <P focusOnShow>{w('stale')}</P>
        <Button
          title={w('retry')}
          onPress={() => {
            save(startAnswer(q, progress, Date.now()));
            setStale(false);
          }}
        />
      </View>
    );
  const locked = busy || result !== null;
  return (
    <View style={s.flow}>
      <P focusOnShow={result === null} style={s.h1}>
        {w(q.kind)}
      </P>
      <P>{q.prompt[lang]}</P>
      {q.kind === 'order' ? (
        <OrderLines q={q} input={input} change={change} locked={locked} checkButton={checkButton} />
      ) : (
        <>
          <Code lines={q.code.split('\n')} />
          {q.kind === 'choice' ? (
            <View accessibilityRole="radiogroup" accessibilityLabel={q.prompt[lang]} style={s.flow}>
              {q.choices.map(({ value }, index) => (
                <Pressable
                  key={value}
                  {...groupKeys(
                    'radio',
                    index,
                    input ? input === value : index === 0,
                    (i) => change(q.choices[i].value),
                    locked,
                  )}
                  disabled={locked}
                  accessibilityLabel={value}
                  accessibilityRole="radio"
                  aria-checked={input === value}
                  accessibilityState={{ checked: input === value, disabled: locked }}
                  onPress={() => change(value)}
                  style={({ pressed }) => [
                    s.box,
                    s.row,
                    {
                      backgroundColor: input === value ? c.soft : c.panel,
                      borderColor: input === value ? c.accent : c.line,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Icon
                    name={input === value ? 'radiobox-marked' : 'radiobox-blank'}
                    color={input === value ? c.accent : c.sub}
                  />
                  <P style={{ ...s.code, flexShrink: 1 }}>{value}</P>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              <P muted>{w('exact')}</P>
              <TextInput
                value={input}
                accessibilityLabel={w('output')}
                editable={!locked}
                onChangeText={change}
                onSubmitEditing={check}
                blurOnSubmit={Platform.OS !== 'web'}
                autoCorrect={false}
                autoCapitalize="none"
                maxLength={128}
                placeholder={w('output')}
                placeholderTextColor={c.sub}
                style={[
                  s.box,
                  s.code,
                  {
                    width: '100%',
                    minWidth: 0,
                    minHeight: 56,
                    backgroundColor: c.panel,
                    color: c.ink,
                    borderColor: c.accent,
                  },
                ]}
              />
            </View>
          )}
        </>
      )}
      {result !== true &&
        q.hints.slice(0, hints).map((h, i) => (
          <P key={i} muted focusOnShow={newHint === i && result === null}>
            {h[lang]}
          </P>
        ))}
      {result === null && hints < q.hints.length ? (
        <Button
          title={w('hint') + ' ' + (hints + 1) + ' / ' + q.hints.length}
          icon="lightbulb-outline"
          kind="plain"
          disabled={busy}
          onPress={showHint}
        />
      ) : null}
      {error ? (
        <Text {...errorFocus} accessibilityRole="alert" style={{ color: c.error }}>
          {w('failed')}
        </Text>
      ) : null}
      {result !== null ? (
        <View
          {...feedbackFocus}
          accessibilityLiveRegion="polite"
          style={[s.box, { backgroundColor: c.panel, borderColor: result ? c.ok : c.error }]}
        >
          <P strong style={{ color: result ? c.ok : c.error }}>
            {result ? w('correct') : w('miss')}
          </P>
          <P>{result ? q.why[lang] : (feedback ?? q.hints[Math.min(hints, q.hints.length - 1)][lang])}</P>
          {!result && (progress[keyOf(q)]?.missed ?? 0) >= 2 ? <P>{q.why[lang]}</P> : null}
        </View>
      ) : null}
      {result === true ? (
        <Button title={w(last ? 'finish' : 'next')} onPress={advance} />
      ) : result === false ? (
        <Button
          title={w('retry')}
          onPress={() => save({ question: keyOf(q), attempts, input: '', hints: Math.max(1, hints) })}
        />
      ) : (
        <Button buttonRef={checkButton} title={w('check')} disabled={!ready} busy={busy} onPress={check} />
      )}
    </View>
  );
}

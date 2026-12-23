import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LANGUAGE_OPTIONS, useI18n } from '../i18n';
import { useWebFocus } from '../components/keyboard';
import { useWords, type Label } from './labels';
import {
  dailyMinutes,
  dailyPractice,
  dailyTarget,
  experienceLevels,
  goals,
  initialPlan,
  readPlan,
  recommendation,
  type Plan,
  type PlanSetting,
} from './plan';
import { useAcademy } from './state';
import { serialize } from './storage';
import { Button, P, s, useColors, Meter } from './ui';

function Options<T extends string | number>({
  title,
  items,
  value,
  label,
  choose,
  disabled,
}: {
  title: string;
  items: readonly T[];
  value: T | null;
  label: (item: T) => string;
  choose: (item: T) => void;
  disabled: boolean;
}) {
  const c = useColors();
  return (
    <View style={{ gap: 12 }}>
      <P strong>{title}</P>
      <View style={s.wrap}>
        {items.map((item) => (
          <Button
            key={item}
            title={label(item)}
            style={{
              backgroundColor: item === value ? c.soft : c.panel,
              borderColor: item === value ? c.accent : c.line,
              flexGrow: 1,
            }}
            selected={item === value}
            kind={item === value ? 'soft' : 'plain'}
            disabled={disabled}
            onPress={() => choose(item)}
          />
        ))}
      </View>
    </View>
  );
}

type Save = (plan: Plan | 'skipped', expected: PlanSetting) => Promise<void>;

// The web Modal's reverse focus search stops on the ScrollView itself.
// Wrap at the enabled buttons instead, including when the quiz disables Save.
function cyclePlanButtons(event: React.KeyboardEvent<HTMLElement>) {
  if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
  const buttons = event.currentTarget.querySelectorAll<HTMLElement>('[role=button][tabindex="0"]');
  const first = buttons[0],
    last = buttons[buttons.length - 1];
  if (first && event.target === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

function Editor({ initial, save, close }: { initial: PlanSetting; save: Save; close: () => void }) {
  const w = useWords(),
    c = useColors();
  const { lang, setLang, t } = useI18n();
  const [plan, setPlan] = useState<Plan>(initial && initial !== 'skipped' ? initial : initialPlan);
  const [quiz, setQuiz] = useState(false);
  const quickCheck = useRef<View>(null);
  const wasChecking = useRef(false);
  useEffect(() => {
    if (Platform.OS === 'web' && wasChecking.current && !quiz) quickCheck.current?.focus();
    wasChecking.current = quiz;
  }, [quiz]);
  const [print, setPrint] = useState<string | null>(null);
  const [join, setJoin] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Label | null>(null);
  const errorFocus = useWebFocus<Text>(!!error);
  const focus =
    quiz && print && join ? (print !== 'echo' ? 'output' : join !== '.' ? 'strings' : 'apply') : plan.focus;
  const preview = { ...plan, focus };
  const incomplete = quiz && (!print || !join);
  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof PlanConflict ? 'changedPlan' : 'failed');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      visible
      accessibilityLabel={w('plan')}
      onRequestClose={() => {
        if (!busy) close();
      }}
    >
      <SafeAreaView
        {...(Platform.OS === 'web' ? { onKeyDownCapture: cyclePlanButtons } : {})}
        style={{ flex: 1, backgroundColor: c.canvas }}
      >
        <View style={[s.spread, { paddingHorizontal: 16, paddingVertical: 6, flexWrap: 'wrap' }]}>
          <P style={{ ...s.h2, flexShrink: 1 }}>{w('plan')}</P>
          <Button title={w('cancel')} kind="plain" disabled={busy} onPress={close} />
        </View>
        <ScrollView
          contentContainerStyle={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 650,
            padding: 20,
            paddingBottom: 36,
            gap: 28,
          }}
        >
          <Options
            title={t('profile.language')}
            items={LANGUAGE_OPTIONS.map((l) => l.id)}
            value={lang}
            label={(id) => LANGUAGE_OPTIONS.find((l) => l.id === id)!.label}
            disabled={busy}
            choose={(id) => perform(() => setLang(id))}
          />
          <Options
            title={w('experience')}
            items={experienceLevels}
            value={plan.experience}
            label={w}
            disabled={busy}
            choose={(experience) => setPlan({ ...plan, experience })}
          />
          <Options
            title={w('goal')}
            items={goals}
            value={plan.goal}
            label={w}
            disabled={busy}
            choose={(goal) => setPlan({ ...plan, goal })}
          />
          <Options
            title={w('pace')}
            items={dailyMinutes}
            value={plan.minutes}
            label={(n) => n + ' ' + w('minutes')}
            disabled={busy}
            choose={(minutes) => setPlan({ ...plan, minutes })}
          />
          <View style={[s.box, { backgroundColor: c.panel, borderColor: c.line }]}>
            {quiz ? (
              <>
                <P muted focusOnShow>
                  {w('noCredit')}
                </P>
                <Options
                  title={w('printQuestion')}
                  items={['=', 'echo']}
                  value={print}
                  choose={setPrint}
                  label={String}
                  disabled={busy}
                />
                <Options
                  title={w('joinQuestion')}
                  items={['.', '+']}
                  value={join}
                  choose={setJoin}
                  label={String}
                  disabled={busy}
                />
                <Button
                  kind="plain"
                  title={w('skip')}
                  disabled={busy}
                  onPress={() => {
                    setQuiz(false);
                    setPrint(null);
                    setJoin(null);
                    setPlan({ ...plan, focus: null });
                  }}
                />
              </>
            ) : (
              <Button
                title={w('placement')}
                buttonRef={quickCheck}
                icon="lightbulb-outline"
                kind="soft"
                onPress={() => setQuiz(true)}
                disabled={busy}
              />
            )}
            <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
              <P strong>
                {w('estimate')} · {dailyTarget(plan)}
              </P>
              {!incomplete ? <P>{w(recommendation(preview))}</P> : null}
            </View>
          </View>
          {error ? (
            <Text {...errorFocus} accessibilityRole="alert" style={{ color: c.error }}>
              {w(error)}
            </Text>
          ) : null}
          <Button
            title={w('savePlan')}
            disabled={!!incomplete || error === 'changedPlan'}
            busy={busy}
            onPress={() =>
              perform(async () => {
                await save(preview, initial);
                close();
              })
            }
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

class PlanConflict extends Error {}
export function StudyPlan({ profile = false }: { profile?: boolean }) {
  const { owner, progress, now } = useAcademy();
  const w = useWords(),
    c = useColors();
  const key = owner + '.plan.v1';
  const [setting, setSetting] = useState<PlanSetting | undefined>();
  const [editing, edit] = useState<PlanSetting | undefined>();
  const opener = useRef<View>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    // The editor replaces the opener, so Modal cannot restore it by identity.
    if (Platform.OS === 'web' && wasOpen.current && editing === undefined) opener.current?.focus();
    wasOpen.current = editing !== undefined;
  }, [editing]);
  const [error, fail] = useState<Label | null>(null);
  const [retry, reload] = useState(0);
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  useEffect(() => {
    let active = true;
    async function refresh() {
      const request = ++revision.current;
      try {
        const plan = readPlan(await AsyncStorage.getItem(key));
        if (active && request === revision.current) {
          setSetting(plan);
          fail(null);
        }
      } catch {
        if (active && request === revision.current) fail('readError');
      }
    }
    void refresh();
    const listener = (event: StorageEvent) => {
      if (event.key === key) void refresh();
    };
    if (Platform.OS === 'web') window.addEventListener('storage', listener);
    return () => {
      active = false;
      if (Platform.OS === 'web') window.removeEventListener('storage', listener);
    };
  }, [key, retry]);
  const save: Save = (value, expected) =>
    serialize(key, async () => {
      const stored = readPlan(await AsyncStorage.getItem(key));
      if (JSON.stringify(stored) !== JSON.stringify(expected)) {
        setSetting(stored);
        throw new PlanConflict();
      }
      await AsyncStorage.setItem(key, JSON.stringify(value));
      revision.current++;
      setSetting(value);
      fail(null);
    });
  async function skip() {
    setBusy(true);
    try {
      await save('skipped', null);
    } catch (e) {
      fail(e instanceof PlanConflict ? 'changedPlan' : 'failed');
    } finally {
      setBusy(false);
    }
  }
  if (editing !== undefined) return <Editor initial={editing} close={() => edit(undefined)} save={save} />;
  if (error === 'readError')
    return (
      <View style={s.group}>
        <P>{w(error)}</P>
        <Button kind="plain" title={w('retry')} onPress={() => reload((n) => n + 1)} />
      </View>
    );
  if (setting === undefined) return <ActivityIndicator color={c.accent} />;
  if (setting === 'skipped' && !profile) return null;
  if (!setting || setting === 'skipped')
    return (
      <View style={s.group}>
        <View style={[s.row, { flexWrap: 'wrap', gap: 12 }]}>
          <View style={{ flexGrow: 1, flexBasis: 166 }}>
            <Button
              kind="soft"
              icon="calendar-outline"
              title={w('makePlan')}
              buttonRef={opener}
              disabled={busy}
              onPress={() => edit(setting)}
            />
          </View>
          {!profile ? <Button title={w('skip')} kind="plain" busy={busy} onPress={skip} /> : null}
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={{ color: c.error }}>
            {w(error)}
          </Text>
        ) : null}
      </View>
    );
  const { solved, target } = dailyPractice(setting, progress, now);
  return (
    <View style={[s.box, { backgroundColor: c.panel, borderColor: c.line, gap: 16 }]}>
      <P style={{ ...s.tag, color: c.accent }}>
        {w(setting.goal)} · {setting.minutes} {w('minutes')}
      </P>
      <View style={s.spread}>
        <P strong style={{ flexShrink: 1 }}>
          {w(solved >= target ? 'goalMet' : 'today')}
        </P>
        <P strong>
          {solved} / {target}
        </P>
      </View>
      <Meter value={Math.min(solved, target)} total={target} label={w('today')} />
      <P muted>{w(recommendation(setting))}</P>
      <Button buttonRef={opener} title={w('editPlan')} kind="soft" onPress={() => edit(setting)} />
    </View>
  );
}

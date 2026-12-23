import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, TextInput, View, Text } from 'react-native';
import { useWebFocus } from '../components/keyboard';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAcademy } from './state';
import { useWords } from './labels';
import { Button, Code, P, s, useColors, useLayout, Heading } from './ui';
import { lessons } from './engine';
import { serialize } from './storage';
import { palette } from '../theme';
import { randomUUID } from 'expo-crypto';
const starter = lessons[0].steps.map((x) => x.line).join('\n');
export function Studio() {
  const { owner } = useAcademy();
  const key = owner + '.main.php';
  const w = useWords(),
    c = useColors();
  const { wide } = useLayout();
  const [theme, setTheme] = useState<'dark' | 'light' | 'matchApp'>('matchApp');
  const editor = theme === 'matchApp' ? c : palette[theme];
  const [saved, setSaved] = useState<string | null>(null);
  const [text, setText] = useState(starter);
  const [copies, setCopies] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [history, showHistory] = useState(false);
  const prefix = key + '.version.';
  const baseline = useRef<string | null>(null);
  const [error, fail] = useState(false),
    [busy, wait] = useState(false),
    [confirm, ask] = useState(false);
  const [undo, back] = useState<string[]>([]),
    [redo, forward] = useState<string[]>([]);
  const field = useRef<TextInput>(null);
  const cursor = useRef({ start: 0, end: 0 });
  const errorFocus = useWebFocus<Text>(error);
  const conflictFocus = useWebFocus<Text>(conflict);
  function returnToEditor() {
    const trigger = Platform.OS === 'web' ? document.activeElement : null;
    return () => {
      if (!trigger) return;
      requestAnimationFrame(() => {
        if (document.activeElement === trigger || document.activeElement === document.body) {
          field.current?.focus();
        }
      });
    };
  }
  const load = async () => {
    fail(false);
    try {
      const raw = await AsyncStorage.getItem(key);
      const mode = await AsyncStorage.getItem('lingora.editor.theme');
      if (mode === 'dark' || mode === 'light') setTheme(mode);
      const keys = await AsyncStorage.getAllKeys();
      setCopies(
        keys
          .filter((k) => k.startsWith(prefix))
          .sort()
          .reverse(),
      );
      baseline.current = raw;
      setText(raw ?? starter);
      setSaved(raw ?? starter);
      setConflict(false);
    } catch {
      fail(true);
    }
  };
  useEffect(() => {
    void load();
  }, [key]);
  async function save() {
    const refocus = returnToEditor();
    wait(true);
    fail(false);
    try {
      await serialize(key, async () => {
        const latest = await AsyncStorage.getItem(key);
        const collision = latest !== baseline.current && latest !== text;
        const archive = collision ? text : latest;
        if (archive !== null && latest !== text) {
          const name = prefix + Date.now() + '.' + randomUUID();
          await AsyncStorage.setItem(name, archive);
          setCopies((prev) => [name, ...prev]);
        }
        if (collision) {
          setConflict(true);
          return;
        }
        await AsyncStorage.setItem(key, text);
        baseline.current = text;
        setSaved(text);
        setConflict(false);
        refocus();
      });
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  async function restore(name: string) {
    const refocus = returnToEditor();
    try {
      const version = await AsyncStorage.getItem(name);
      if (version === null || version.length > 8000) throw Error('Invalid version');
      edit(version);
      showHistory(false);
      refocus();
    } catch {
      fail(true);
    }
  }
  function edit(next: string) {
    if (next === text || next.length > 8000) return;
    back([...undo.slice(-39), text]);
    forward([]);
    setText(next);
    setConflict(false);
    ask(false);
  }
  function insert(token: string) {
    const { start, end } = cursor.current;
    const pos = start + token.length;
    const next = text.slice(0, start) + token + text.slice(end);
    if (next.length > 8000) return;
    edit(next);
    cursor.current = { start: pos, end: pos };
    requestAnimationFrame(() => {
      field.current?.focus();
      if (Platform.OS === 'web') {
        if (field.current instanceof HTMLTextAreaElement) field.current.setSelectionRange(pos, pos);
      } else field.current?.setSelection(pos, pos);
    });
  }
  async function changeTheme(mode: typeof theme) {
    try {
      await AsyncStorage.setItem('lingora.editor.theme', mode);
      setTheme(mode);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <View style={s.flow}>
      <P style={s.h1}>{w('studio')}</P>
      <P muted>{w('draft')}</P>
      {saved === null ? (
        error ? (
          <>
            <P>{w('readError')}</P>
            <Button title={w('retry')} onPress={load} />
          </>
        ) : (
          <P>…</P>
        )
      ) : (
        <>
          <View style={[s.section, wide && { flexDirection: 'row' }]}>
            <View style={[s.flow, wide && { flex: 1 }]}>
              <View style={[s.spread, { flexWrap: 'wrap' }]}>
                <P strong style={s.code}>
                  main.php
                </P>
                <P muted style={{ flexShrink: 1 }}>
                  {w(text === saved ? 'saved' : 'changed')}
                </P>
              </View>
              <TextInput
                ref={field}
                multiline
                editable={!busy}
                autoCorrect={false}
                autoCapitalize="none"
                spellCheck={false}
                textAlignVertical="top"
                maxLength={8000}
                onSelectionChange={(e) => {
                  cursor.current = e.nativeEvent.selection;
                }}
                value={text}
                onChangeText={edit}
                accessibilityLabel="main.php"
                style={[
                  s.code,
                  s.box,
                  {
                    minHeight: wide ? 220 : 168,
                    width: '100%',
                    minWidth: 0,
                    color: editor.ink,
                    backgroundColor: editor.panel,
                    borderColor: editor.sub,
                  },
                ]}
              />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {[
                  ['$', '=>', ';', '()'],
                  ['{}', '""', '  '],
                ].map((group) => (
                  <View
                    key={group[0]}
                    style={{
                      flexDirection: 'row',
                      flexGrow: group.length,
                      flexBasis: group.length * 62,
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    {group.map((t) => (
                      <Pressable
                        accessibilityRole="button"
                        disabled={busy}
                        key={t}
                        onPress={() => insert(t)}
                        style={({ pressed }) => ({
                          flexGrow: 1,
                          flexBasis: 48,
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: 48,
                          minHeight: 48,
                          backgroundColor: pressed ? c.line : c.soft,
                          borderRadius: 10,
                        })}
                      >
                        <P style={s.code}>{t === '  ' ? 'Tab' : t}</P>
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>
              <View style={s.wrap}>
                <Button
                  icon="undo"
                  style={{ flexGrow: 1 }}
                  kind="plain"
                  title={w('undo')}
                  disabled={busy || !undo.length}
                  onPress={() => {
                    setConflict(false);
                    forward([...redo, text]);
                    setText(undo[undo.length - 1]);
                    back(undo.slice(0, -1));
                  }}
                />
                <Button
                  icon="redo"
                  style={{ flexGrow: 1 }}
                  kind="plain"
                  title={w('redo')}
                  disabled={busy || !redo.length}
                  onPress={() => {
                    setConflict(false);
                    back([...undo, text]);
                    setText(redo[redo.length - 1]);
                    forward(redo.slice(0, -1));
                  }}
                />
              </View>
              {error ? (
                <Text {...errorFocus} accessibilityRole="alert" style={{ color: c.error }}>
                  {w('failed')}
                </Text>
              ) : null}
              {conflict ? (
                <>
                  <Text {...conflictFocus} accessibilityRole="alert" style={{ color: c.ink }}>
                    {w('conflict')}
                  </Text>
                  <Button title={w('latest')} onPress={load} />
                </>
              ) : (
                <Button
                  title={w('save')}
                  icon="content-save-outline"
                  disabled={text === saved}
                  busy={busy}
                  onPress={save}
                />
              )}
              {copies.length > 0 ? (
                <Button
                  title={w('copies') + ' · ' + copies.length}
                  kind="soft"
                  onPress={() => showHistory(!history)}
                />
              ) : null}
              {history &&
                copies.map((name, i) => (
                  <Button
                    key={name}
                    title={
                      w('restore') +
                      ' ' +
                      (copies.length - i) +
                      ' · ' +
                      new Date(Number(name.slice(prefix.length).split('.')[0])).toLocaleString()
                    }
                    kind="plain"
                    onPress={() => restore(name)}
                  />
                ))}

              {confirm ? (
                <>
                  <P strong>{w('confirm')}</P>
                  <Button kind="soft" title={w('reset')} onPress={() => edit(starter)} />
                  <Button title={w('cancel')} onPress={() => ask(false)} />
                </>
              ) : (
                <Button
                  kind="plain"
                  title={w('reset')}
                  disabled={busy || text === starter}
                  onPress={() => ask(true)}
                />
              )}
            </View>
            <View style={[s.flow, wide && { flex: 1 }]}>
              <Heading icon="code-tags" title={w('preview')} />
              <Code lines={text.split('\n')} />
              <Heading icon="theme-light-dark" title={w('editorTheme')} />
              <View style={s.wrap}>
                {(['matchApp', 'light', 'dark'] as const).map((mode) => (
                  <Button
                    key={mode}
                    selected={mode === theme}
                    kind={mode === theme ? 'soft' : 'plain'}
                    title={w(mode)}
                    onPress={() => void changeTheme(mode)}
                  />
                ))}
              </View>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActivityIndicator, AppState, Platform, ScrollView, StatusBar, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthProvider';
import { API_BASE, OFFLINE_MODE } from '../config';
import { academyOwner } from '../sessionStore';
import { palette } from '../theme';
import { decode, keyOf, record, reveal, type Evidence, type Progress, type Question } from './engine';
import { Theme, Button, P, type Mode } from './ui';
import { useWords } from './labels';
import { serialize, StaleExercise } from './storage';
import { randomUUID } from 'expo-crypto';
import { readBookmarks, resumeKey, revise, type Bookmark } from './resume';

type Store = {
  progress: Progress;
  now: number;
  mode: Mode;
  owner: string;
  changeMode: (next: Mode) => Promise<void>;
  bookmarks: Bookmark[] | null;
  reloadBookmarks: () => Promise<void>;
  writeBookmark: (previous: Bookmark | null, next: Bookmark | null) => Promise<void>;
  attempt: (q: Question, correct: boolean, hinted: boolean, expected: number) => Promise<string>;
  saveHint: (q: Question, count: number, expected: number) => Promise<void>;
};
const Academy = createContext<Store | null>(null);
export function useAcademy() {
  const state = useContext(Academy);
  if (!state) throw Error('Missing academy provider');
  return state;
}
export function AcademyProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const owner = academyOwner(user?.id, OFFLINE_MODE, API_BASE);
  return (
    <LocalState key={owner} owner={owner}>
      {children}
    </LocalState>
  );
}
function LocalState({ owner, children }: { owner: string; children: React.ReactNode }) {
  const w = useWords();
  const scheme = useColorScheme();
  const [mode, setMode] = useState<Mode>('system');
  const [progress, setProgress] = useState<Progress>({});
  const [bookmarks, setBookmarks] = useState<Bookmark[] | null>(null);
  const key = resumeKey(owner);
  const reloadBookmarks = useCallback(async () => {
    try {
      setBookmarks(readBookmarks(await AsyncStorage.getItem(key)));
    } catch {
      setBookmarks(null);
    }
  }, [key]);
  async function writeBookmark(previous: Bookmark | null, next: Bookmark | null) {
    await serialize(owner, async () => {
      const [raw, record] = await Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(owner)]);
      const list = revise(readBookmarks(raw), previous, next, decode(record));
      await AsyncStorage.setItem(key, JSON.stringify(list));
      setBookmarks(list);
    });
  }
  const [now, clock] = useState(Date.now);
  const [status, setStatus] = useState<'loading' | 'error' | 'ok'>('loading');
  const locked = useRef(false);
  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const [raw, preference] = await Promise.all([
        AsyncStorage.getItem(owner),
        AsyncStorage.getItem('lingora.theme'),
        reloadBookmarks(),
      ]);
      setProgress(decode(raw));
      if (preference === 'dark' || preference === 'light') setMode(preference);
      setStatus('ok');
    } catch {
      setStatus('error');
    }
  }, [owner, reloadBookmarks]);
  useEffect(() => {
    void load();
    const tick = () => clock(Date.now());
    const timer = setInterval(tick, 30000);
    const listener = AppState.addEventListener('change', tick);
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [load]);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    function refresh(event: StorageEvent) {
      if (event.key === key) {
        void reloadBookmarks();
        return;
      }
      if (event.key !== owner) return;
      try {
        setProgress(decode(localStorage.getItem(owner)));
        clock(Date.now());
      } catch {
        setStatus('error');
      }
    }
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, [owner, key, reloadBookmarks]);
  async function update(
    q: Question,
    expected: number,
    change: (prev: Evidence | undefined, time: number) => Evidence,
  ) {
    if (locked.current) throw Error('Save in progress');
    locked.current = true;
    async function commit() {
      const latest = decode(await AsyncStorage.getItem(owner));
      const key = keyOf(q);
      const time = Date.now();
      if ((latest[key]?.attempts ?? 0) !== expected) {
        setProgress(latest);
        throw new StaleExercise();
      }
      const next = { ...latest, [key]: change(latest[key], time) };
      await AsyncStorage.setItem(owner, JSON.stringify(next));
      setProgress(next);
      clock(time);
    }
    try {
      await serialize(owner, commit);
    } finally {
      locked.current = false;
    }
  }
  async function attempt(q: Question, correct: boolean, hinted: boolean, expected: number) {
    const id = randomUUID();
    await update(q, expected, (prev, time) => {
      const next = record(prev, correct, hinted, time);
      const assisted = hinted || !!(prev?.assisted && time < prev.due);
      const event = { id, at: time, correct, assisted };
      return { ...next, events: [...(prev?.events ?? []), event] };
    });
    return id;
  }
  const saveHint = (q: Question, count: number, expected: number) =>
    update(q, expected, (prev, time) => ({
      ...reveal(prev, count, time),
      events: prev?.events,
    }));
  async function changeMode(next: Mode) {
    await AsyncStorage.setItem('lingora.theme', next);
    setMode(next);
  }
  const c = palette[mode === 'system' ? (scheme === 'dark' ? 'dark' : 'light') : mode];
  return (
    <Theme.Provider value={c}>
      <Academy.Provider
        value={{
          progress,
          now,
          owner,
          bookmarks,
          reloadBookmarks,
          writeBookmark,
          attempt,
          saveHint,
          mode,
          changeMode,
        }}
      >
        <StatusBar barStyle={c === palette.dark ? 'light-content' : 'dark-content'} />
        {status === 'ok' ? (
          children
        ) : (
          <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
            <ScrollView
              contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: 'center', gap: 16 }}
            >
              {status === 'loading' ? (
                <ActivityIndicator color={c.accent} />
              ) : (
                <>
                  <P>{w('readError')}</P>
                  <Button title={w('retry')} onPress={load} />
                </>
              )}
            </ScrollView>
          </SafeAreaView>
        )}
      </Academy.Provider>
    </Theme.Provider>
  );
}

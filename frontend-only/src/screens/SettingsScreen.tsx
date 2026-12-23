import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthProvider';
import { ping } from '../api/auth';
import { useI18n } from '../i18n';
import { Button, P, Panel, Heading, s, useColors } from '../academy/ui';
import { useWords } from '../academy/labels';
import { icons } from '../theme';

export default function SettingsScreen() {
  const { t } = useI18n(),
    c = useColors(),
    w = useWords(),
    { user, refreshMe, logout } = useAuth();
  const [busy, wait] = useState(false),
    [message, setMessage] = useState('');
  async function check() {
    wait(true);
    setMessage('');
    try {
      await ping();
      setMessage(t('profile.okStatus'));
    } catch {
      setMessage(w('unavailable'));
    } finally {
      wait(false);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScrollView contentContainerStyle={s.content}>
        <P style={s.h1}>{t('settings.title')}</P>
        <Panel>
          <Heading title={t('settings.account')} icon={icons.profile} />
          {user ? (
            <>
              <P strong>{user.name}</P>
              <P muted>{user.email}</P>
            </>
          ) : (
            <P muted>{t('settings.notLoggedIn')}</P>
          )}
          <Button title={t('settings.refresh')} onPress={refreshMe} />
        </Panel>
        <Panel>
          <Heading title={t('settings.network')} icon={icons.sync} />
          {message ? <P muted>{message}</P> : null}
          <Button title={t('settings.ping')} kind="soft" busy={busy} onPress={check} />
        </Panel>
        {user ? <Button title={t('settings.logout')} icon="logout" kind="plain" onPress={logout} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

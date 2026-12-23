import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, type TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthProvider';
import { OFFLINE_MODE } from '../config';
import { useI18n } from '../i18n';
import { Mark } from '../academy/Art';
import { useWords } from '../academy/labels';
import { Button, P, s, useColors, useLayout } from '../academy/ui';
import TextField from './TextField';
import { useReturnFocus } from './keyboard';

export default function AccountForm({ navigation, signup = false }: { navigation: any; signup?: boolean }) {
  const { t } = useI18n(),
    w = useWords(),
    c = useColors(),
    { gutter } = useLayout();
  const { login, register, expired, continueAsGuest } = useAuth();
  const remember = useReturnFocus();
  const nameField = useRef<TextInput>(null),
    emailField = useRef<TextInput>(null),
    passwordField = useRef<TextInput>(null);
  const [name, setName] = useState(''),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState('');
  const [error, fail] = useState<{ text: string; field?: typeof emailField } | null>(null);
  const [busy, wait] = useState(false);
  function invalid(field: typeof emailField, text: string) {
    fail({ field, text });
    field.current?.focus();
  }
  async function submit() {
    if (busy) return;
    if (signup && !name.trim()) return invalid(nameField, t('auth.errors.nameRequired'));
    if (!email.trim()) return invalid(emailField, t('auth.errors.emailRequired'));
    if (!/^[^\s@]+@[^\s@]+$/.test(email.trim())) return invalid(emailField, t('auth.errors.emailInvalid'));
    if (!password) return invalid(passwordField, t('auth.errors.passwordRequired'));
    if (signup && password.length < 8) return invalid(passwordField, w('minPassword'));
    fail(null);
    wait(true);
    try {
      if (signup) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
    } catch (e: any) {
      const status = e?.response?.status;
      const text =
        status === 401 || e?.message === 'Invalid credentials'
          ? t('auth.errors.invalidCredentials')
          : signup && status === 400
            ? t('auth.errors.emailAlreadyRegistered')
            : !status && !OFFLINE_MODE
              ? w('unavailable')
              : t(signup ? 'auth.errors.registerFailed' : 'auth.errors.loginFailed');
      fail({ text });
    } finally {
      wait(false);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: gutter,
            paddingBottom: 40,
            width: '100%',
            maxWidth: 480,
            alignSelf: 'center',
            gap: 24,
          }}
        >
          {navigation.canGoBack() ? (
            <Button
              kind="plain"
              icon="chevron-left"
              style={{ alignSelf: 'flex-start' }}
              title={signup ? t('auth.backToLogin') : w('back')}
              disabled={busy}
              onPress={() => navigation.goBack()}
            />
          ) : null}
          <View style={s.row}>
            <Mark size={44} />
            <P strong style={{ color: c.accent, flexShrink: 1 }}>
              {w(OFFLINE_MODE ? 'localAccount' : 'onlineAccount')}
            </P>
          </View>
          <P focusOnShow style={s.h1}>
            {t(signup ? 'auth.createAccountTitle' : 'auth.welcomeBack')}
          </P>
          {!signup && expired ? (
            <Text accessibilityRole="alert" style={[s.body, { color: c.error }]}>
              {w('expired')}
            </Text>
          ) : null}
          {signup ? (
            <TextField
              ref={nameField}
              icon="account-outline"
              label={t('auth.namePlaceholder')}
              autoCapitalize="words"
              autoComplete="name"
              editable={!busy}
              value={name}
              invalid={error?.field === nameField}
              onChangeText={(v) => {
                setName(v);
                fail(null);
              }}
              returnKeyType="next"
              onSubmitEditing={() => emailField.current?.focus()}
            />
          ) : null}
          <TextField
            ref={emailField}
            icon="email-outline"
            label={t('auth.emailPlaceholder')}
            keyboardType="email-address"
            autoComplete="email"
            editable={!busy}
            value={email}
            invalid={error?.field === emailField}
            onChangeText={(v) => {
              setEmail(v);
              fail(null);
            }}
            returnKeyType="next"
            onSubmitEditing={() => passwordField.current?.focus()}
          />
          <View style={s.group}>
            <TextField
              ref={passwordField}
              icon="lock-outline"
              label={t('auth.passwordPlaceholder')}
              secureTextEntry
              autoComplete={signup ? 'new-password' : 'current-password'}
              editable={!busy}
              value={password}
              invalid={error?.field === passwordField}
              onChangeText={(v) => {
                setPassword(v);
                fail(null);
              }}
              returnKeyType="done"
              // Web schedules a blur after submit, even if validation refocuses this field.
              blurOnSubmit={Platform.OS !== 'web'}
              onSubmitEditing={submit}
            />
            {signup && error?.text !== w('minPassword') ? (
              <P muted style={s.caption}>
                {w('minPassword')}
              </P>
            ) : null}
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={[s.body, { color: c.error }]}>
              {error.text}
            </Text>
          ) : null}
          <View style={{ gap: 12 }}>
            <Button
              title={t(signup ? 'auth.createAccountButton' : 'auth.loginButton')}
              icon="arrow-right"
              busy={busy}
              onPress={submit}
            />
            {expired && !signup ? (
              <Button
                kind="soft"
                title={w('asGuest')}
                disabled={busy}
                onPress={() => {
                  continueAsGuest();
                  navigation.replace('Academy');
                }}
              />
            ) : null}
            {!OFFLINE_MODE && !signup ? (
              <Button
                kind="plain"
                title={t('auth.createAccountLink')}
                disabled={busy}
                onPress={() => {
                  remember();
                  navigation.navigate('Register');
                }}
              />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Panel, Heading, P, s, useColors } from '../academy/ui';
import { useWords } from '../academy/labels';
import { icons } from '../theme';
import Icon from './Icon';
import { getHeartRefillInfo, type HeartRefillInfo } from '../player';
import { useI18n } from '../i18n';

type Props = { gems: number; hearts: number; back: () => void; lesson?: boolean };
const formatDuration = (ms: number) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${minutes}:${pad(seconds)}`;
};

export default function TopBar({ gems, hearts, back, lesson }: Props) {
  const c = useColors(),
    w = useWords();
  const [error, fail] = useState(false);
  const { t } = useI18n();
  const [showHeartsModal, setShowHeartsModal] = useState(false);
  const [refillInfo, setRefillInfo] = useState<HeartRefillInfo | null>(null);
  const [infoAt, setInfoAt] = useState(0);
  const [tick, setTick] = useState(0);

  const refreshHeartsInfo = useCallback(async () => {
    fail(false);
    try {
      const info = await getHeartRefillInfo();
      setRefillInfo(info);
      setInfoAt(Date.now());
    } catch {
      setRefillInfo(null);
      fail(true);
    }
  }, []);

  useEffect(() => {
    if (!showHeartsModal) return undefined;
    refreshHeartsInfo();
    const timer = setInterval(() => setTick((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [showHeartsModal, refreshHeartsInfo]);

  useEffect(() => {
    if (!showHeartsModal || !refillInfo) return;
    if (refillInfo.hearts >= refillInfo.maxHearts) return;
    const elapsed = Date.now() - infoAt;
    const nextMs = (refillInfo.nextRefillMs ?? 0) - elapsed;
    if (nextMs <= 0) refreshHeartsInfo();
  }, [tick, showHeartsModal, refillInfo, infoAt, refreshHeartsInfo]);

  const elapsed = refillInfo ? Date.now() - infoAt : 0;
  const nextMs =
    refillInfo?.nextRefillMs === null || refillInfo?.nextRefillMs === undefined
      ? null
      : Math.max(0, refillInfo.nextRefillMs - elapsed);
  const fullMs =
    refillInfo?.fullRefillMs === null || refillInfo?.fullRefillMs === undefined
      ? null
      : Math.max(0, refillInfo.fullRefillMs - elapsed);

  const close = () => setShowHeartsModal(false);
  return (
    <>
      <View style={[s.spread, { flexWrap: 'wrap', gap: 8 }]}>
        <Button kind="plain" title={lesson ? w('back') : 'PHP'} icon="arrow-left" onPress={back} />
        <View style={[s.row, { gap: 10, flexWrap: 'wrap' }]}>
          <View accessible accessibilityLabel={w('gems') + ' ' + gems} style={[s.row, { gap: 6 }]}>
            <Icon name={icons.gems} color={c.accent} size={22} />
            <P strong>{gems}</P>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('hearts.title') + ' ' + hearts}
            onPress={() => setShowHeartsModal(true)}
            style={({ pressed }) => [
              s.row,
              {
                gap: 8,
                minHeight: 48,
                paddingHorizontal: 14,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: c.line,
                backgroundColor: pressed ? c.soft : c.panel,
              },
            ]}
          >
            <Icon name="heart" color={c.error} size={20} />
            <P strong>{hearts}</P>
          </Pressable>
        </View>
      </View>
      <Modal transparent visible={showHeartsModal} onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(8,9,24,0.62)' }}>
          <Pressable
            accessible={false}
            onPress={close}
            style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
          />
          <ScrollView
            style={{
              maxHeight: '90%',
              width: '100%',
              alignSelf: 'center',
              maxWidth: 430,
              marginVertical: 'auto',
              flexGrow: 0,
            }}
            contentContainerStyle={{ padding: 20 }}
          >
            <Panel>
              <Heading title={t('hearts.title')} icon={icons.hearts} />
              {error ? (
                <>
                  <P>{w('readError')}</P>
                  <Button title={w('retry')} onPress={refreshHeartsInfo} />
                </>
              ) : !refillInfo ? (
                <P>{t('common.loading')}</P>
              ) : refillInfo.hearts >= refillInfo.maxHearts ? (
                <P>{t('hearts.full')}</P>
              ) : (
                <>
                  <P>{t('hearts.next', { time: formatDuration(nextMs ?? 0) })}</P>
                  <P muted>{t('hearts.fullIn', { time: formatDuration(fullMs ?? 0) })}</P>
                </>
              )}
              <Button title={t('profile.menuClose')} kind="soft" onPress={close} />
            </Panel>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

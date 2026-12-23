import React from 'react';
import { useI18n } from '../i18n';
import { Button, P, Panel, s, Heading } from '../academy/ui';
import { Library } from '../components/Library';
import { useLibrary } from '../hooks/useLibrary';
import { icons } from '../theme';

export default function PracticeScreen({ navigation }: any) {
  const { t } = useI18n();
  const { mistakes, completed, status } = useLibrary();
  const open = (items: typeof mistakes) => {
    const item = items[Math.floor(Math.random() * items.length)];
    if (item) navigation.getParent().navigate('Unit', { id: item.id, returnTo: 'Back' });
  };
  return (
    <Library {...status} navigation={navigation}>
      <P style={s.h1}>{t('practice.title')}</P>
      <P muted>{t('practice.subtitle')}</P>
      {(
        [
          ['mistakes', mistakes, icons.practice],
          ['review', completed, icons.review],
        ] as const
      ).map(([key, items, icon]) => (
        <Panel key={key}>
          <Heading title={t('practice.' + key + 'Title')} icon={icon} />
          <P muted>
            {t('practice.' + key + 'Sub')} {items.length}
          </P>
          <Button
            title={t('practice.' + key + (items.length ? 'Action' : 'Empty'))}
            disabled={!items.length}
            onPress={() => open(items)}
          />
        </Panel>
      ))}
      <Button
        kind="soft"
        title={t('practice.tip')}
        icon="arrow-left"
        onPress={() => navigation.navigate('Home')}
      />
    </Library>
  );
}

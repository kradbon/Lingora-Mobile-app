import React from 'react';
import { ScrollView } from 'react-native';
import { tokens } from '../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Profile } from '../academy/Screens';
import { Button, s, useColors } from '../academy/ui';
export default function ProfileScreen({ navigation }: any) {
  const c = useColors();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.canvas }}>
      <ScrollView contentContainerStyle={[s.content, { maxWidth: tokens.wide }]}>
        <Button
          title="Lingora · PHP"
          icon="arrow-left"
          kind="soft"
          onPress={() => navigation.getParent().popToTop()}
        />
        <Profile login={() => navigation.navigate('Login')} library={() => navigation.navigate('Lessons')} />
      </ScrollView>
    </SafeAreaView>
  );
}

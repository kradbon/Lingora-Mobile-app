import React from 'react';
import { AcademyScreen, Workshop } from '../academy';
import { AcademyProvider } from '../academy/state';
import { useWords } from '../academy/labels';
import { Button, P, s, useColors } from '../academy/ui';
import { OFFLINE_MODE } from '../config';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ActivityIndicator, ScrollView, View, Text } from 'react-native';
import { useAuth } from '../context/AuthProvider';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import LessonsScreen from '../screens/LessonsScreen';
import PracticeScreen from '../screens/PracticeScreen';
import LeagueScreen from '../screens/LeagueScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LessonScreen from '../screens/LessonScreen';
import UnitScreen from '../screens/UnitScreen';
import { icons, palette } from '../theme';
import TabBar from '../components/TabBar';
import { useI18n } from '../i18n';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function AppTabs() {
  const w = useWords(),
    c = useColors();
  const { t } = useI18n();
  const labels = [w('learn'), t('lessons.title'), t('practice.title'), w('skills'), w('profile')];
  const glyphs = [icons.learn, icons.library, icons.practice, icons.skills, icons.profile];
  return (
    <Tabs.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigation }) => (
        <SafeAreaView edges={['bottom', 'left', 'right']} style={{ backgroundColor: c.panel }}>
          <TabBar
            items={state.routes.map((route, i) => ({
              title: labels[i],
              icon: glyphs[i],
              selected: state.index === i,
              select: () => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (!event.defaultPrevented) navigation.navigate(route.name);
              },
            }))}
          />
        </SafeAreaView>
      )}
    >
      <Tabs.Screen name="Home" component={HomeScreen} />
      <Tabs.Screen name="Lessons" component={LessonsScreen} />
      <Tabs.Screen name="Practice" component={PracticeScreen} />
      <Tabs.Screen name="League" component={LeagueScreen} />
      <Tabs.Screen name="Profile" component={ProfileScreen} />
    </Tabs.Navigator>
  );
}

const LoadingScreen = () => {
  const { t } = useI18n();
  const c = useColors();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.canvas }}>
      <ActivityIndicator size="large" color={c.accent} />
      <Text style={{ color: c.ink, marginTop: 12, fontWeight: '700' }}>{t('nav.loadingSession')}</Text>
    </View>
  );
};

export default function NavRoot() {
  return (
    <AcademyProvider>
      <Routes />
    </AcademyProvider>
  );
}
function Routes() {
  const c = useColors();
  const base = c === palette.dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: c.accent,
      card: c.panel,
      background: c.canvas,
      text: c.ink,
      border: c.line,
    },
  };
  const { user, loading, unavailable, guestAccepted, continueAsGuest, refreshMe, expired } = useAuth();
  const w = useWords();

  const { t } = useI18n();
  if (loading) return <LoadingScreen />;
  if (!user && unavailable && !guestAccepted)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
        <ScrollView contentContainerStyle={[s.content, { flexGrow: 1, justifyContent: 'center' }]}>
          <P style={s.h1}>Lingora</P>
          <P>{w('offline')}</P>
          <Button title={w('retry')} onPress={refreshMe} />
          <Button title={w('asGuest')} kind="soft" onPress={continueAsGuest} />
        </ScrollView>
      </SafeAreaView>
    );
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        initialRouteName={expired ? 'Login' : 'Academy'}
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Academy" component={AcademyScreen} />
        <Stack.Screen name="Workshop" component={Workshop} />
        {user ? (
          <Stack.Group>
            <Stack.Screen name="Main" component={AppTabs} />
            <Stack.Screen name="Lesson" component={LessonScreen} />
            <Stack.Screen name="Unit" component={UnitScreen} />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="Login" component={LoginScreen} options={{ title: t('auth.loginButton') }} />
            {!OFFLINE_MODE ? (
              <Stack.Screen
                name="Register"
                component={RegisterScreen}
                options={{ title: t('auth.createAccountTitle') }}
              />
            ) : null}
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

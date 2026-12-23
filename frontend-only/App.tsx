import './src/shims/platformConstants';
import 'react-native-gesture-handler';
import React from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from './src/context/AuthProvider';
import NavRoot from './src/navigation';
import { I18nProvider } from './src/i18n';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {Platform.OS === 'web' &&
        React.createElement(
          'style',
          null,
          `
        :is([tabindex],input,textarea) { scroll-margin: 6px; }
        :is([tabindex],input,textarea):focus-visible {
          outline: 3px solid #4324a6;
          outline-offset: 2px;
          box-shadow: 0 0 0 2px white;
        }
      `,
        )}
      <SafeAreaProvider>
        <I18nProvider>
          <AuthProvider>
            <NavRoot />
          </AuthProvider>
        </I18nProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

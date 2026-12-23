import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { createSessionStore, type Vault } from './sessionStore';
import { API_BASE } from './config';

const local: Vault = {
  get: key => AsyncStorage.getItem(key),
  put: (key, value) => AsyncStorage.setItem(key, value),
  remove: key => AsyncStorage.removeItem(key),
};
const memory = new Map<string, string>();
const web: Vault = {
  get: async key => memory.get(key) ?? null,
  put: async (key, value) => { memory.set(key, value); },
  remove: async key => { memory.delete(key); },
};
const native: Vault = {
  get: key => SecureStore.getItemAsync(key),
  put: (key, value) => SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  }),
  remove: key => SecureStore.deleteItemAsync(key),
};

export const credentials = createSessionStore(local, Platform.OS === 'web' ? web : native, API_BASE);
export async function prepareCredentials() {
  if (Platform.OS !== 'web') return credentials.migrate();
  // There was no supported legacy web build. Never discard a legacy profile into a volatile vault.
  if (await local.get('lingora_offline_users')) throw new Error('Legacy profile requires native migration');
  if (await local.get('lingora_auth_token')) throw new Error('Legacy token requires native migration');
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

<<<<<<< HEAD
const SESSION_KEY = 'campus_hub_secure_session_v1';
=======
/**
 * Storage Abstraction
 *
 * Security Control #9 (Session Security):
 * Auth tokens and active session payloads are stored in `expo-secure-store`
 * (Keychain on iOS / EncryptedSharedPreferences on Android), with an AsyncStorage
 * fallback solely for Expo Web previews where SecureStore is unavailable.
 */

const SESSION_KEY = 'ovms_secure_session_v1';
>>>>>>> b84f4a4fb69de71021129aa5c101d4b010c79c8c

export async function saveSecureSession(serialized: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(SESSION_KEY, serialized);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, serialized);
}

export async function loadSecureSession(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(SESSION_KEY);
  }
  return SecureStore.getItemAsync(SESSION_KEY);
}

export async function clearSecureSession(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(SESSION_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function readJsonItem<T>(key: string): Promise<T | null> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeJsonItem<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

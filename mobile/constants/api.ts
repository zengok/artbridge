import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Priority order:
// 1. EXPO_PUBLIC_API_URL env var (set in .env or eas.json)
// 2. expoConfig extra apiUrl (set in app.config.js)
// 3. Platform defaults (Android emulator / iOS simulator)

const envApiUrl = process.env.EXPO_PUBLIC_API_URL;
const configApiUrl = Constants.expoConfig?.extra?.apiUrl;

const defaultUrl = Platform.OS === 'android'
  ? 'http://10.0.2.2:3000/api/v1'
  : 'http://localhost:3000/api/v1';

export const API_URL = envApiUrl || configApiUrl || defaultUrl;

if (__DEV__) {
  console.log('[API] Base URL:', API_URL);
}

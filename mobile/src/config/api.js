import { Platform } from 'react-native';
import Constants from 'expo-constants';

const LOCAL_IP = '172.20.10.12';
const DEFAULT_PORT = 3006;

function resolveEnvUrl() {
  const extra = Constants.expoConfig?.extra ?? Constants.manifest?.extra;
  const candidate = extra?.apiUrl ?? process.env.EXPO_PUBLIC_API_URL;
  if (typeof candidate === 'string' && candidate.trim()) {
    return candidate.trim();
  }
  return null;
}

function resolveHost() {
  const isEmulatorAndroid = Platform.OS === 'android' && !Constants.isDevice;
  const isSimulatorIos = Platform.OS === 'ios' && !Constants.isDevice;

  if (isEmulatorAndroid) return '10.0.2.2';
  if (Platform.OS === 'web' || isSimulatorIos) return 'localhost';
  return LOCAL_IP;
}

export function getApiBaseUrl() {
  const envUrl = resolveEnvUrl();
  if (envUrl) return envUrl.replace(/\/$/, '');

  const host = resolveHost();
  const port = DEFAULT_PORT;
  return `http://${host}:${port}`;
}

export const API_BASE_URL = getApiBaseUrl();

export function getWsBaseUrl() {
  const base = getApiBaseUrl();
  return base.replace(/^http/, 'ws');
}

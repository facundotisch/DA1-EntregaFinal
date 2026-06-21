import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Detectar automáticamente la IP de la máquina de desarrollo usando los metadatos de Expo Go
const getDevelopmentIp = () => {
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.manifest?.debuggerHost;
  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip) return ip;
  }
  return '192.168.1.43'; // Fallback por si falla la auto-detección
};

const LOCAL_IP = getDevelopmentIp();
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
  // En Expo moderno, Constants.isDevice es undefined. Usamos Constants.deviceName de forma robusta.
  const isDevice = Constants.isDevice !== undefined
    ? Constants.isDevice
    : (
        Constants.deviceName &&
        !Constants.deviceName.toLowerCase().includes('simulator') &&
        !Constants.deviceName.toLowerCase().includes('emulator') &&
        !Constants.deviceName.toLowerCase().includes('sdk') &&
        !Constants.deviceName.toLowerCase().includes('gphone')
      );

  const isEmulatorAndroid = Platform.OS === 'android' && !isDevice;
  const isSimulatorIos = Platform.OS === 'ios' && !isDevice;

  if (isEmulatorAndroid) return '10.0.2.2';
  if (Platform.OS === 'web' || isSimulatorIos) return 'localhost';
  return LOCAL_IP;
}

export function getApiBaseUrl() {
  const envUrl = resolveEnvUrl();
  let url;
  if (envUrl) {
    url = envUrl.replace(/\/$/, '');
  } else {
    const host = resolveHost();
    const port = DEFAULT_PORT;
    url = `http://${host}:${port}`;
  }
  console.log(`🌐 [API Base URL] Resolvido a: ${url} (Dispositivo: ${Constants.deviceName}, OS: ${Platform.OS})`);
  return url;
}

export const API_BASE_URL = getApiBaseUrl();

export function getWsBaseUrl() {
  const base = getApiBaseUrl();
  return base.replace(/^http/, 'ws');
}

import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

type KeyValueStorage = {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
};

const STORAGE_ID = 'pleaver';

// MMKV는 Nitro 네이티브 모듈이라 Expo Go에 없음 → Expo Go에서는 SQLite kv-store로 대체
// require로 불러오는 이유: Expo Go에서 MMKV 모듈을 로드하는 것만으로도 크래시가 날 수 있어서
function createKeyValueStorage(): KeyValueStorage {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    const { SQLiteStorage } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('expo-sqlite/kv-store') as typeof import('expo-sqlite/kv-store');
    const sqlite = new SQLiteStorage(STORAGE_ID);
    return {
      getString: (key) => sqlite.getItemSync(key) ?? undefined,
      set: (key, value) => sqlite.setItemSync(key, value),
      remove: (key) => {
        sqlite.removeItemSync(key);
      },
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
  const mmkv = createMMKV({ id: STORAGE_ID });
  return {
    getString: (key) => mmkv.getString(key),
    set: (key, value) => mmkv.set(key, value),
    remove: (key) => {
      mmkv.remove(key);
    },
  };
}

// 설정·캐시처럼 민감하지 않은 값 (Dev Client·배포: MMKV / Expo Go: SQLite)
export const storage = createKeyValueStorage();

// 토큰처럼 민감한 값은 SecureStore에만 저장
const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

export const tokenStorage = {
  getAccessToken: () => SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
  getRefreshToken: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  setTokens: async (accessToken: string, refreshToken: string) => {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  },
  clearTokens: async () => {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  },
};

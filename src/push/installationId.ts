import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

// 이 앱 설치를 가리키는 값. 처음 한 번 만들어 두고 계속 같은 값을 써요 (서버가 기기를 구분하는 키)
const INSTALLATION_ID_STORAGE_KEY = '@giut/push/installation-id:v1';

let cached: Promise<string> | null = null;

/** 저장해 둔 설치 ID. 없으면 새로 만들어 저장해요. */
export function getInstallationId() {
  cached ??= (async () => {
    const saved = await AsyncStorage.getItem(INSTALLATION_ID_STORAGE_KEY);
    if (saved) return saved;
    const created = Crypto.randomUUID();
    await AsyncStorage.setItem(INSTALLATION_ID_STORAGE_KEY, created);
    return created;
  })().catch((error: unknown) => {
    // 저장소를 못 읽었으면 다음에 다시 시도해요
    cached = null;
    throw error;
  });
  return cached;
}

/** 테스트에서 저장소를 비운 뒤 다시 읽게 해요. */
export function resetInstallationIdCache() {
  cached = null;
}

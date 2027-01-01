import AsyncStorage from '@react-native-async-storage/async-storage';

// 이 기기에서 푸시를 받을지. 로그아웃해도 남는 기기 설정이에요
const PUSH_ENABLED_STORAGE_KEY = '@giut/push/enabled:v1';

/** 알림 설정에서 끈 적이 없으면 켜진 것으로 봐요. */
export async function isPushEnabled() {
  try {
    return (await AsyncStorage.getItem(PUSH_ENABLED_STORAGE_KEY)) !== 'false';
  } catch {
    return true;
  }
}

export function savePushEnabled(enabled: boolean) {
  return AsyncStorage.setItem(PUSH_ENABLED_STORAGE_KEY, String(enabled));
}

import AsyncStorage from '@react-native-async-storage/async-storage';

// 이 기기에서 푸시를 받을지. 로그아웃해도 남는 기기 설정이에요
const PUSH_PREFERENCE_STORAGE_KEY = '@giut/push/preference:v1';

// turning-off: 껐지만 서버에 아직 알리지 못했어요. 끄는 중에 앱이 꺼지면 다음에 켤 때 이어서 알려요
export type PushPreference = 'on' | 'turning-off' | 'off';

/** 알림 설정에서 끈 적이 없으면 켜진 것으로 봐요. */
export async function getPushPreference(): Promise<PushPreference> {
  try {
    const saved = await AsyncStorage.getItem(PUSH_PREFERENCE_STORAGE_KEY);
    return saved === 'off' || saved === 'turning-off' ? saved : 'on';
  } catch {
    return 'on';
  }
}

export function savePushPreference(preference: PushPreference) {
  return AsyncStorage.setItem(PUSH_PREFERENCE_STORAGE_KEY, preference);
}

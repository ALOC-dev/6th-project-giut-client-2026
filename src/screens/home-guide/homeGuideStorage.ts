import AsyncStorage from '@react-native-async-storage/async-storage';

// 이 기기에서 홈 첫 방문 안내를 봤는지. 끝까지 보거나 건너뛰면 다시 띄우지 않아요
const HOME_GUIDE_STORAGE_KEY = '@giut/home/first-visit-guide:v1';

/** 안내를 띄워야 하는지. 읽지 못하면 매번 뜨지 않게 띄우지 않아요. */
export async function shouldShowHomeGuide() {
  try {
    return (await AsyncStorage.getItem(HOME_GUIDE_STORAGE_KEY)) !== 'true';
  } catch {
    return false;
  }
}

export function markHomeGuideSeen() {
  return AsyncStorage.setItem(HOME_GUIDE_STORAGE_KEY, 'true').catch(() => undefined);
}

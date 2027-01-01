import AsyncStorage from '@react-native-async-storage/async-storage';

// 이 기기에서 온보딩 인트로를 봤는지. 아이폰은 앱을 지우면 함께 지워져요
// 안드로이드는 자동 백업에서 되살아나면 다시 설치해도 보여주지 않을 수 있어요
const ONBOARDING_INTRO_SEEN_KEY = '@giut/onboarding-intro-seen';

/** 인트로를 보여줘야 하는지. 읽지 못하면 매번 뜨지 않게 보여주지 않아요. */
export async function shouldShowIntro() {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_INTRO_SEEN_KEY)) !== 'true';
  } catch {
    return false;
  }
}

export function markIntroSeen() {
  return AsyncStorage.setItem(ONBOARDING_INTRO_SEEN_KEY, 'true').catch(() => undefined);
}

/** 개발 중 온보딩 보기 버튼으로 인트로부터 다시 볼 때 써요. */
export function resetIntroSeen() {
  return AsyncStorage.removeItem(ONBOARDING_INTRO_SEEN_KEY).catch(() => undefined);
}

import { Alert } from 'react-native';

import { pendingAccountApi, type SocialProvider } from '@/api';
import { isAppleSignInAvailable, signInWithApple, signInWithKakao } from '@/auth';
import { alertSignInError } from '@/screens/onboarding/useSocialLogin';

import { setLinkSigningIn, setPendingAccount } from './pendingAccount';

// 메뉴를 연달아 눌러도 선택 창이 하나만 뜨게, 창을 띄울 때까지 다시 열지 않아요
// (뜬 뒤에는 창이 화면을 덮어서 메뉴를 누를 수 없어요)
let opening = false;

// 무엇을 연결할지 물어봐요. Apple 로그인을 쓸 수 없는 기기면 카카오만 보여줘요
export async function chooseLinkProvider(onChoose: (provider: SocialProvider) => void) {
  if (opening) return;
  opening = true;
  const appleAvailable = await isAppleSignInAvailable().finally(() => {
    opening = false;
  });
  Alert.alert(
    '어떤 로그인을 연결할까요?',
    '연결할 계정으로 로그인한 뒤, 지금 계정에서 인증한 학교 이메일로 본인 확인을 해요.',
    [
      { text: '카카오', onPress: () => onChoose('KAKAO') },
      ...(appleAvailable ? [{ text: 'Apple', onPress: () => onChoose('APPLE') }] : []),
      { text: '취소', style: 'cancel' as const },
    ],
  );
}

// 연결할 계정으로 로그인해요. 기기에 저장한 지금 로그인은 바꾸지 않아요
// 이어서 메일 인증을 할 수 있으면 true. 아니면 이유를 알리고 false
export async function signInToLink(provider: SocialProvider): Promise<boolean> {
  const label = provider === 'KAKAO' ? '카카오' : 'Apple';
  setLinkSigningIn(true);
  try {
    const signIn = provider === 'KAKAO' ? signInWithKakao : signInWithApple;
    const { accessToken } = await signIn({ save: false });

    let verified: boolean;
    try {
      verified = await pendingAccountApi.getVerified(accessToken);
    } catch {
      // 로그인은 됐으니 로그인 실패로 알리지 않아요
      Alert.alert('계정 정보를 확인하지 못했어요', '네트워크 연결을 확인하고 다시 시도해 주세요.');
      return false;
    }

    // 이미 학교 인증을 한 계정은 서버가 연결해 주지 않아요. 지금 계정에 이미 연결된 경우도 여기예요
    if (verified) {
      Alert.alert(
        `연결할 수 없는 ${label} 계정이에요`,
        '지금 계정에 이미 연결돼 있거나, 다른 계정으로 학교 인증을 마친 계정이에요.',
      );
      return false;
    }
    setPendingAccount({ provider, accessToken });
    return true;
  } catch (error) {
    alertSignInError(label, error);
    return false;
  } finally {
    setLinkSigningIn(false);
  }
}

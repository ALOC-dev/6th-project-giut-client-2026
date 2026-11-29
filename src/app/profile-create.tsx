import { router, Stack } from 'expo-router';

import { ProfileCreateScreen } from '@/screens/profile-create';

export default function ProfileCreateRoute() {
  return (
    <>
      {/* 쓰던 내용이 날아가지 않게 쓸어서 뒤로 가기는 막아요 */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ProfileCreateScreen
        // TODO: 포트폴리오 추가 화면이 생기면 이동
        onPressPortfolio={() => router.replace('/my')}
        onPressHome={() => router.replace('/')}
      />
    </>
  );
}

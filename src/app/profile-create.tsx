import { router, Stack } from 'expo-router';

import { ProfileCreateScreen } from '@/screens/profile-create';

export default function ProfileCreateRoute() {
  return (
    <>
      {/* 쓰던 내용이 날아가지 않게 쓸어서 뒤로 가기는 막아요 */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ProfileCreateScreen
        onExit={() => router.back()}
        // TODO: 완성 화면의 버튼(첫 포트폴리오 등록하기, 홈으로 가기)에 맞춰 나누기
        onDone={() => router.replace('/')}
      />
    </>
  );
}

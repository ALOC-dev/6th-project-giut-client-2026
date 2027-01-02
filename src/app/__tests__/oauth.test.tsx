import { act, screen } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import KakaoOAuthCallbackRoute from '../oauth';

const Empty = () => null;

describe('카카오에서 돌아올 때 열리는 /oauth 화면', () => {
  // 남아 있으면 로그인이 끝나도 스피너가 아래 화면을 계속 가려요
  it.each([
    '/profile-share?token=abc',
    '/team-invite?teamId=7&token=abc',
    '/onboarding',
    '/settings',
  ])('%s 위에 쌓이면 스스로 닫혀요', async (from) => {
    await renderRouter(
      {
        _layout: () => <Stack />,
        'profile-share': Empty,
        'team-invite': Empty,
        onboarding: Empty,
        settings: Empty,
        oauth: KakaoOAuthCallbackRoute,
      },
      { initialUrl: from },
    );
    await act(async () => router.push('/oauth'));

    expect(screen).toHavePathnameWithParams(from);
    expect(
      screen.queryByLabelText('카카오 로그인 처리 중', { includeHiddenElements: true }),
    ).toBeNull();
  });
});

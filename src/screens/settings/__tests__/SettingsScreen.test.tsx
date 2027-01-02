import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SettingsScreen } from '../SettingsScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('SettingsScreen', () => {
  it('메뉴를 순서대로 보여주고, 누른 메뉴의 동작만 불러요', async () => {
    const handlers = {
      onPressNotificationSettings: jest.fn(),
      onPressAccountLink: jest.fn(),
      onPressBlockedUsers: jest.fn(),
      onPressInquiry: jest.fn(),
      onPressTerms: jest.fn(),
      onPressPrivacy: jest.fn(),
      onPressLogout: jest.fn(),
      onPressWithdraw: jest.fn(),
    };
    const { getByText, getAllByRole } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <SettingsScreen busy={null} {...handlers} toast={{ message: '', visible: false }} />
      </SafeAreaProvider>,
    );

    expect(getByText('설정 및 더보기')).toBeTruthy();
    const [, ...rows] = getAllByRole('button'); // 첫 번째는 뒤로 가기
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      '알림 설정',
      '로그인 계정 연결',
      '차단 관리',
      '문의하기',
      '이용약관',
      '개인정보 처리방침',
      '로그아웃',
      '회원 탈퇴',
    ]);

    const calls = Object.values(handlers);
    for (const [index, row] of rows.entries()) {
      await fireEvent.press(row);
      expect(calls.map((fn) => fn.mock.calls.length)).toEqual(
        calls.map((_, i) => (i <= index ? 1 : 0)),
      );
    }
  });

  it('학생 인증 전이면 인증이 필요한 메뉴에만 자물쇠를 보여줘요', async () => {
    const noop = () => undefined;
    const { getAllByRole } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <SettingsScreen
          locked
          busy={null}
          onPressNotificationSettings={noop}
          onPressAccountLink={noop}
          onPressBlockedUsers={noop}
          onPressInquiry={noop}
          onPressTerms={noop}
          onPressPrivacy={noop}
          onPressLogout={noop}
          onPressWithdraw={noop}
          toast={{ message: '', visible: false }}
        />
      </SafeAreaProvider>,
    );

    const [, ...rows] = getAllByRole('button');
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      '알림 설정, 학생 인증 필요',
      '로그인 계정 연결, 학생 인증 필요',
      '차단 관리, 학생 인증 필요',
      '문의하기',
      '이용약관',
      '개인정보 처리방침',
      '로그아웃',
      '회원 탈퇴',
    ]);
  });
});

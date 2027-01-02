import { act, render } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { logout, withdraw } from '@/api/accountApi';
import { unregisterForPushNotifications } from '@/push';
import { LEGAL_LINKS } from '@/utils/legalLinks';

import SettingsRoute from '../(protected)/settings';

jest.mock('expo-router', () => ({ router: { replace: jest.fn(), push: jest.fn() } }));
jest.mock('@/api/accountApi', () => ({ logout: jest.fn(), withdraw: jest.fn() }));
const mockOpenUrl = jest.fn();
jest.mock('@/utils/link', () => ({ openExternalUrl: (url: string) => mockOpenUrl(url) }));
const mockRemoveHandler = jest.fn();
jest.mock('@/api/client', () => ({ addAuthExpiredHandler: () => mockRemoveHandler }));
jest.mock('@/push', () => ({ unregisterForPushNotifications: jest.fn() }));
const mockShowToast = jest.fn();
jest.mock('@/components/ui', () => ({ useToast: () => ({ show: mockShowToast, props: {} }) }));
let mockLocked = false;
const mockShowVerifyRequired = jest.fn();
jest.mock('@/verification', () => ({
  useVerificationLock: () => mockLocked,
  showVerifyRequired: () => mockShowVerifyRequired(),
}));
const mockSignInToLink = jest.fn();
jest.mock('@/screens/account-link', () => ({
  chooseLinkProvider: async (onChoose: (provider: string) => void) => onChoose('APPLE'),
  signInToLink: (provider: string) => mockSignInToLink(provider),
}));
const mockEndSession = jest.fn();
type ScreenProps = {
  onPressNotificationSettings: () => void;
  onPressAccountLink: () => void;
  onPressBlockedUsers: () => void;
  onPressInquiry: () => void;
  onPressTerms: () => void;
  onPressPrivacy: () => void;
  busy: string | null;
  onPressLogout: () => void;
  onPressWithdraw: () => void;
};
let mockScreen: ScreenProps;
jest.mock('@/screens/settings', () => ({
  ...jest.requireActual('@/screens/settings/confirmLogout'),
  ...jest.requireActual('@/screens/settings/confirmWithdraw'),
  endSession: () => mockEndSession(),
  SettingsScreen: (props: ScreenProps) => {
    mockScreen = props;
    return null;
  },
}));

const mockedLogout = jest.mocked(logout);
const mockedWithdraw = jest.mocked(withdraw);
const alertSpy = jest.spyOn(Alert, 'alert');

// 로그아웃을 누르고 확인 창에서 버튼을 골라요
const pressLogout = (choice: '취소' | '로그아웃') => {
  alertSpy.mockImplementationOnce((_title, _message, buttons) => {
    buttons?.find((button) => button.text === choice)?.onPress?.();
  });
  return act(async () => mockScreen.onPressLogout());
};

beforeEach(() => {
  jest.clearAllMocks();
  mockedLogout.mockResolvedValue(undefined);
  mockedWithdraw.mockResolvedValue(undefined);
  mockEndSession.mockResolvedValue(undefined);
});

it('알림 설정을 누르면 알림 설정 화면을 열어요', async () => {
  await render(<SettingsRoute />);
  await act(async () => mockScreen.onPressNotificationSettings());
  expect(router.push).toHaveBeenCalledWith('/notification-settings');
});

it('학생 인증 전에 알림 설정을 누르면 인증이 필요하다고 알려요', async () => {
  mockLocked = true;
  await render(<SettingsRoute />);
  mockLocked = false;
  await act(async () => mockScreen.onPressNotificationSettings());
  expect(mockShowVerifyRequired).toHaveBeenCalledTimes(1);
  expect(router.push).not.toHaveBeenCalled();
});

describe('SettingsRoute 로그인 계정 연결', () => {
  it.each([true, false])('연결할 계정 로그인 결과가 %s일 때만 메일 인증으로 가요', async (ok) => {
    mockSignInToLink.mockResolvedValue(ok);
    await render(<SettingsRoute />);
    await act(async () => mockScreen.onPressAccountLink());
    expect(mockSignInToLink).toHaveBeenCalledWith('APPLE');
    expect(jest.mocked(router.push).mock.calls).toEqual(ok ? [['/account-link']] : []);
    expect(mockScreen.busy).toBeNull();
  });

  it('학생 인증 전이면 인증이 필요하다고 알려요', async () => {
    mockLocked = true;
    await render(<SettingsRoute />);
    mockLocked = false;
    await act(async () => mockScreen.onPressAccountLink());
    expect(mockShowVerifyRequired).toHaveBeenCalledTimes(1);
    expect(mockSignInToLink).not.toHaveBeenCalled();
  });
});

it('약관 메뉴를 누르면 각각 맞는 문서를 열어요', async () => {
  await render(<SettingsRoute />);
  await act(async () => mockScreen.onPressTerms());
  expect(mockOpenUrl).toHaveBeenLastCalledWith(LEGAL_LINKS.terms);
  await act(async () => mockScreen.onPressPrivacy());
  expect(mockOpenUrl).toHaveBeenLastCalledWith(LEGAL_LINKS.privacy);
});

describe('SettingsRoute 로그아웃', () => {
  it('확인 창에서 취소하면 아무 일도 하지 않아요', async () => {
    await render(<SettingsRoute />);
    await pressLogout('취소');
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(mockedLogout).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('푸시 등록을 풀고 서버에 알리고 기기 정보를 지운 뒤 온보딩으로 가요', async () => {
    await render(<SettingsRoute />);
    await pressLogout('로그아웃');
    expect(jest.mocked(unregisterForPushNotifications).mock.invocationCallOrder[0]).toBeLessThan(
      mockedLogout.mock.invocationCallOrder[0],
    );
    expect(mockedLogout.mock.invocationCallOrder[0]).toBeLessThan(
      mockEndSession.mock.invocationCallOrder[0],
    );
    expect(router.replace).toHaveBeenCalledWith('/onboarding');
    expect(mockRemoveHandler).toHaveBeenCalledTimes(1);
  });

  it('서버 요청이 실패해도 이 기기에서는 로그아웃돼요', async () => {
    mockedLogout.mockRejectedValue(new Error('network'));
    await render(<SettingsRoute />);
    await pressLogout('로그아웃');
    expect(mockEndSession).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/onboarding');
  });

  it('로그인 정보를 못 지우면 이동하지 않고 알려요', async () => {
    mockEndSession.mockRejectedValue(new Error('storage'));
    await render(<SettingsRoute />);
    await pressLogout('로그아웃');
    expect(router.replace).not.toHaveBeenCalled();
    expect(mockShowToast).toHaveBeenCalledWith('로그아웃하지 못했어요');
    expect(mockScreen.busy).toBeNull();
  });

  it('로그아웃하는 동안 다시 눌러도 한 번만 요청해요', async () => {
    let finish: () => void = () => undefined;
    mockedLogout.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    await render(<SettingsRoute />);
    await pressLogout('로그아웃');
    expect(mockScreen.busy).toBe('logout');
    await pressLogout('로그아웃');
    expect(mockedLogout).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(router.replace).toHaveBeenCalledTimes(1);
  });
});

describe('SettingsRoute 회원 탈퇴', () => {
  const pressWithdraw = (choice: '취소' | '탈퇴') => {
    alertSpy.mockImplementationOnce((_title, _message, buttons) => {
      buttons?.find((button) => button.text === choice)?.onPress?.();
    });
    return act(async () => mockScreen.onPressWithdraw());
  };
  const httpError = (status: number) =>
    new AxiosError('fail', undefined, undefined, undefined, { status } as AxiosResponse);

  it('확인 창에서 취소하면 탈퇴하지 않아요', async () => {
    await render(<SettingsRoute />);
    await pressWithdraw('취소');
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(mockedWithdraw).not.toHaveBeenCalled();
  });

  it('탈퇴하면 기기 정보를 지우고 온보딩으로 가요', async () => {
    await render(<SettingsRoute />);
    await pressWithdraw('탈퇴');
    expect(mockedWithdraw).toHaveBeenCalledTimes(1);
    expect(mockEndSession).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/onboarding');
  });

  it('탈퇴된 뒤 기기 정보를 못 지워도 온보딩으로 가요', async () => {
    mockEndSession.mockRejectedValue(new Error('storage'));
    await render(<SettingsRoute />);
    await pressWithdraw('탈퇴');
    expect(router.replace).toHaveBeenCalledWith('/onboarding');
    expect(alertSpy).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['팀을 넘겨받을 팀원이 없으면', httpError(409), '탈퇴하지 못했어요', /팀을 삭제한 뒤/],
    ['탈퇴할 수 없는 계정이면', httpError(403), '탈퇴할 수 없는 계정이에요', /로그아웃해 주세요/],
    ['서버 오류면', httpError(500), '탈퇴하지 못했어요', /잠시 후 다시/],
    [
      '인터넷이 끊기면',
      new AxiosError('network', 'ERR_NETWORK'),
      '탈퇴됐는지 확인하지 못했어요',
      /이미 탈퇴됐을 수도/,
    ],
    [
      '시간이 초과되면',
      new AxiosError('timeout', 'ECONNABORTED'),
      '탈퇴됐는지 확인하지 못했어요',
      /이미 탈퇴됐을 수도/,
    ],
  ])('%s 로그인을 유지하고 이유를 알려요', async (_name, error, title, message) => {
    mockedWithdraw.mockRejectedValue(error);
    await render(<SettingsRoute />);
    await pressWithdraw('탈퇴');
    expect(mockEndSession).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(alertSpy).toHaveBeenLastCalledWith(title, expect.stringMatching(message));
    expect(mockScreen.busy).toBeNull();
  });

  it('로그인이 만료됐으면 따로 알리지 않아요', async () => {
    mockedWithdraw.mockRejectedValue(httpError(401));
    await render(<SettingsRoute />);
    await pressWithdraw('탈퇴');
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(mockEndSession).not.toHaveBeenCalled();
  });

  it('탈퇴하는 동안 다시 눌러도 한 번만 요청해요', async () => {
    let finish: () => void = () => undefined;
    mockedWithdraw.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    await render(<SettingsRoute />);
    await pressWithdraw('탈퇴');
    expect(mockScreen.busy).toBe('withdraw');
    await pressWithdraw('탈퇴');
    expect(mockedWithdraw).toHaveBeenCalledTimes(1);
    await act(async () => finish());
  });
});

describe('SettingsRoute 메뉴', () => {
  it('차단 관리를 누르면 차단 관리 화면을 열어요', async () => {
    await render(<SettingsRoute />);
    mockScreen.onPressBlockedUsers();
    expect(router.push).toHaveBeenCalledWith('/blocked-users');
  });

  it('학생 인증 전에 차단 관리를 누르면 인증이 필요하다고 알려요', async () => {
    mockLocked = true;
    await render(<SettingsRoute />);
    mockLocked = false;
    await act(async () => mockScreen.onPressBlockedUsers());
    expect(mockShowVerifyRequired).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('문의하기를 누르면 문의하기 화면을 열어요', async () => {
    await render(<SettingsRoute />);
    mockScreen.onPressInquiry();
    expect(router.push).toHaveBeenCalledWith('/inquiry');
  });
});

import { Alert } from 'react-native';

import { pendingAccountApi } from '@/api';
import { isAppleSignInAvailable, signInWithApple } from '@/auth';

import { getPendingAccount, isLinkSigningIn, setPendingAccount } from '../pendingAccount';
import { chooseLinkProvider, signInToLink } from '../startAccountLink';

jest.mock('@/api', () => ({ pendingAccountApi: { getVerified: jest.fn() } }));
jest.mock('@/auth', () => ({
  isAppleSignInAvailable: jest.fn(),
  signInWithApple: jest.fn(),
  signInWithKakao: jest.fn(),
}));
const mockAlertSignInError = jest.fn();
jest.mock('@/screens/onboarding/useSocialLogin', () => ({
  alertSignInError: (...args: unknown[]) => mockAlertSignInError(...args),
}));
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

beforeEach(() => {
  jest.clearAllMocks();
  setPendingAccount(null);
  jest.mocked(signInWithApple).mockResolvedValue({ accessToken: 'a', refreshToken: 'r' });
});

it('메뉴를 연달아 눌러도 선택 창은 하나만 뜨고, 닫은 뒤에는 다시 열 수 있어요', async () => {
  jest.mocked(isAppleSignInAvailable).mockResolvedValue(true);
  await Promise.all([chooseLinkProvider(jest.fn()), chooseLinkProvider(jest.fn())]);
  expect(alert).toHaveBeenCalledTimes(1);

  await chooseLinkProvider(jest.fn());
  expect(alert).toHaveBeenCalledTimes(2);
});

it('지금 로그인을 바꾸지 않고 연결할 계정을 들고 있어요', async () => {
  jest.mocked(pendingAccountApi.getVerified).mockResolvedValue(false);
  await expect(signInToLink('APPLE')).resolves.toBe(true);
  expect(signInWithApple).toHaveBeenCalledWith({ save: false });
  expect(getPendingAccount()).toEqual({ provider: 'APPLE', accessToken: 'a' });
  expect(isLinkSigningIn()).toBe(false);
});

it('이미 학교 인증을 한 계정이면 알리고 멈춰요', async () => {
  jest.mocked(pendingAccountApi.getVerified).mockResolvedValue(true);
  await expect(signInToLink('APPLE')).resolves.toBe(false);
  expect(alert).toHaveBeenCalledTimes(1);
  expect(getPendingAccount()).toBeNull();
});

it('로그인한 뒤 학교 인증 여부를 조회하지 못하면 로그인 실패와 다르게 알려요', async () => {
  jest.mocked(pendingAccountApi.getVerified).mockRejectedValue(new Error('network'));
  await expect(signInToLink('APPLE')).resolves.toBe(false);
  expect(alert).toHaveBeenCalledWith('계정 정보를 확인하지 못했어요', expect.any(String));
  expect(mockAlertSignInError).not.toHaveBeenCalled();
  expect(getPendingAccount()).toBeNull();
  expect(isLinkSigningIn()).toBe(false);
});

it('로그인에 실패하면 이유를 알려요', async () => {
  const error = new Error('fail');
  jest.mocked(signInWithApple).mockRejectedValue(error);
  await expect(signInToLink('APPLE')).resolves.toBe(false);
  expect(mockAlertSignInError).toHaveBeenCalledWith('Apple', error);
  expect(isLinkSigningIn()).toBe(false);
});

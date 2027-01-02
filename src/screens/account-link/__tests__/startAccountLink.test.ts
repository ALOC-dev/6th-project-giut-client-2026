import { Alert } from 'react-native';

import { pendingAccountApi } from '@/api';
import { signInWithApple } from '@/auth';

import { getPendingAccount, isLinkSigningIn, setPendingAccount } from '../pendingAccount';
import { signInToLink } from '../startAccountLink';

jest.mock('@/api', () => ({ pendingAccountApi: { getVerified: jest.fn() } }));
jest.mock('@/auth', () => ({ signInWithApple: jest.fn(), signInWithKakao: jest.fn() }));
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

it('로그인에 실패하면 이유를 알려요', async () => {
  const error = new Error('fail');
  jest.mocked(signInWithApple).mockRejectedValue(error);
  await expect(signInToLink('APPLE')).resolves.toBe(false);
  expect(mockAlertSignInError).toHaveBeenCalledWith('Apple', error);
  expect(isLinkSigningIn()).toBe(false);
});

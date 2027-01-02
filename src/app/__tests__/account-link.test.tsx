import { act, render } from '@testing-library/react-native';

import { getLinkableProvider, pendingAccountApi } from '@/api';
import { completeAccountLink, getPendingAccount } from '@/screens/account-link';

import AccountLinkRoute from '../(protected)/account-link';

const mockCalls: string[] = [];
jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => true,
    back: () => mockCalls.push('back'),
    replace: (href: string) => mockCalls.push(`replace ${href}`),
  },
}));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/api', () => ({
  getApiErrorMessage: () => null,
  getLinkableProvider: jest.fn(() => null),
  pendingAccountApi: { sendCode: jest.fn(), verifyCode: jest.fn(), link: jest.fn() },
}));
jest.mock('@/screens/account-link', () => ({
  completeAccountLink: jest.fn(),
  getPendingAccount: jest.fn(),
  setPendingAccount: jest.fn(),
}));
type Props = {
  onVerify: (email: string, code: string) => Promise<unknown>;
  onLinkAccount: () => Promise<unknown>;
  onDone: () => void;
};
let mockScreen: Props;
jest.mock('@/screens/student-verify', () => ({
  StudentVerifyScreen: (props: Props) => {
    mockScreen = props;
    return null;
  },
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockCalls.length = 0;
  jest.mocked(getPendingAccount).mockReturnValue({ provider: 'APPLE', accessToken: 'pending' });
});

it('연결할 계정의 토큰으로 번호를 확인하고 연결해요', async () => {
  jest.mocked(pendingAccountApi.verifyCode).mockRejectedValue(new Error('409'));
  jest.mocked(getLinkableProvider).mockReturnValue('KAKAO');
  jest.mocked(pendingAccountApi.link).mockResolvedValue(undefined);
  jest.mocked(completeAccountLink).mockImplementation(async (link) => {
    await link();
    return { ok: true };
  });
  await render(<AccountLinkRoute />);

  await expect(mockScreen.onVerify('me@uos.ac.kr', '123456')).resolves.toMatchObject({
    linkTo: 'KAKAO',
  });
  expect(pendingAccountApi.verifyCode).toHaveBeenCalledWith('pending', 'me@uos.ac.kr', '123456');
  await expect(mockScreen.onLinkAccount()).resolves.toEqual({ ok: true });
  expect(pendingAccountApi.link).toHaveBeenCalledWith('pending');

  await act(async () => mockScreen.onDone());
  expect(mockCalls).toEqual(['back']);
});

it('다른 학교 이메일로 인증되면 연결됐다고 하지 않아요', async () => {
  jest.mocked(pendingAccountApi.verifyCode).mockResolvedValue(undefined);
  await render(<AccountLinkRoute />);
  await expect(mockScreen.onVerify('x@uos.ac.kr', '123456')).resolves.toMatchObject({ ok: false });
});

it('연결할 계정이 없으면 돌아가요', async () => {
  jest.mocked(getPendingAccount).mockReturnValue(null);
  await render(<AccountLinkRoute />);
  expect(mockCalls).toEqual(['back']);
});

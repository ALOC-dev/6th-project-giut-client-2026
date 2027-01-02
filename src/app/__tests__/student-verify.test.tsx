import { act, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { getLinkableProvider, linkAccount, verifyUniversityEmailCode } from '@/api';
import { queryClient } from '@/api/queryClient';
import { getAccessToken } from '@/auth';
import { registerForPushNotifications } from '@/push';
import { LEGAL_LINKS } from '@/utils/legalLinks';
import { getPendingLink, setPendingLink } from '@/utils/pendingLink';

import StudentVerifyRoute from '../(protected)/student-verify';

const mockOpenUrl = jest.fn();
jest.mock('@/utils/link', () => ({ openExternalUrl: (url: string) => mockOpenUrl(url) }));
const mockCalls: string[] = [];
let mockCanGoBack = true;
jest.mock('@/push', () => ({ registerForPushNotifications: jest.fn() }));
jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => mockCanGoBack,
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
  linkAccount: jest.fn(),
  sendUniversityEmailCode: jest.fn(),
  verifyUniversityEmailCode: jest.fn(),
}));
jest.mock('@/api/client', () => ({ addAuthExpiredHandler: () => () => undefined }));
jest.mock('@/screens/account-link', () =>
  jest.requireActual('@/screens/account-link/completeAccountLink'),
);
jest.mock('@/auth', () => ({ getAccessToken: jest.fn() }));
jest.mock('@/api/queryClient', () => ({
  queryClient: { invalidateQueries: jest.fn(), resetQueries: jest.fn(), setQueryData: jest.fn() },
}));
jest.mock('@/verification', () => ({ verificationKey: ['universityVerification'] }));

let mockOnExit: () => void = () => undefined;
let mockOnDone: (linked: boolean) => void = () => undefined;
let mockOnLinkAccount: () => Promise<unknown> = async () => undefined;
let mockOnTerms: () => void = () => undefined;
let mockOnVerify: (email: string, code: string) => Promise<unknown> = async () => undefined;
jest.mock('@/screens/student-verify', () => ({
  StudentVerifyScreen: ({
    onExit,
    onDone,
    onTerms,
    onVerify,
    onLinkAccount,
  }: {
    onExit: () => void;
    onDone: (linked: boolean) => void;
    onLinkAccount: () => Promise<unknown>;
    onTerms: () => void;
    onVerify: (email: string, code: string) => Promise<unknown>;
  }) => {
    mockOnExit = onExit;
    mockOnDone = onDone;
    mockOnTerms = onTerms;
    mockOnVerify = onVerify;
    mockOnLinkAccount = onLinkAccount;
    return null;
  },
}));

// 뒤로 가기를 누르면 나오는 확인 창에서 나중에 하기를 눌러요
async function chooseLater() {
  jest.spyOn(Alert, 'alert').mockImplementationOnce((_title, _message, buttons) => {
    buttons?.find((button) => button.text === '나중에 하기')?.onPress?.();
  });
  await act(async () => mockOnExit());
}

beforeEach(() => {
  jest.clearAllMocks();
  mockCalls.length = 0;
  mockCanGoBack = true;
  setPendingLink(null);
});

describe('StudentVerifyRoute later', () => {
  it('goes home right after login, when there is nothing to go back to', async () => {
    mockCanGoBack = false;
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['replace /']);
  });

  it('returns to the locked screen that asked for verification', async () => {
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['back']);
  });

  it('returns to the invite instead of stacking home on top of it', async () => {
    setPendingLink({ kind: 'teamInvite', invite: { teamId: 7, token: 'a' } });
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['back']);
    expect(getPendingLink()).toBeNull();
  });
});

it('opens the student info consent document', async () => {
  await render(<StudentVerifyRoute />);

  await act(async () => mockOnTerms());

  expect(mockOpenUrl).toHaveBeenCalledWith(LEGAL_LINKS.studentInfoConsent);
});

describe('StudentVerifyRoute done', () => {
  it('returns to the shared profile that asked for verification', async () => {
    setPendingLink({ kind: 'profileShare', token: 'abc' });
    await render(<StudentVerifyRoute />);

    await act(async () => mockOnDone(false));

    expect(mockCalls).toEqual(['back']);
    expect(getPendingLink()).toBeNull();
  });

  it('continues to making a profile when not opened from a link', async () => {
    await render(<StudentVerifyRoute />);

    await act(async () => mockOnDone(false));

    expect(mockCalls).toEqual(['replace /profile-create']);
  });
});

describe('StudentVerifyRoute verify', () => {
  it('registers for push once the school is verified', async () => {
    jest.mocked(verifyUniversityEmailCode).mockResolvedValue(undefined as never);
    await render(<StudentVerifyRoute />);

    await act(async () => {
      await mockOnVerify('me@school.ac.kr', '123456');
    });

    expect(registerForPushNotifications).toHaveBeenCalledTimes(1);
    // 잠긴 화면이 바로 풀려요
    expect(queryClient.setQueryData).toHaveBeenCalledWith(['universityVerification'], true);
  });
});

describe('StudentVerifyRoute account link', () => {
  const httpError = (status: number) =>
    Object.assign(new Error(), { isAxiosError: true, response: { status } });

  it('offers linking when the school email belongs to another sign-in', async () => {
    jest.mocked(verifyUniversityEmailCode).mockRejectedValueOnce(httpError(409));
    jest.mocked(getLinkableProvider).mockReturnValueOnce('KAKAO');
    await render(<StudentVerifyRoute />);

    await expect(mockOnVerify('me@uos.ac.kr', '123456')).resolves.toMatchObject({
      ok: false,
      linkTo: 'KAKAO',
    });
    expect(registerForPushNotifications).not.toHaveBeenCalled();
  });

  it('drops the old account data and goes home instead of making a profile', async () => {
    mockCanGoBack = false;
    jest.mocked(linkAccount).mockResolvedValueOnce(undefined);
    await render(<StudentVerifyRoute />);

    await expect(mockOnLinkAccount()).resolves.toEqual({ ok: true });
    expect(queryClient.resetQueries).toHaveBeenCalledTimes(1);
    expect(queryClient.setQueryData).toHaveBeenCalledWith(['universityVerification'], true);
    expect(registerForPushNotifications).toHaveBeenCalledWith({ refresh: true });

    await act(async () => mockOnDone(true));
    expect(mockCalls).toEqual(['replace /']);
  });

  it.each([
    [400, true],
    [409, true],
    [500, false],
  ])('after a %i, asks for a new code: %s', async (status, needsNewCode) => {
    jest.mocked(linkAccount).mockRejectedValueOnce(httpError(status));
    jest.mocked(getAccessToken).mockResolvedValueOnce('token');
    await render(<StudentVerifyRoute />);

    await expect(mockOnLinkAccount()).resolves.toMatchObject({ ok: false, needsNewCode });
    expect(queryClient.resetQueries).not.toHaveBeenCalled();
    expect(mockCalls).toEqual([]);
  });

  it('goes to login when the session is gone', async () => {
    jest.spyOn(Alert, 'alert').mockImplementationOnce(() => undefined);
    jest.mocked(linkAccount).mockRejectedValueOnce(httpError(401));
    jest.mocked(getAccessToken).mockResolvedValueOnce(null);
    await render(<StudentVerifyRoute />);

    await act(async () => {
      await mockOnLinkAccount();
    });
    expect(mockCalls).toEqual(['replace /onboarding']);
  });
});

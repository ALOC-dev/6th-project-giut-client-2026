import { act, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { verifyUniversityEmailCode } from '@/api';
import { queryClient } from '@/api/queryClient';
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
  sendUniversityEmailCode: jest.fn(),
  verifyUniversityEmailCode: jest.fn(),
}));
jest.mock('@/api/queryClient', () => ({
  queryClient: { invalidateQueries: jest.fn(), setQueryData: jest.fn() },
}));
jest.mock('@/verification', () => ({ verificationKey: ['universityVerification'] }));

let mockOnLater: () => void = () => undefined;
let mockOnDone: () => void = () => undefined;
let mockOnTerms: () => void = () => undefined;
let mockOnVerify: (email: string, code: string) => Promise<unknown> = async () => undefined;
jest.mock('@/screens/student-verify', () => ({
  StudentVerifyScreen: ({
    onLater,
    onDone,
    onTerms,
    onVerify,
  }: {
    onLater: () => void;
    onDone: () => void;
    onTerms: () => void;
    onVerify: (email: string, code: string) => Promise<unknown>;
  }) => {
    mockOnLater = onLater;
    mockOnDone = onDone;
    mockOnTerms = onTerms;
    mockOnVerify = onVerify;
    return null;
  },
}));

// '나중에 하기' 확인 창에서 나중에 하기를 눌러요
async function chooseLater() {
  jest.spyOn(Alert, 'alert').mockImplementationOnce((_title, _message, buttons) => {
    buttons?.find((button) => button.text === '나중에 하기')?.onPress?.();
  });
  await act(async () => mockOnLater());
}

beforeEach(() => {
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

    await act(async () => mockOnDone());

    expect(mockCalls).toEqual(['back']);
    expect(getPendingLink()).toBeNull();
  });

  it('continues to making a profile when not opened from a link', async () => {
    await render(<StudentVerifyRoute />);

    await act(async () => mockOnDone());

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

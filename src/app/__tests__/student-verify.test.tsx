import { act, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { getPendingLink, setPendingLink } from '@/utils/pendingLink';

import StudentVerifyRoute from '../(protected)/student-verify';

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
  sendUniversityEmailCode: jest.fn(),
  verifyUniversityEmailCode: jest.fn(),
}));
jest.mock('@/api/queryClient', () => ({ queryClient: { invalidateQueries: jest.fn() } }));

let mockOnLater: () => void = () => undefined;
let mockOnDone: () => void = () => undefined;
jest.mock('@/screens/student-verify', () => ({
  StudentVerifyScreen: ({ onLater, onDone }: { onLater: () => void; onDone: () => void }) => {
    mockOnLater = onLater;
    mockOnDone = onDone;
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
  setPendingLink(null);
});

describe('StudentVerifyRoute later', () => {
  it('goes home when verification was not opened from an invite', async () => {
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['replace /']);
  });

  it('returns to the invite instead of stacking home on top of it', async () => {
    setPendingLink({ kind: 'teamInvite', invite: { teamId: 7, token: 'a' } });
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['back']);
    expect(getPendingLink()).toBeNull();
  });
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

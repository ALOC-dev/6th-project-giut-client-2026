import { act, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import { getPendingTeamInvite, setPendingTeamInvite } from '@/utils/teamInviteLink';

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
jest.mock('@/screens/student-verify', () => ({
  StudentVerifyScreen: ({ onLater }: { onLater: () => void }) => {
    mockOnLater = onLater;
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
  setPendingTeamInvite(null);
});

describe('StudentVerifyRoute later', () => {
  it('goes home when verification was not opened from an invite', async () => {
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['replace /']);
  });

  it('returns to the invite instead of stacking home on top of it', async () => {
    setPendingTeamInvite({ teamId: 7, token: 'a' });
    await render(<StudentVerifyRoute />);

    await chooseLater();

    expect(mockCalls).toEqual(['back']);
    expect(getPendingTeamInvite()).toBeNull();
  });
});

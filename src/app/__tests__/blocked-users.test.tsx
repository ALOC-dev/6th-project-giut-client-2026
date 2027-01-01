import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BlockedUsersRoute from '../(protected)/blocked-users';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const user = (userId: number, nickname: string) => ({ userId, nickname, blockedAt: '' });
const mockRefetch = jest.fn();
const mockUnblock = jest.fn();
let mockQuery: Record<string, unknown>;
jest.mock('@/api/profile', () => ({
  useBlockedUsers: () => ({
    isError: false,
    hasNextPage: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    refetch: mockRefetch,
    fetchNextPage: jest.fn(),
    ...mockQuery,
  }),
  useUnblockUser: () => ({ mutateAsync: mockUnblock }),
}));

const alertSpy = jest.spyOn(Alert, 'alert');
const choose = (choice: string) =>
  alertSpy.mockImplementationOnce((_title, _message, buttons) => {
    buttons?.find((button) => button.text === choice)?.onPress?.();
  });

const renderRoute = () =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <BlockedUsersRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockUnblock.mockResolvedValue(undefined);
  mockQuery = { data: { pages: [{ users: [user(1, '김기웃')] }, { users: [user(2, '이기웃')] }] } };
});

describe('BlockedUsersRoute', () => {
  it('받은 페이지를 이어서 보여주고, 확인하면 고른 사람만 해제해요', async () => {
    const { getByText, getByRole, findByText } = await renderRoute();
    expect(getByText('김기웃')).toBeTruthy();

    choose('차단 해제');
    await fireEvent.press(getByRole('button', { name: '이기웃 차단 해제' }));

    expect(mockUnblock).toHaveBeenCalledTimes(1);
    expect(mockUnblock).toHaveBeenCalledWith(2);
    expect(await findByText('이기웃님의 차단을 해제했어요')).toBeTruthy();
  });

  it('확인 창에서 취소하면 해제하지 않아요', async () => {
    const { getByRole } = await renderRoute();
    choose('취소');
    await fireEvent.press(getByRole('button', { name: '김기웃 차단 해제' }));
    expect(mockUnblock).not.toHaveBeenCalled();
  });

  it('해제하는 동안 그 사람의 버튼만 막고, 실패하면 알려요', async () => {
    let fail: (error: Error) => void = () => undefined;
    mockUnblock.mockReturnValue(new Promise((_, reject) => (fail = reject)));
    const { getByRole, findByText } = await renderRoute();
    choose('차단 해제');
    await fireEvent.press(getByRole('button', { name: '김기웃 차단 해제' }));

    expect(getByRole('button', { name: '김기웃 차단 해제' })).toBeDisabled();
    expect(getByRole('button', { name: '이기웃 차단 해제' })).toBeEnabled();

    await act(async () => fail(new Error('network')));
    expect(await findByText('차단을 해제하지 못했어요')).toBeTruthy();
    expect(getByRole('button', { name: '김기웃 차단 해제' })).toBeEnabled();
  });

  it('차단한 사람이 없으면 알려줘요', async () => {
    mockQuery = { data: { pages: [{ users: [] }] } };
    const { getByText } = await renderRoute();
    expect(getByText('차단한 사용자가 없어요')).toBeTruthy();
  });

  it('처음부터 못 받았으면 다시 시도할 수 있어요', async () => {
    mockQuery = { data: undefined, isError: true };
    const { getByText } = await renderRoute();
    await fireEvent.press(getByText('다시 시도'));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });
});

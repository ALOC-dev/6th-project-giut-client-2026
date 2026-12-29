import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import HomeRoute from '../index';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), navigate: jest.fn() } }));
jest.mock('@/auth', () => ({ clearAuthTokens: jest.fn() }));
jest.mock('@/screens/notification', () => ({ useHasUnreadNotification: () => false }));

const options = [
  { id: 1, type: 'INTEREST', name: '기획/아이디어' },
  { id: 3, type: 'INTEREST', name: 'AI/데이터' },
];

let mockInterests: { selectedTagIds: number[] } | undefined;
const mockSave = jest.fn();

jest.mock('@/api', () => ({
  useClosingSoonPreview: () => ({ data: { contests: [] }, isError: false, refetch: jest.fn() }),
}));
jest.mock('@/api/profile', () => ({
  useMyProfile: () => ({ data: undefined, refetch: jest.fn() }),
  useMyInterests: () => ({
    data: mockInterests && { maxCount: 3, options, ...mockInterests },
    refetch: jest.fn(),
  }),
  useUpdateMyInterests: () => ({ mutate: mockSave, isPending: false }),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderRoute = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <HomeRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
});

describe('HomeRoute interest banner', () => {
  it('hides the banner until the interests arrive, and when some are already picked', async () => {
    mockInterests = undefined;
    const first = await renderRoute();
    expect(first.queryByText('관심 분야만 골라두면')).toBeNull();
    await first.unmount();

    mockInterests = { selectedTagIds: [3] };
    const second = await renderRoute();
    expect(second.queryByText('관심 분야만 골라두면')).toBeNull();
  });

  it('saves the picked options, and tells when saving failed', async () => {
    mockInterests = { selectedTagIds: [] };
    const { getByText, findByText } = await renderRoute();

    await fireEvent.press(getByText('분야 선택'));
    await fireEvent.press(getByText('AI/데이터'));
    await fireEvent.press(getByText('1개 분야로 추천받기'));

    expect(mockSave).toHaveBeenCalledWith([3], expect.anything());
    await act(async () => mockSave.mock.calls[0][1].onError(new Error('network')));
    expect(await findByText('관심 분야를 저장하지 못했어요.')).toBeTruthy();
  });
});

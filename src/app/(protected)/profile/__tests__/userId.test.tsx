import { render } from '@testing-library/react-native';
import { router } from 'expo-router';

import { createPersonalChatRoom } from '@/api/chatApi';

import UserProfileRoute from '../[userId]';

let mockFocused = true;
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ userId: '7' }),
  useNavigation: () => ({ isFocused: () => mockFocused }),
}));
jest.mock('@/api/chatApi', () => ({ createPersonalChatRoom: jest.fn() }));
const mockBlock = jest.fn();
jest.mock('@/api/profile', () => ({
  usePublicProfile: () => ({
    data: { nickname: '김기웃', recommended: false, profile: null },
    isError: false,
  }),
  useRecommendProfile: () => ({ mutateAsync: jest.fn() }),
  useBlockUser: () => ({ mutateAsync: mockBlock }),
}));
const mockShareProfile = jest.fn();
const mockUseShareProfile = jest.fn((_userId?: number) => mockShareProfile);
jest.mock('@/hooks/useShareProfile', () => ({
  useShareProfile: (userId?: number) => mockUseShareProfile(userId),
}));
jest.mock('@/screens/chat', () => ({ toChatField: () => '' }));
jest.mock('@/screens/mypage', () => ({ getPrimaryRoleKey: () => null }));
type ScreenProps = {
  onPressBlock: () => Promise<void>;
  onPressMessage: () => Promise<void>;
  onPressShare: () => Promise<void>;
};
let mockProps: ScreenProps;
jest.mock('@/screens/user-profile', () => ({
  parseUserId: (value: string) => Number(value),
  UserProfileNotFoundScreen: () => null,
  UserProfileScreen: (props: ScreenProps) => {
    mockProps = props;
    return null;
  },
}));
jest.mock('@/components/ui', () => ({ ErrorView: () => null, LoadingView: () => null }));

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  mockBlock.mockResolvedValue(undefined);
  jest.mocked(createPersonalChatRoom).mockResolvedValue({ chatRoomId: 3 } as never);
});

describe('UserProfileRoute', () => {
  it('goes back after blocking and opens the chat room after making it', async () => {
    await render(<UserProfileRoute />);

    await mockProps.onPressBlock();
    expect(router.back).toHaveBeenCalledTimes(1);

    await mockProps.onPressMessage();
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/chat/[id]',
        params: expect.objectContaining({ id: '3' }),
      }),
    );
  });

  it('shares the profile of the user on the screen', async () => {
    await render(<UserProfileRoute />);

    await mockProps.onPressShare();
    expect(mockUseShareProfile).toHaveBeenCalledWith(7);
    expect(mockShareProfile).toHaveBeenCalledWith('김기웃');
  });

  it('does not move when the screen was left while waiting', async () => {
    await render(<UserProfileRoute />);
    mockFocused = false;

    await mockProps.onPressBlock();
    await mockProps.onPressMessage();

    expect(router.back).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});

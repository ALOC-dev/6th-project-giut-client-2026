import { act, fireEvent, render, renderHook, waitFor } from '@testing-library/react-native';

import { fetchChatRoom } from '@/api/chatApi';
import { profileKeys } from '@/api/profile';
import { fetchPublicProfile } from '@/api/profileApi';
import { queryClient } from '@/api/queryClient';

import { ChatAvatar } from '../ChatAvatar';
import { useChatRoom } from '../useChatRoom';

jest.mock('@/api/profileApi', () => ({ fetchPublicProfile: jest.fn() }));
// 메시지는 계속 불러오는 중으로 두고, 상대 정보만 봐요
jest.mock('@/api/chatApi', () => ({
  fetchChatRoom: jest.fn(),
  fetchChatMessages: () => new Promise(() => {}),
}));
jest.mock('@/api/chatSocket', () => ({ subscribeToChatRoom: jest.fn() }));
jest.mock('@/api/profile/profileApi', () => ({ getMyProfile: () => new Promise(() => {}) }));

const PHOTO = 'https://cdn.giut.store/new.jpg';
const detail = {
  nickname: '김기웃',
  profile: {
    nickname: '김기웃',
    profileImageUrl: PHOTO,
    primaryRoles: [{ code: 'DEVELOPMENT', name: '개발' }],
    roles: [],
  },
} as never;
const INITIAL = { name: '김기웃', field: '개발' } as const;

beforeEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
  jest.mocked(fetchPublicProfile).mockResolvedValue(detail);
  jest.mocked(fetchChatRoom).mockResolvedValue({ targetUserId: 12 } as never);
});
afterAll(() => queryClient.clear());

describe('채팅방 상대 사진', () => {
  it('받아 둔 프로필이 있으면 기다리거나 다시 묻지 않고 바로 보여줘요', async () => {
    queryClient.setQueryData(profileKeys.public(12), detail);
    const seen: unknown[] = [];
    await renderHook(() => seen.push(useChatRoom(5, INITIAL, 12).partner?.imageUrl));

    expect(seen.every((url) => url === PHOTO)).toBe(true);
    expect(fetchPublicProfile).not.toHaveBeenCalled();
    expect(fetchChatRoom).not.toHaveBeenCalled();
  });

  it('푸시로 들어와 상대를 모르면 채팅방에서 찾아서 보여줘요', async () => {
    const { result } = await renderHook(() => useChatRoom(5));

    await waitFor(() => expect(result.current.partner).toMatchObject({ imageUrl: PHOTO }));
    expect(result.current.partner?.name).toBe('김기웃');
    expect(fetchPublicProfile).toHaveBeenCalledWith(12);
  });

  it('비공개 등으로 프로필을 못 받아도 이름은 그대로 보여요', async () => {
    jest.mocked(fetchPublicProfile).mockRejectedValue(new Error('404'));
    const { result } = await renderHook(() => useChatRoom(5, INITIAL, 12));
    await act(async () => {});

    expect(fetchPublicProfile).toHaveBeenCalledTimes(1);
    expect(result.current.partner?.name).toBe('김기웃');
    expect(result.current.partner?.imageUrl).toBeUndefined();
  });
});

describe('ChatAvatar', () => {
  it('사진을 못 불러오면 기본 그림으로 바꾸고, 새 사진이 오면 다시 보여줘요', async () => {
    const view = await render(<ChatAvatar size={40} field="개발" imageUrl="https://a/old.jpg" />);
    await fireEvent(view.getByTestId('chat-avatar-photo'), 'error', { nativeEvent: {} });
    expect(view.queryByTestId('chat-avatar-photo')).toBeNull();

    await view.rerender(<ChatAvatar size={40} field="개발" imageUrl={PHOTO} />);
    expect(view.getByTestId('chat-avatar-photo')).toBeTruthy();
  });

  it('사진이 없으면 기본 그림이에요', async () => {
    const view = await render(<ChatAvatar size={40} field="개발" imageUrl={null} />);
    expect(view.queryByTestId('chat-avatar-photo')).toBeNull();
  });
});

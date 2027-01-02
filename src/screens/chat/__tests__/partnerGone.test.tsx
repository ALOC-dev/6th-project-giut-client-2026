import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import { AxiosError } from 'axios';

import { createPersonalChatRoom, fetchChatRoom } from '@/api/chatApi';
import { queryClient } from '@/api/queryClient';

import ChatRoomScreen from '../ChatRoomScreen';
import { useChatRoom } from '../useChatRoom';

jest.mock('@/api/profileApi', () => ({ fetchPublicProfile: () => new Promise(() => {}) }));
jest.mock('@/api/chatApi', () => ({
  createPersonalChatRoom: jest.fn(),
  fetchChatRoom: jest.fn(),
  fetchChatMessages: () => new Promise(() => {}),
}));
jest.mock('@/api/chatSocket', () => ({ subscribeToChatRoom: jest.fn() }));
jest.mock('@/api/profile/profileApi', () => ({ getMyProfile: () => new Promise(() => {}) }));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('react-native-keyboard-controller', () => {
  const { View } = jest.requireActual('react-native');
  return { KeyboardStickyView: View, KeyboardChatScrollView: View };
});

const httpError = (status: number) =>
  new AxiosError('실패', undefined, undefined, undefined, { status } as never);
const mockedCheck = jest.mocked(createPersonalChatRoom);

beforeEach(() => jest.clearAllMocks());
afterEach(() => queryClient.clear());

describe('탈퇴한 상대와의 채팅방', () => {
  it('상대 계정을 쓸 수 없으면(404) 알려준다', async () => {
    mockedCheck.mockRejectedValue(httpError(404));
    const { result } = await renderHook(() => useChatRoom(5, undefined, 12));
    await waitFor(() => expect(result.current.partnerGone).toBe(true));
    expect(mockedCheck).toHaveBeenCalledWith(12);
  });

  it.each([
    ['정상 회원', () => mockedCheck.mockResolvedValue({ chatRoomId: 5 } as never)],
    ['서버 오류', () => mockedCheck.mockRejectedValue(httpError(500))],
    ['인터넷 끊김', () => mockedCheck.mockRejectedValue(new AxiosError('Network Error'))],
  ])('%s이면 막지 않는다', async (_name, prepare) => {
    prepare();
    const { result } = await renderHook(() => useChatRoom(5, undefined, 12));
    await act(async () => {});
    expect(mockedCheck).toHaveBeenCalledTimes(1);
    expect(result.current.partnerGone).toBe(false);
  });

  it('푸시로 들어오면 상대를 찾아서 확인하고, 팀 채팅은 확인하지 않는다', async () => {
    mockedCheck.mockRejectedValue(httpError(404));
    jest.mocked(fetchChatRoom).mockResolvedValue({ type: 'PERSONAL', targetUserId: 12 } as never);
    const personal = await renderHook(() => useChatRoom(5));
    await waitFor(() => expect(personal.result.current.partnerGone).toBe(true));

    mockedCheck.mockClear();
    jest.mocked(fetchChatRoom).mockResolvedValue({ type: 'TEAM', targetUserId: 12 } as never);
    await renderHook(() => useChatRoom(6));
    await act(async () => {});
    expect(mockedCheck).not.toHaveBeenCalled();
  });

  it('입력창 대신 안내를 보여준다', async () => {
    const view = await render(<ChatRoomScreen messages={[]} />);
    expect(view.getByLabelText('메시지 입력')).toBeTruthy();

    await view.rerender(<ChatRoomScreen messages={[]} partnerGone />);
    expect(view.queryByLabelText('메시지 입력')).toBeNull();
    expect(view.queryByLabelText('보내기')).toBeNull();
    expect(view.getByText(/메시지를 보낼 수 없어요/)).toBeTruthy();
  });
});

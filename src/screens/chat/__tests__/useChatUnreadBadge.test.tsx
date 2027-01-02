import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AxiosError } from 'axios';
import type { ReactNode } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { fetchChatRooms, fetchChatUnreadCount, type ChatRoomResponse } from '@/api/chatApi';
import { subscribeToChatRooms } from '@/api/chatSocket';
import { refreshChatRoomUnread } from '@/api/chatUnreadQueries';
import { queryClient } from '@/api/queryClient';

import { useChatUnreadBadge } from '../useChatUnreadBadge';

let mockStatus = 'open';
jest.mock('@/verification', () => ({ useVerificationStatus: () => mockStatus }));
jest.mock('@/api/chatApi', () => ({ fetchChatRooms: jest.fn(), fetchChatUnreadCount: jest.fn() }));
jest.mock('@/api/chatSocket', () => ({ subscribeToChatRooms: jest.fn() }));

const mockedRooms = jest.mocked(fetchChatRooms);
const mockedCount = jest.mocked(fetchChatUnreadCount);
const mockedSubscribe = jest.mocked(subscribeToChatRooms);
const unsubscribe = jest.fn();
const socket = () => mockedSubscribe.mock.calls[mockedSubscribe.mock.calls.length - 1][0];
const dto = (chatRoomId: number, status: ChatRoomResponse['status'] = 'ACTIVE') =>
  ({ chatRoomId, status }) as ChatRoomResponse;

let counts: Record<number, number>;
let changeAppState: (state: AppStateStatus) => void;

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);
const setup = () => renderHook(() => useChatUnreadBadge(), { wrapper });

beforeEach(() => {
  jest.clearAllMocks();
  mockStatus = 'open';
  counts = { 1: 2, 2: 1 };
  mockedRooms.mockResolvedValue([dto(2), dto(1), dto(3, 'CLOSED')]);
  mockedCount.mockImplementation(async (id) => counts[id]);
  mockedSubscribe.mockReturnValue(unsubscribe);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener;
    return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  queryClient.clear();
  jest.restoreAllMocks();
});

describe('useChatUnreadBadge', () => {
  it('열려 있는 방의 안 읽은 수를 더하고 연결 하나로 구독해요', async () => {
    const { result } = await setup();
    await waitFor(() => expect(result.current).toBe(3));
    expect(mockedCount).not.toHaveBeenCalledWith(3);
    expect(mockedSubscribe).toHaveBeenCalledTimes(1);
    expect(socket()).toMatchObject({ chatRoomIds: [1, 2], stopOnReject: true });
  });

  it('메시지가 오면 그 방의 수만 바로 새로 받아요', async () => {
    const { result } = await setup();
    await waitFor(() => expect(result.current).toBe(3));
    mockedCount.mockClear();

    counts[1] = 3;
    await act(async () => socket().onMessage({ chatRoomId: 1 } as never));

    await waitFor(() => expect(result.current).toBe(4));
    expect(mockedCount.mock.calls).toEqual([[1]]);
    expect(mockedSubscribe).toHaveBeenCalledTimes(1);
  });

  it('방을 읽으면 줄고, 처음 보는 방이면 방 목록도 새로 받아 구독해요', async () => {
    const { result } = await setup();
    await waitFor(() => expect(result.current).toBe(3));

    counts[1] = 0;
    await act(async () => refreshChatRoomUnread(1));
    await waitFor(() => expect(result.current).toBe(1));

    counts[4] = 5;
    mockedRooms.mockResolvedValue([dto(1), dto(2), dto(4)]);
    await act(async () => refreshChatRoomUnread(4));
    await waitFor(() => expect(result.current).toBe(6));
    expect(socket().chatRoomIds).toEqual([1, 2, 4]);
  });

  it('차단해서 볼 수 없게 된 방의 수는 빼요', async () => {
    const { result } = await setup();
    await waitFor(() => expect(result.current).toBe(3));

    mockedCount.mockRejectedValue(
      new AxiosError('거절', undefined, undefined, undefined, { status: 403 } as never),
    );
    await act(async () => refreshChatRoomUnread(1));
    await waitFor(() => expect(result.current).toBe(1));
  });

  it('앱이 뒤로 가면 연결을 끊고, 돌아오면 다시 연결하고 새로 받아요', async () => {
    const { result } = await setup();
    await waitFor(() => expect(result.current).toBe(3));

    await act(async () => changeAppState('background'));
    expect(unsubscribe).toHaveBeenCalledTimes(1);

    counts[2] = 7;
    await act(async () => changeAppState('active'));
    await waitFor(() => expect(result.current).toBe(9));
    expect(mockedSubscribe).toHaveBeenCalledTimes(2);
  });

  it.each(['locked', 'checking'])('학생 인증이 %s이면 요청하지 않아요', async (status) => {
    mockStatus = status;
    const { result } = await setup();
    expect(result.current).toBe(0);
    expect(mockedRooms).not.toHaveBeenCalled();
    expect(mockedSubscribe).not.toHaveBeenCalled();
  });
});

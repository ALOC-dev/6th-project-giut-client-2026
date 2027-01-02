import { act, renderHook, waitFor } from '@testing-library/react-native';
import { AppState, type AppStateStatus } from 'react-native';

import { fetchChatRooms, type ChatMessageResponse, type ChatRoomResponse } from '@/api/chatApi';
import { subscribeToChatRooms } from '@/api/chatSocket';

import type { ChatRoom } from '../chatModel';
import { toChatRoom } from '../chatRoomList';
import { useChatRooms } from '../useChatRooms';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (effect: () => () => void) => useEffect(effect, [effect]) };
});
jest.mock('@/api/chatApi', () => ({ fetchChatRooms: jest.fn(), leaveChatRoom: jest.fn() }));
jest.mock('@/api/chatSocket', () => ({ subscribeToChatRooms: jest.fn() }));
jest.mock('../chatRoomList', () => ({ toChatRoom: jest.fn() }));

const mockedRooms = jest.mocked(fetchChatRooms);
const mockedToRoom = jest.mocked(toChatRoom);
const mockedSubscribe = jest.mocked(subscribeToChatRooms);

const dto = (chatRoomId: number, status: ChatRoomResponse['status'] = 'ACTIVE') =>
  ({ chatRoomId, status, type: 'PERSONAL' }) as ChatRoomResponse;
const message = (chatRoomId: number) => ({ chatRoomId }) as ChatMessageResponse;

let last: string;
let changeAppState: (state: AppStateStatus) => void;
const unsubscribe = jest.fn();
const socket = () => mockedSubscribe.mock.calls[mockedSubscribe.mock.calls.length - 1][0];

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  last = '이전';
  mockedRooms.mockResolvedValue([dto(1), dto(2), dto(3, 'CLOSED')]);
  mockedToRoom.mockImplementation(
    async (room) => ({ id: String(room.chatRoomId), last, unread: 0 }) as ChatRoom,
  );
  mockedSubscribe.mockReturnValue(unsubscribe);
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    changeAppState = listener;
    return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function setup({ connected = true } = {}) {
  const view = await renderHook(() => useChatRooms());
  await waitFor(() => expect(mockedSubscribe).toHaveBeenCalledTimes(1));
  if (connected) await act(async () => socket().onStatusChange?.('connected'));
  mockedRooms.mockClear();
  mockedToRoom.mockClear();
  return view;
}

describe('useChatRooms', () => {
  it('열려 있는 방만 연결 하나로 구독한다', async () => {
    await setup();
    expect(socket()).toMatchObject({ chatRoomIds: [1, 2], stopOnReject: true });
  });

  it('새 메시지가 오면 그 방만 바로 새로 받는다', async () => {
    const { result } = await setup();
    last = '새 메시지';
    await act(async () => socket().onMessage(message(2)));

    expect(result.current.rooms.map((room) => room.last)).toEqual(['이전', '새 메시지', '이전']);
    expect(mockedToRoom).toHaveBeenCalledTimes(1);
    expect(mockedSubscribe).toHaveBeenCalledTimes(1);
  });

  it('받는 중에 온 메시지도 이어서 반영한다', async () => {
    const { result } = await setup();
    let finish: (rooms: ChatRoomResponse[]) => void = () => undefined;
    mockedRooms.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    await act(async () => socket().onMessage(message(1)));
    await act(async () => socket().onMessage(message(2)));
    last = '새 메시지';
    await act(async () => finish([dto(1), dto(2), dto(3, 'CLOSED')]));

    expect(mockedRooms).toHaveBeenCalledTimes(2);
    expect(result.current.rooms.map((room) => room.last)).toEqual([
      '새 메시지',
      '새 메시지',
      '이전',
    ]);
  });

  it('받지 못한 방은 다음 확인 때 다시 받는다', async () => {
    const { result } = await setup();
    last = '새 메시지';
    mockedRooms.mockRejectedValueOnce(new Error('network'));
    await act(async () => socket().onMessage(message(2)));
    expect(mockedRooms).toHaveBeenCalledTimes(1);

    await act(async () => jest.advanceTimersByTime(10_000));
    expect(result.current.rooms.map((room) => room.last)).toEqual(['이전', '새 메시지', '이전']);
  });

  it('받는 중에 시작한 새로고침이 실패해도 바뀐 방을 이어서 받는다', async () => {
    const { result } = await setup();
    let finish: (rooms: ChatRoomResponse[]) => void = () => undefined;
    mockedRooms.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
    await act(async () => socket().onMessage(message(2)));
    last = '새 메시지';
    mockedRooms.mockRejectedValueOnce(new Error('network'));
    await act(async () => void (await result.current.refresh()));
    await act(async () => finish([dto(1), dto(2), dto(3, 'CLOSED')]));
    expect(result.current.rooms.map((room) => room.last)).toEqual(['이전', '새 메시지', '이전']);
  });

  it('연결되지 않으면 10초마다 전체를 새로 받는다', async () => {
    const { result } = await setup({ connected: false });
    last = '새 메시지';
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(result.current.rooms.map((room) => room.last)).toEqual(Array(3).fill('새 메시지'));
  });

  it('새로 생긴 방은 10초 안에 보여주고 구독한다', async () => {
    const { result } = await setup();
    mockedRooms.mockResolvedValue([dto(1), dto(2), dto(4)]);
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(result.current.rooms.map((room) => room.id)).toEqual(['1', '2', '4']);
    expect(socket().chatRoomIds).toEqual([1, 2, 4]);
  });

  it('백그라운드에서는 연결을 끊고, 돌아오면 바로 새로 받는다', async () => {
    await setup();
    await act(async () => changeAppState('background'));
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    await act(async () => jest.advanceTimersByTime(60_000));
    expect(mockedRooms).not.toHaveBeenCalled();

    await act(async () => changeAppState('active'));
    expect(mockedRooms).toHaveBeenCalled();
    expect(mockedSubscribe).toHaveBeenCalledTimes(2);
  });
});

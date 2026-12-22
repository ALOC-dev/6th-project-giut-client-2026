import {
  deleteChatMessage,
  fetchChatMessages,
  fetchChatRooms,
  fetchChatUnreadCount,
  leaveChatRoom,
  markChatRoomRead,
  sendChatMessage,
  syncChatMessages,
} from '../chatApi';
import { apiClient } from '../client';

jest.mock('../client', () => ({
  apiClient: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() },
}));

const client = jest.mocked(apiClient);

describe('chatApi', () => {
  beforeEach(() => jest.clearAllMocks());

  it('채팅방 목록이 없으면 빈 배열을 돌려준다', async () => {
    client.get.mockResolvedValue({ data: { chatRooms: null } });

    await expect(fetchChatRooms()).resolves.toEqual([]);
    expect(client.get).toHaveBeenCalledWith('/api/chat-rooms');
  });

  it('메시지 조회 시 커서와 기본 크기를 보낸다', async () => {
    client.get.mockResolvedValue({
      data: { chatRoomId: 5, nextCursor: null, size: 30, hasNext: false, messages: null },
    });

    const page = await fetchChatMessages(5, { beforeMessageId: 71 });

    expect(client.get).toHaveBeenCalledWith('/api/chat-rooms/5/messages', {
      params: { beforeMessageId: 71, afterMessageId: undefined, size: 30 },
    });
    expect(page.messages).toEqual([]);
  });

  it('동기화 조회 시 커서와 기본 크기를 보낸다', async () => {
    client.get.mockResolvedValue({
      data: { chatRoomId: 5, messages: null, hasNext: false, syncCursor: 0 },
    });

    const page = await syncChatMessages(5, 0);

    expect(client.get).toHaveBeenCalledWith('/api/chat-rooms/5/messages/sync', {
      params: { afterMessageId: 0, size: 30 },
    });
    expect(page.messages).toEqual([]);
  });

  it('메시지를 clientMessageId와 함께 보낸다', async () => {
    client.post.mockResolvedValue({ data: { messageId: 1 } });

    await sendChatMessage(5, { clientMessageId: 'uuid', content: '안녕하세요' });

    expect(client.post).toHaveBeenCalledWith('/api/chat-rooms/5/messages', {
      clientMessageId: 'uuid',
      content: '안녕하세요',
    });
  });

  it('읽음 처리는 messageId를 쿼리로 보낸다', async () => {
    client.patch.mockResolvedValue({ data: undefined });

    await markChatRoomRead(5, 10);

    expect(client.patch).toHaveBeenCalledWith('/api/chat-rooms/5/read', null, {
      params: { messageId: 10 },
    });
  });

  it('안 읽은 메시지 수를 돌려준다', async () => {
    client.get.mockResolvedValue({ data: { chatRoomId: 5, unreadCount: 3 } });

    await expect(fetchChatUnreadCount(5)).resolves.toBe(3);
  });

  it('메시지 삭제와 채팅방 나가기 경로를 호출한다', async () => {
    client.delete.mockResolvedValue({ data: undefined });

    await deleteChatMessage(5, 10);
    await leaveChatRoom(5);

    expect(client.delete).toHaveBeenNthCalledWith(1, '/api/chat-rooms/5/messages/10');
    expect(client.delete).toHaveBeenNthCalledWith(2, '/api/chat-rooms/5');
  });
});

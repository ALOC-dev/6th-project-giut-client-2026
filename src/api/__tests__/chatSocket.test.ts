import { CHAT_WEBSOCKET_URL, parseChatSocketMessage } from '../chatSocket';

jest.mock('@/auth/tokenStorage', () => ({ getAccessToken: jest.fn() }));

describe('chatSocket', () => {
  it('API 주소를 웹소켓 주소로 바꾼다', () => {
    expect(CHAT_WEBSOCKET_URL).toMatch(/^wss?:\/\/.+\/ws\/chat$/);
  });

  it('메시지 형식이 맞으면 그대로 돌려준다', () => {
    const message = {
      messageId: 1,
      chatRoomId: 5,
      senderId: 12,
      clientMessageId: 'uuid',
      content: '안녕하세요',
      messageType: 'TEXT',
      status: 'ACTIVE',
      createdAt: '2026-09-08T11:00:00Z',
    };

    expect(parseChatSocketMessage(JSON.stringify(message))).toEqual(message);
  });

  it('형식이 틀리거나 JSON이 아니면 null을 돌려준다', () => {
    expect(parseChatSocketMessage('{"messageId":"1"}')).toBeNull();
    expect(parseChatSocketMessage('not json')).toBeNull();
  });
});

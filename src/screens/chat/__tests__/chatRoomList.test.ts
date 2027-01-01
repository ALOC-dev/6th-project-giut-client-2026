import {
  fetchChatMessages,
  fetchChatUnreadCount,
  type ChatMessageResponse,
  type ChatRoomResponse,
} from '@/api/chatApi';

import type { ChatRoom } from '../chatModel';
import { getChatPartner } from '../chatPartner';
import { toChatRoom } from '../chatRoomList';

jest.mock('@/api/chatApi', () => ({
  fetchChatMessages: jest.fn(),
  fetchChatUnreadCount: jest.fn(),
}));

jest.mock('../chatPartner', () => ({
  getChatPartner: jest.fn(),
  TEAM_CHAT_NAME: '팀 채팅',
  UNKNOWN_PARTNER_NAME: '알 수 없는 사용자',
}));

const mockedMessages = jest.mocked(fetchChatMessages);
const mockedUnread = jest.mocked(fetchChatUnreadCount);
const mockedPartner = jest.mocked(getChatPartner);

const room: ChatRoomResponse = {
  chatRoomId: 5,
  type: 'PERSONAL',
  status: 'ACTIVE',
  targetUserId: 12,
  created: false,
  createdAt: '2026-09-01T00:00:00Z',
};

const message: ChatMessageResponse = {
  messageId: 30,
  chatRoomId: 5,
  senderId: 12,
  clientMessageId: null,
  content: '새 메시지',
  messageType: 'TEXT',
  status: 'ACTIVE',
  createdAt: '2026-09-08T11:00:00Z',
};

const previous: ChatRoom = {
  id: '5',
  name: '김기웃',
  field: '개발',
  imageUrl: 'https://cdn.giut.store/old.jpg',
  userId: 12,
  last: '이전 메시지',
  at: Date.parse('2026-09-07T10:00:00Z'),
  unread: 3,
};

const page = (messages: ChatMessageResponse[]) => ({
  chatRoomId: 5,
  nextCursor: null,
  size: 1,
  hasNext: false,
  messages,
});

beforeEach(() => {
  jest.resetAllMocks();
  mockedPartner.mockResolvedValue({ name: '김기웃', field: '개발' });
});

describe('toChatRoom', () => {
  it('builds a room from the latest message and unread count', async () => {
    mockedMessages.mockResolvedValue(page([message]));
    mockedUnread.mockResolvedValue(4);

    await expect(toChatRoom(room, previous)).resolves.toMatchObject({
      id: '5',
      name: '김기웃',
      last: '새 메시지',
      at: Date.parse(message.createdAt),
      unread: 4,
    });
  });

  it('shows the latest photo, even when it was removed', async () => {
    mockedMessages.mockResolvedValue(page([message]));
    mockedUnread.mockResolvedValue(0);
    const withPhoto = { ...previous, imageUrl: 'https://cdn.giut.store/old.jpg' };

    mockedPartner.mockResolvedValue({
      name: '김기웃',
      field: '개발',
      imageUrl: 'https://cdn.giut.store/new.jpg',
    });
    await expect(toChatRoom(room, withPhoto)).resolves.toMatchObject({
      userId: 12,
      imageUrl: 'https://cdn.giut.store/new.jpg',
    });

    mockedPartner.mockResolvedValue({ name: '김기웃', field: '개발', imageUrl: null });
    await expect(toChatRoom(room, withPhoto)).resolves.toMatchObject({ imageUrl: null });
  });

  it('keeps previous values when requests fail', async () => {
    mockedMessages.mockRejectedValue(new Error('network'));
    mockedUnread.mockRejectedValue(new Error('network'));
    mockedPartner.mockRejectedValue(new Error('network'));

    await expect(toChatRoom(room, previous)).resolves.toEqual(previous);
  });

  it('falls back to defaults when requests fail without previous values', async () => {
    mockedMessages.mockRejectedValue(new Error('network'));
    mockedUnread.mockRejectedValue(new Error('network'));
    mockedPartner.mockRejectedValue(new Error('network'));

    await expect(toChatRoom(room)).resolves.toMatchObject({
      name: '알 수 없는 사용자',
      last: '',
      at: Date.parse(room.createdAt),
      unread: 0,
    });
  });

  it('hides a personal room with no messages yet', async () => {
    mockedMessages.mockResolvedValue(page([]));
    mockedUnread.mockResolvedValue(0);

    await expect(toChatRoom(room, previous)).resolves.toBeNull();
  });

  it('keeps an empty team room', async () => {
    mockedMessages.mockResolvedValue(page([]));
    mockedUnread.mockResolvedValue(0);

    await expect(toChatRoom({ ...room, type: 'TEAM', targetUserId: null })).resolves.toMatchObject({
      name: '팀 채팅',
      last: '',
      at: Date.parse(room.createdAt),
      unread: 0,
    });
  });
});

import { AxiosError, AxiosHeaders } from 'axios';

import { fetchChatMessages, syncChatMessages, type ChatMessageResponse } from '@/api/chatApi';

import { fetchChatSyncPage } from '../chatSync';

jest.mock('@/api/chatApi', () => ({
  fetchChatMessages: jest.fn(),
  syncChatMessages: jest.fn(),
}));

const message = (messageId: number): ChatMessageResponse => ({
  messageId,
  chatRoomId: 5,
  senderId: 12,
  clientMessageId: null,
  content: '안녕하세요',
  messageType: 'TEXT',
  status: 'ACTIVE',
  createdAt: '2026-09-08T11:00:00Z',
});

const notFound = () =>
  new AxiosError('Not Found', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 404,
    statusText: 'Not Found',
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: {},
  });

describe('fetchChatSyncPage', () => {
  beforeEach(() => jest.clearAllMocks());

  it('동기화 API의 syncCursor를 다음 커서로 쓴다', async () => {
    jest.mocked(syncChatMessages).mockResolvedValue({
      chatRoomId: 5,
      messages: [message(101)],
      hasNext: true,
      syncCursor: 101,
    });

    const result = await fetchChatSyncPage(5, 100, { legacy: false });

    expect(syncChatMessages).toHaveBeenCalledWith(5, 100);
    expect(result).toMatchObject({ cursor: 101, hasNext: true });
  });

  it('커서가 뒤로 가지 않는다', async () => {
    jest.mocked(syncChatMessages).mockResolvedValue({
      chatRoomId: 5,
      messages: [],
      hasNext: false,
      syncCursor: null,
    });

    await expect(fetchChatSyncPage(5, 100, { legacy: false })).resolves.toMatchObject({
      cursor: 100,
      hasNext: false,
    });
  });

  it('동기화 API가 없으면 기존 메시지 조회로 대신 받아온다', async () => {
    jest.mocked(syncChatMessages).mockRejectedValue(notFound());
    jest.mocked(fetchChatMessages).mockResolvedValue({
      chatRoomId: 5,
      nextCursor: null,
      size: 30,
      hasNext: false,
      messages: [message(101), message(102)],
    });
    const mode = { legacy: false };

    const result = await fetchChatSyncPage(5, 100, mode);

    expect(fetchChatMessages).toHaveBeenCalledWith(5, { afterMessageId: 100 });
    expect(result).toMatchObject({ cursor: 102, hasNext: false });
    expect(mode.legacy).toBe(true);
  });

  it('404가 아닌 오류는 그대로 던진다', async () => {
    jest.mocked(syncChatMessages).mockRejectedValue(new Error('network'));
    const mode = { legacy: false };

    await expect(fetchChatSyncPage(5, 100, mode)).rejects.toThrow('network');
    expect(mode.legacy).toBe(false);
    expect(fetchChatMessages).not.toHaveBeenCalled();
  });
});

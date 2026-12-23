import type { ChatMessageResponse } from '@/api/chatApi';

import {
  formatChatClock,
  formatChatDay,
  formatChatListTime,
  mergeChatMessages,
  toChatField,
  toChatMessage,
  toMessagePreview,
  type ChatMessage,
} from '../chatModel';

const dto = (overrides: Partial<ChatMessageResponse> = {}): ChatMessageResponse => ({
  messageId: 1,
  chatRoomId: 5,
  senderId: 12,
  clientMessageId: 'client-1',
  content: '안녕하세요',
  messageType: 'TEXT',
  status: 'ACTIVE',
  createdAt: '2026-09-08T11:00:00Z',
  ...overrides,
});

describe('toChatMessage', () => {
  it('내가 보낸 메시지는 me로 바꾼다', () => {
    expect(toChatMessage(dto(), 12).who).toBe('me');
    expect(toChatMessage(dto(), 15).who).toBe('lead');
  });

  it('시스템 메시지와 삭제된 메시지를 구분한다', () => {
    expect(toChatMessage(dto({ messageType: 'SYSTEM' }), 12).who).toBe('sys');
    expect(toChatMessage(dto({ status: 'DELETED' }), 12).deleted).toBe(true);
  });

  it('내 사용자 ID를 모르면 상대 메시지로 본다', () => {
    expect(toChatMessage(dto(), null).who).toBe('lead');
  });

  it('createdAt을 시간 값으로 바꾼다', () => {
    expect(toChatMessage(dto(), 12).at).toBe(Date.parse('2026-09-08T11:00:00Z'));
  });
});

describe('toMessagePreview', () => {
  it('메시지 상태에 맞는 미리보기를 만든다', () => {
    expect(toMessagePreview(undefined)).toBe('');
    expect(toMessagePreview(dto())).toBe('안녕하세요');
    expect(toMessagePreview(dto({ status: 'DELETED' }))).toBe('삭제된 메시지예요');
    expect(toMessagePreview(dto({ messageType: 'IMAGE' }))).toBe('사진');
  });
});

describe('mergeChatMessages', () => {
  const pending: ChatMessage = {
    id: 'client-1',
    clientMessageId: 'client-1',
    who: 'me',
    kind: 'text',
    at: 0,
    text: '안녕하세요',
    sendState: 'sending',
  };

  it('전송 중 메시지를 서버 응답으로 바꾸고 키는 유지한다', () => {
    const merged = mergeChatMessages([pending], [toChatMessage(dto({ messageId: 9 }), 12)]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: 'client-1', messageId: 9 });
    expect(merged[0].sendState).toBeUndefined();
  });

  it('메시지 ID 순으로 정렬하고 전송 중 메시지는 마지막에 둔다', () => {
    const merged = mergeChatMessages(
      [pending],
      [
        toChatMessage(dto({ messageId: 3, clientMessageId: 'a' }), 12),
        toChatMessage(dto({ messageId: 2, clientMessageId: 'b' }), 12),
      ],
    );

    expect(merged.map((message) => message.id)).toEqual(['2', '3', 'client-1']);
  });

  it('clientMessageId가 한쪽에만 있어도 같은 메시지로 합친다', () => {
    const fromSocket = toChatMessage(dto({ messageId: 9, clientMessageId: null }), 12);
    const fromResponse = toChatMessage(dto({ messageId: 9 }), 12);

    const merged = mergeChatMessages(mergeChatMessages([pending], [fromSocket]), [fromResponse]);

    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({ id: 'client-1', messageId: 9 });
  });

  it('같은 메시지가 다시 오면 중복으로 넣지 않는다', () => {
    const first = toChatMessage(dto({ messageId: 3, clientMessageId: null }), 12);

    expect(mergeChatMessages([first], [first])).toHaveLength(1);
  });
});

describe('시간 표시', () => {
  const now = new Date(2026, 11, 23, 15, 0).getTime();

  it('오전과 오후를 나눠 표시한다', () => {
    expect(formatChatClock(new Date(2026, 11, 23, 0, 5).getTime())).toBe('오전 12:05');
    expect(formatChatClock(new Date(2026, 11, 23, 13, 30).getTime())).toBe('오후 1:30');
  });

  it('목록 시간은 오늘, 어제, 올해, 지난해를 구분한다', () => {
    expect(formatChatListTime(new Date(2026, 11, 23, 9, 0).getTime(), now)).toBe('오전 9:00');
    expect(formatChatListTime(new Date(2026, 11, 22, 23, 0).getTime(), now)).toBe('어제');
    expect(formatChatListTime(new Date(2026, 10, 9, 10, 0).getTime(), now)).toBe('11월 9일');
    expect(formatChatListTime(new Date(2025, 0, 2, 10, 0).getTime(), now)).toBe('2025. 1. 2.');
    expect(formatChatListTime(0, now)).toBe('');
  });

  it('날짜 구분선은 지난해면 연도를 붙인다', () => {
    expect(formatChatDay(new Date(2026, 10, 9).getTime(), now)).toBe('11월 9일 월요일');
    expect(formatChatDay(new Date(2025, 11, 31).getTime(), now)).toBe('2025년 12월 31일 수요일');
  });
});

describe('toChatField', () => {
  it('역할 키를 채팅 분야로 바꾸고 모르면 기획으로 둔다', () => {
    expect(toChatField('dev')).toBe('개발');
    expect(toChatField(undefined)).toBe('기획');
  });
});

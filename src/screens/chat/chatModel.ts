import type { ChatMessageResponse } from '@/api/chatApi';

export type ChatField = '개발' | '디자인' | '기획' | '마케팅';

const CHAT_FIELDS: readonly ChatField[] = ['개발', '디자인', '기획', '마케팅'];

export const DEFAULT_CHAT_FIELD: ChatField = '기획';

export const isChatField = (value: unknown): value is ChatField =>
  typeof value === 'string' && CHAT_FIELDS.includes(value as ChatField);

const ROLE_KEY_FIELD: Record<string, ChatField> = {
  dev: '개발',
  design: '디자인',
  plan: '기획',
  mkt: '마케팅',
};

export const toChatField = (roleKey: string | undefined): ChatField =>
  (roleKey && ROLE_KEY_FIELD[roleKey]) || DEFAULT_CHAT_FIELD;

export type ChatRoom = {
  id: string;
  name: string;
  field: ChatField;
  imageUrl?: string | null;
  userId?: number; // 1:1 채팅 상대. 팀 채팅은 없어요
  last: string;
  at: number;
  unread: number;
  muted?: boolean;
};

export type ChatMessageSendState = 'sending' | 'failed';

export type ChatMessage = {
  id: string;
  messageId?: number;
  clientMessageId?: string;
  who: 'me' | 'lead' | 'sys';
  at: number;
  text?: string;
  deleted?: boolean;
  sendState?: ChatMessageSendState;
};

export const DELETED_MESSAGE_PREVIEW = '삭제된 메시지예요';
export const IMAGE_MESSAGE_PREVIEW = '사진';

export const parseChatTime = (value: string | null | undefined) => {
  const time = value ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? 0 : time;
};

export function toChatMessage(dto: ChatMessageResponse, myUserId: number | null): ChatMessage {
  const who =
    dto.messageType === 'SYSTEM'
      ? 'sys'
      : myUserId !== null && dto.senderId === myUserId
        ? 'me'
        : 'lead';

  return {
    id: String(dto.messageId),
    messageId: dto.messageId,
    clientMessageId: dto.clientMessageId ?? undefined,
    who,
    at: parseChatTime(dto.createdAt),
    text: dto.messageType === 'IMAGE' ? IMAGE_MESSAGE_PREVIEW : dto.content,
    deleted: dto.status === 'DELETED',
  };
}

export function toMessagePreview(dto: ChatMessageResponse | undefined) {
  if (!dto) return '';
  if (dto.status === 'DELETED') return DELETED_MESSAGE_PREVIEW;
  if (dto.messageType === 'IMAGE') return IMAGE_MESSAGE_PREVIEW;
  return dto.content;
}

const isSameChatMessage = (a: ChatMessage, b: ChatMessage) =>
  (a.messageId !== undefined && a.messageId === b.messageId) ||
  (!!a.clientMessageId && a.clientMessageId === b.clientMessageId);

export function mergeChatMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  let merged = [...current];

  for (const message of incoming) {
    const matches = merged.filter((existing) => isSameChatMessage(existing, message));
    if (matches.length === 0) {
      merged.push(message);
      continue;
    }
    const kept = matches.find((existing) => existing.messageId === undefined) ?? matches[0];
    merged = merged
      .filter((existing) => existing === kept || !matches.includes(existing))
      .map((existing) => (existing === kept ? { ...message, id: kept.id } : existing));
  }

  return merged.sort(compareChatMessages);
}

export function compareChatMessages(a: ChatMessage, b: ChatMessage) {
  if (a.messageId !== undefined && b.messageId !== undefined) return a.messageId - b.messageId;
  if (a.messageId === undefined && b.messageId !== undefined) return 1;
  if (a.messageId !== undefined && b.messageId === undefined) return -1;
  return a.at - b.at;
}

const pad2 = (value: number) => String(value).padStart(2, '0');
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function formatChatClock(time: number) {
  const date = new Date(time);
  const hours = date.getHours();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hours < 12 ? '오전' : '오후'} ${hour12}:${pad2(date.getMinutes())}`;
}

export function chatDayKey(time: number) {
  const date = new Date(time);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function formatChatDay(time: number, now = Date.now()) {
  const date = new Date(time);
  const label = `${date.getMonth() + 1}월 ${date.getDate()}일 ${WEEKDAYS[date.getDay()]}요일`;
  return date.getFullYear() === new Date(now).getFullYear()
    ? label
    : `${date.getFullYear()}년 ${label}`;
}

export function formatChatListTime(time: number, now = Date.now()) {
  if (!time) return '';
  const date = new Date(time);
  const today = new Date(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);

  if (chatDayKey(time) === chatDayKey(now)) return formatChatClock(time);
  if (chatDayKey(time) === chatDayKey(yesterday.getTime())) return '어제';
  if (date.getFullYear() === today.getFullYear()) {
    return `${date.getMonth() + 1}월 ${date.getDate()}일`;
  }
  return `${date.getFullYear()}. ${date.getMonth() + 1}. ${date.getDate()}.`;
}

export const isSameChatMinute = (a: number, b: number) =>
  Math.floor(a / 60_000) === Math.floor(b / 60_000);

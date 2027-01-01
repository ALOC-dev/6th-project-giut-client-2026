import type { Href } from 'expo-router';

// 푸시의 data (서버가 보내는 모양). 값이 빠지거나 다른 모양이어도 앱이 멈추지 않게 하나씩 확인해요
export type PushData = {
  notificationId: number | null;
  actionPath: string | null;
  type: string | null; // 알림 종류 (알림함의 type과 같아요)
  payload: Record<string, unknown> | null; // 없을 수도 있어요
};

// payload는 객체로 오지만, 글자(JSON)로 와도 읽어요
function toPayload(value: unknown): Record<string, unknown> | null {
  let parsed = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch {
      return null;
    }
  }
  return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : null;
}

// 모르는 경로면 알림함으로 보내요 (관리자 공지 등)
const FALLBACK_HREF: Href = '/notifications';

export function toPushData(data: unknown): PushData {
  const record = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
  const id = record.notificationId;
  const notificationId =
    typeof id === 'number' && Number.isInteger(id)
      ? id
      : typeof id === 'string' && /^\d+$/.test(id)
        ? Number(id)
        : null;
  const actionPath = typeof record.actionPath === 'string' ? record.actionPath : null;
  const type = typeof record.type === 'string' && record.type ? record.type : null;
  return { notificationId, actionPath, type, payload: toPayload(record.payload) };
}

/**
 * 알림의 actionPath를 앱 화면 주소로 바꿔요.
 * 서버 경로(/teams/5)와 앱 경로(/team/5)가 달라서 아는 것만 옮기고, 모르는 경로는 알림함으로 보내요.
 * 경로가 없으면(지워진 팀, 일부 시스템 알림) 갈 화면이 없어서 null이에요.
 */
export function toPushHref(actionPath: string | null): Href | null {
  if (!actionPath) return null;
  const path = actionPath.split(/[?#]/)[0].replace(/\/+$/, '');

  const team = /^\/teams\/(\d+)$/.exec(path);
  if (team) return { pathname: '/team/[id]', params: { id: team[1] } };

  const competition = /^\/competitions\/(\d+)$/.exec(path);
  if (competition) return { pathname: '/contest/[id]', params: { id: competition[1] } };

  const chatRoom = /^\/chat-rooms\/(\d+)$/.exec(path);
  if (chatRoom) return { pathname: '/chat/[id]', params: { id: chatRoom[1] } };

  // 공모전 링크 추출 결과(/competitions/extractions/{jobId})는 학생 앱에 화면이 없어요
  return FALLBACK_HREF;
}

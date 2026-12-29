import {
  BookmarkSimpleIcon,
  InfoIcon,
  UserCheckIcon,
  UserMinusIcon,
  UserPlusIcon,
} from 'phosphor-react-native';

import { color, role } from '@/theme';
import { toLocalIsoDate } from '@/utils/date';

// 서버 알림 종류 (GET /api/notifications 의 type)
// 공모전 등록(COMPETITION_EXTRACTION_*) 알림은 기능을 없애기로 해서 다루지 않아요
export const NOTIFICATION_TYPES = [
  'TEAM_INVITED',
  'TEAM_APPLICATION_RECEIVED',
  'TEAM_APPLICATION_ACCEPTED',
  'TEAM_APPLICATION_REJECTED',
  'TEAM_INVITATION_ACCEPTED',
  'TEAM_INVITATION_REJECTED',
  'COMPETITION_DEADLINE_SOON',
  'SYSTEM',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// 서버 알림 응답(NotificationResponse)과 같은 모양이에요
// type은 서버에 새 종류가 생겨도 받을 수 있게 string으로 둬요
export type AppNotification = {
  id: number;
  type: NotificationType | (string & {});
  title: string;
  body: string;
  actionPath: string | null;
  payload: Record<string, unknown>;
  read: boolean;
  readAt: string | null;
  createdAt: string; // ISO 시각
};

export type NotificationTab = 'ALL' | 'TEAM' | 'COMPETITION';

export const NOTIFICATION_TABS: { key: NotificationTab; label: string }[] = [
  { key: 'ALL', label: '전체' },
  { key: 'TEAM', label: '팀' },
  { key: 'COMPETITION', label: '공모전' },
];

// tint: 아이콘 배경, text: 아이콘과 종류 이름 색, label: 종류 이름만 다른 색일 때
type Tone = { tint: string; text: string; label?: string };

const NEUTRAL: Tone = { tint: color.surfaceMuted, text: color.textSecondary };
const BRAND: Tone = { tint: color.brandTint, text: color.brand };

export type NotificationKind = {
  label: string; // 카드 위의 종류 이름
  Icon: typeof UserPlusIcon;
  tone: Tone;
  tab: Exclude<NotificationTab, 'ALL'> | null; // null이면 전체 탭에만 나와요
  actionable: boolean; // 수락하기 / 거절 버튼이 있는지
};

const NOTIFICATION_KIND: Record<NotificationType, NotificationKind> = {
  TEAM_APPLICATION_RECEIVED: {
    label: '내 팀 지원자',
    Icon: UserPlusIcon,
    tone: { tint: role.plan.tint, text: role.plan.text },
    tab: 'TEAM',
    actionable: true,
  },
  TEAM_INVITED: {
    label: '팀 초대',
    Icon: UserPlusIcon,
    tone: BRAND,
    tab: 'TEAM',
    actionable: true,
  },
  TEAM_APPLICATION_ACCEPTED: {
    label: '팀 지원 수락',
    Icon: UserCheckIcon,
    tone: BRAND,
    tab: 'TEAM',
    actionable: false,
  },
  TEAM_APPLICATION_REJECTED: {
    label: '팀 지원 거절',
    Icon: UserMinusIcon,
    tone: NEUTRAL,
    tab: 'TEAM',
    actionable: false,
  },
  TEAM_INVITATION_ACCEPTED: {
    label: '초대 수락',
    Icon: UserCheckIcon,
    tone: BRAND,
    tab: 'TEAM',
    actionable: false,
  },
  TEAM_INVITATION_REJECTED: {
    label: '초대 거절',
    Icon: UserMinusIcon,
    tone: NEUTRAL,
    tab: 'TEAM',
    actionable: false,
  },
  COMPETITION_DEADLINE_SOON: {
    label: '스크랩한 공모전',
    Icon: BookmarkSimpleIcon,
    // 시안에서 종류 이름은 검정이에요
    tone: { tint: color.dangerTint, text: color.danger, label: color.ink },
    tab: 'COMPETITION',
    actionable: false,
  },
  SYSTEM: {
    label: '공지',
    Icon: InfoIcon,
    tone: NEUTRAL,
    tab: null,
    actionable: false,
  },
};

function isKnownType(type: string): type is NotificationType {
  return (NOTIFICATION_TYPES as readonly string[]).includes(type);
}

// 모르는 종류는 공지와 같은 기본 카드로 보여줘요
export function getNotificationKind(type: string): NotificationKind {
  return isKnownType(type) ? NOTIFICATION_KIND[type] : NOTIFICATION_KIND.SYSTEM;
}

export function filterNotifications(notifications: AppNotification[], tab: NotificationTab) {
  if (tab === 'ALL') return notifications;
  return notifications.filter((notification) => getNotificationKind(notification.type).tab === tab);
}

// 탭 옆에 보여줄 안 읽은 알림 수
export function countUnread(notifications: AppNotification[], tab: NotificationTab = 'ALL') {
  return filterNotifications(notifications, tab).filter((notification) => !notification.read)
    .length;
}

export type NotificationSection = {
  key: string; // 'YYYY-MM-DD'
  title: string; // 오늘, 어제, 12월 26일
  data: AppNotification[];
};

function dayTitle(day: Date, now: Date) {
  const today = toLocalIsoDate(now);
  const key = toLocalIsoDate(day);
  if (key === today) return '오늘';
  if (key === toLocalIsoDate(now, -1)) return '어제';
  const monthDay = `${day.getMonth() + 1}월 ${day.getDate()}일`;
  return day.getFullYear() === now.getFullYear() ? monthDay : `${day.getFullYear()}년 ${monthDay}`;
}

// 받은 순서(최신순)를 지키면서 이 기기 날짜로 묶어요
export function groupNotificationsByDay(
  notifications: AppNotification[],
  now: Date = new Date(),
): NotificationSection[] {
  const sections: NotificationSection[] = [];
  for (const notification of notifications) {
    const day = new Date(notification.createdAt);
    const key = toLocalIsoDate(day);
    const last = sections[sections.length - 1];
    if (last?.key === key) last.data.push(notification);
    else sections.push({ key, title: dayTitle(day, now), data: [notification] });
  }
  return sections;
}

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

// 알림 시각. 1시간 안이면 'N분 전', 오늘이면 'N시간 전', 이전 날짜는 날짜 묶음 아래라 '오후 3:20'
export function formatNotificationTime(createdAt: string, now: Date = new Date()) {
  const time = new Date(createdAt);
  const diff = now.getTime() - time.getTime();
  if (diff < MINUTE_MS) return '방금 전';
  if (diff < HOUR_MS) return `${Math.floor(diff / MINUTE_MS)}분 전`;
  if (toLocalIsoDate(time) === toLocalIsoDate(now)) return `${Math.floor(diff / HOUR_MS)}시간 전`;

  const hours = time.getHours();
  const minutes = String(time.getMinutes()).padStart(2, '0');
  return `${hours < 12 ? '오전' : '오후'} ${hours % 12 || 12}:${minutes}`;
}

// 알림 하나 읽음. 이미 읽었으면 처음 읽은 시각을 그대로 둬요 (서버와 같아요)
export function markNotificationRead(
  notifications: AppNotification[],
  id: number,
  readAt: string,
): AppNotification[] {
  return notifications.map((notification) =>
    notification.id === id && !notification.read
      ? { ...notification, read: true, readAt }
      : notification,
  );
}

// 안 읽은 알림을 모두 읽음
export function markAllNotificationsRead(
  notifications: AppNotification[],
  readAt: string,
): AppNotification[] {
  return notifications.map((notification) =>
    notification.read ? notification : { ...notification, read: true, readAt },
  );
}

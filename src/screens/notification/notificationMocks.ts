import { formatShortDate, toLocalIsoDate } from '@/utils/date';

import type { AppNotification, NotificationType } from './notification';

type MockNotification = {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  actionPath: string | null;
  payload: Record<string, unknown>;
  minutesAgo: number; // 지금부터 몇 분 전에 왔는지
  read: boolean;
};

const MINUTE = 60 * 1000;
const DAY_MINUTES = 24 * 60;

// 알림 목업. TODO: 알림 API를 연결하면 지우기
// 시각을 지금 기준으로 만들어서 언제 실행해도 오늘과 이전 날짜 알림이 함께 보여요
// actionPath, payload 값은 서버 예시가 없어서 임시로 정했어요
const MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: 9,
    type: 'TEAM_APPLICATION_RECEIVED',
    title: '이하은님이 내 팀에 지원했어요',
    body: '내 팀 · 청년 정책 숏폼 영상 공모전',
    actionPath: '/team/16',
    payload: { teamId: 16, applicationId: 31 },
    minutesAgo: 5,
    read: false,
  },
  {
    id: 8,
    type: 'TEAM_INVITED',
    title: 'UX러버 팀이 나를 팀원으로 초대했어요',
    body: '공공 사이니지 UX 개선 공모전',
    actionPath: '/team/21',
    payload: { teamId: 21, invitationId: 7 },
    minutesAgo: 10,
    read: false,
  },
  {
    id: 7,
    type: 'TEAM_APPLICATION_ACCEPTED',
    title: '모아이 팀이 지원을 수락했어요',
    body: '생성형 AI 서비스 아이디어 챌린지',
    actionPath: '/team/12',
    payload: { teamId: 12 },
    minutesAgo: 60,
    read: false,
  },
  {
    id: 6,
    type: 'COMPETITION_DEADLINE_SOON',
    title: '청년 정책 숏폼 영상 공모전 마감 3일 전이에요',
    body: '', // 마감일 문구는 아래에서 날짜로 채워요
    actionPath: '/contest/101',
    payload: { competitionId: 101, daysLeft: 3 },
    minutesAgo: 180,
    read: false,
  },
  {
    id: 5,
    type: 'TEAM_INVITATION_ACCEPTED',
    title: '김민재님이 팀 초대를 수락했어요',
    body: '내 팀 · 청년 정책 숏폼 영상 공모전',
    actionPath: '/team/16',
    payload: { teamId: 16 },
    minutesAgo: DAY_MINUTES + 30,
    read: true,
  },
  {
    id: 4,
    type: 'TEAM_APPLICATION_REJECTED',
    title: '브랜딩연구소 팀이 지원을 거절했어요',
    body: '2세대 브랜드 캠페인 기획 공모전',
    actionPath: null,
    payload: { teamId: 9 },
    minutesAgo: DAY_MINUTES + 120,
    read: true,
  },
  {
    id: 3,
    type: 'TEAM_INVITATION_REJECTED',
    title: '박서연님이 팀 초대를 거절했어요',
    body: '내 팀 · 청년 정책 숏폼 영상 공모전',
    actionPath: '/team/16',
    payload: { teamId: 16 },
    minutesAgo: DAY_MINUTES * 2 + 60,
    read: true,
  },
  {
    id: 2,
    type: 'SYSTEM',
    title: '기웃 서비스 점검 안내',
    body: '12월 31일 새벽 2시부터 4시까지 점검이 있어요',
    actionPath: null,
    payload: {},
    minutesAgo: DAY_MINUTES * 3,
    read: true,
  },
];

// base: 기준 시각 (기본은 지금). 최신순으로 돌려줘요
export function createNotificationMocks(base: Date = new Date()): AppNotification[] {
  return MOCK_NOTIFICATIONS.map(({ minutesAgo, ...mock }) => {
    const createdAt = new Date(base.getTime() - minutesAgo * MINUTE).toISOString();
    const daysLeft = mock.payload.daysLeft;
    const deadline = typeof daysLeft === 'number' ? toLocalIsoDate(base, daysLeft) : null;

    return {
      ...mock,
      // 마감 알림은 '11.15 (일) 마감'처럼 날짜를 채워요
      body: deadline ? `${formatShortDate(deadline)} 마감` : mock.body,
      payload: deadline ? { ...mock.payload, deadline } : mock.payload,
      readAt: mock.read ? createdAt : null,
      createdAt,
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

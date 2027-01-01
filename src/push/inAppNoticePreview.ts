import { showInAppNotice, type InAppNotice } from './inAppNotice';

// 개발 중에 푸시 없이 앱 안 알림 카드를 보는 예시 (시안의 일곱 가지 종류)
const SAMPLES: Omit<InAppNotice, 'key'>[] = [
  {
    notificationId: null,
    type: 'TEAM_INVITED',
    title: 'UX러버 팀이 나를 팀원으로 초대했어요',
    body: '공공 사이니지 UX 개선 공모전',
    href: '/notifications',
  },
  {
    notificationId: null,
    type: 'TEAM_APPLICATION_RECEIVED',
    title: '이하은님이 내 팀에 지원했어요',
    body: '청년 정책 숏폼 영상 공모전',
    href: '/notifications',
  },
  {
    notificationId: null,
    type: 'TEAM_APPLICATION_ACCEPTED',
    title: '모아이 팀이 지원을 수락했어요',
    body: '생성형 AI 서비스 아이디어 챌린지',
    href: '/notifications',
  },
  {
    notificationId: null,
    type: 'TEAM_INVITATION_ACCEPTED',
    title: '김민재님이 팀 초대를 수락했어요',
    body: '청년 정책 숏폼 영상 공모전',
    href: '/notifications',
  },
  {
    notificationId: null,
    type: 'TEAM_APPLICATION_REJECTED',
    title: '모아이 팀이 지원을 거절했어요',
    body: '생성형 AI 서비스 아이디어 챌린지',
    href: '/notifications',
  },
  {
    notificationId: null,
    type: 'TEAM_INVITATION_REJECTED',
    title: '김민재님이 팀 초대를 거절했어요',
    body: '청년 정책 숏폼 영상 공모전',
    href: '/notifications',
  },
  {
    notificationId: null,
    type: 'SYSTEM',
    title: '서비스 점검 안내',
    body: '1월 5일 새벽 2시부터 4시까지 점검해요',
    href: '/notifications',
  },
];

let next = 0;

/** 개발용: 예시 알림 카드를 차례로 띄워요. 누르면 알림함이 열려요. */
export function previewInAppNotice() {
  const sample = SAMPLES[next % SAMPLES.length];
  next += 1;
  showInAppNotice({ ...sample, key: `preview-${next}` });
}

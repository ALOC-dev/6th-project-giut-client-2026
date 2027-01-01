import type { TeamRequestStatus } from '@/api/notification';

import type { AppNotification } from './notification';

// 알림을 눌렀을 때 갈 곳
export type NotificationTarget =
  | { screen: 'myTeam'; teamId: string } // 내 팀 탭에서 이 팀을 열어요
  | { screen: 'team'; teamId: string } // 팀 상세
  | { screen: 'contest'; contestId: string }; // 공모전 상세

// 알림 카드의 거절 / 수락하기가 답할 대상
export type NotificationAction =
  | { kind: 'application'; teamId: number; applicationId: number }
  | { kind: 'invitation'; teamId: number; invitationId: number };

function payloadId(notification: AppNotification, key: string) {
  const value = notification.payload[key];
  const id = typeof value === 'string' ? Number(value) : value;
  return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null;
}

// 서버 주소(/teams/1, /competitions/1)를 앱 화면으로 바꿔요. 모르는 주소면 null
function pathTarget(actionPath: string | null): NotificationTarget | null {
  if (!actionPath) return null;
  const team = /^\/teams\/(\d+)\/?$/.exec(actionPath);
  if (team) return { screen: 'team', teamId: team[1] };
  const contest = /^\/competitions\/(\d+)\/?$/.exec(actionPath);
  if (contest) return { screen: 'contest', contestId: contest[1] };
  return null;
}

// 갈 곳이 없으면 null (읽음 처리만 해요)
export function getNotificationTarget(notification: AppNotification): NotificationTarget | null {
  const fromPath = pathTarget(notification.actionPath);
  const teamId = payloadId(notification, 'teamId');

  if (notification.type === 'TEAM_APPLICATION_RECEIVED') {
    const id = teamId ? String(teamId) : fromPath?.screen === 'team' ? fromPath.teamId : null;
    return id ? { screen: 'myTeam', teamId: id } : null;
  }
  if (notification.type.startsWith('TEAM_')) {
    if (teamId) return { screen: 'team', teamId: String(teamId) };
    return fromPath?.screen === 'team' ? fromPath : null;
  }
  if (notification.type === 'COMPETITION_DEADLINE_SOON') {
    const competitionId = payloadId(notification, 'competitionId');
    if (competitionId) return { screen: 'contest', contestId: String(competitionId) };
    return fromPath?.screen === 'contest' ? fromPath : null;
  }
  // 공지와 모르는 종류는 관리자가 넣은 주소만 따라가요
  return fromPath;
}

// 답에 필요한 ID가 없으면 null
export function getNotificationAction(notification: AppNotification): NotificationAction | null {
  const teamId = payloadId(notification, 'teamId');
  if (!teamId) return null;

  if (notification.type === 'TEAM_APPLICATION_RECEIVED') {
    const applicationId = payloadId(notification, 'applicationId');
    return applicationId ? { kind: 'application', teamId, applicationId } : null;
  }
  if (notification.type === 'TEAM_INVITED') {
    const invitationId = payloadId(notification, 'invitationId');
    return invitationId ? { kind: 'invitation', teamId, invitationId } : null;
  }
  return null;
}

const REQUEST_STATUSES: readonly unknown[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELED',
] satisfies TeamRequestStatus[];

// 지원이나 제안이 지금 어떻게 됐는지. 답할 수 없는 알림이거나 모르는 상태면 null
// 상태가 아예 없으면(푸시로 온 알림 등) 대기 중으로 봐요. 이미 처리된 것이면 답할 때 서버가 409로 알려줘요
export function getTeamRequestStatus(notification: AppNotification): TeamRequestStatus | null {
  const status = notification.payload.status ?? 'PENDING';
  if (!getNotificationAction(notification) || !REQUEST_STATUSES.includes(status)) return null;
  return status as TeamRequestStatus;
}

import type { AppNotification } from './notification';
import type { NotificationAnswers } from './NotificationScreen';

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

// 받은 제안의 처리 상태 (서버의 TeamApplicationStatus와 같아요)
type InvitationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELED';

const INVITATION_RESULT: Record<InvitationStatus, NotificationAnswers[number] | null> = {
  PENDING: null, // 아직 답하지 않았어요. 버튼을 보여줘요
  APPROVED: 'ACCEPT',
  REJECTED: 'REJECT',
  CANCELED: 'UNAVAILABLE',
};

// 팀 초대 알림의 결과를 받은 제안 목록의 상태로 정해요
// 앱이 기억한 답과 달리 로그아웃하거나 앱을 다시 켜도 맞아요
export function toInvitationAnswers(
  notifications: AppNotification[],
  invitations: { applicationId: number; status: InvitationStatus }[],
): NotificationAnswers {
  const statusById = new Map(invitations.map((item) => [item.applicationId, item.status]));
  const answers: Record<number, NotificationAnswers[number]> = {};
  for (const notification of notifications) {
    const action = getNotificationAction(notification);
    if (action?.kind !== 'invitation') continue;
    const status = statusById.get(action.invitationId);
    const result = status ? INVITATION_RESULT[status] : null;
    if (result) answers[notification.id] = result;
  }
  return answers;
}

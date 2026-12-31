import { apiClient } from '../client';
import { emitScrapChange } from '../scrapEvents';

import type {
  ApplyTeamRequest,
  CompetitionTeamListParams,
  CreateTeamInvitationRequest,
  CreateTeamRequest,
  CreateTeamResponse,
  MyTeam,
  MyTeamApplication,
  ReceivedTeamApplication,
  TeamApplication,
  TeamDetail,
  TeamInviteJoin,
  TeamInviteLink,
  TeamInviteLinkSummary,
  TeamInvitePreview,
  TeamMember,
  TeamPage,
  TeamScrapResponse,
  UpdateTeamRequest,
} from './types';

const TEAMS_PATH = '/api/teams';

export async function createTeam(request: CreateTeamRequest) {
  const response = await apiClient.post<CreateTeamResponse>(TEAMS_PATH, request);
  return response.data;
}

export async function getCompetitionTeams(params: CompetitionTeamListParams, signal?: AbortSignal) {
  const response = await apiClient.get<TeamPage>(TEAMS_PATH, { params, signal });
  return response.data;
}

// 내가 스크랩한 팀 (최근 스크랩 순). 모집 마감된 팀도 들어 있어요
export async function getMyTeamScraps(
  { page = 0, size }: { page?: number; size?: number },
  signal?: AbortSignal,
) {
  const response = await apiClient.get<TeamPage>(`${TEAMS_PATH}/scraps/me`, {
    params: { page, size },
    signal,
  });
  return response.data;
}

export async function getTeamDetail(teamId: number, signal?: AbortSignal) {
  const response = await apiClient.get<TeamDetail>(`${TEAMS_PATH}/${teamId}`, { signal });
  return response.data;
}

export async function setTeamScrap(teamId: number, scrapped: boolean) {
  const url = `${TEAMS_PATH}/${teamId}/scrap`;
  const response = scrapped
    ? await apiClient.post<TeamScrapResponse>(url)
    : await apiClient.delete<TeamScrapResponse>(url);
  emitScrapChange('team');
  return response.data.scrapped;
}

export async function applyTeam(teamId: number, request: ApplyTeamRequest) {
  const response = await apiClient.post<TeamApplication>(
    `${TEAMS_PATH}/${teamId}/applications`,
    request,
  );
  return response.data;
}

export async function getMyTeams(signal?: AbortSignal) {
  const response = await apiClient.get<{ teams: MyTeam[] }>(`${TEAMS_PATH}/me`, { signal });
  return response.data.teams;
}

export async function getMyApplications(signal?: AbortSignal) {
  const response = await apiClient.get<{ applications: MyTeamApplication[] }>(
    `${TEAMS_PATH}/applications/me`,
    { signal },
  );
  return response.data.applications;
}

export async function cancelApplication(teamId: number, applicationId: number) {
  await apiClient.delete(`${TEAMS_PATH}/${teamId}/applications/${applicationId}`);
}

export async function getTeamApplications(teamId: number, signal?: AbortSignal) {
  const response = await apiClient.get<{ applications: ReceivedTeamApplication[] }>(
    `${TEAMS_PATH}/${teamId}/applications`,
    { signal },
  );
  return response.data.applications;
}

export async function approveApplication(teamId: number, applicationId: number, roleCode: string) {
  await apiClient.post(`${TEAMS_PATH}/${teamId}/applications/${applicationId}/approve`, {
    roleCode,
  });
}

export async function rejectApplication(teamId: number, applicationId: number) {
  await apiClient.post(`${TEAMS_PATH}/${teamId}/applications/${applicationId}/reject`, {});
}

// 나에게 온 팀 합류 제안 (최신순). 이미 처리한 제안도 상태(status)와 함께 와요
// 응답 모양은 내 지원 목록과 같고, applicationId가 제안 ID예요
export async function getMyInvitations(signal?: AbortSignal) {
  const response = await apiClient.get<{ applications: MyTeamApplication[] }>(
    `${TEAMS_PATH}/invitations/me`,
    { signal },
  );
  return response.data.applications;
}

export async function acceptInvitation(teamId: number, invitationId: number) {
  await apiClient.post(`${TEAMS_PATH}/${teamId}/invitations/${invitationId}/accept`, {});
}

export async function rejectInvitation(teamId: number, invitationId: number) {
  await apiClient.post(`${TEAMS_PATH}/${teamId}/invitations/${invitationId}/reject`, {});
}

// 팀장이 모집을 마감해요 (status가 CLOSED로). 바뀐 팀 상세를 돌려줘요
export async function closeTeam(teamId: number) {
  const response = await apiClient.patch<TeamDetail>(`${TEAMS_PATH}/${teamId}/close`);
  return response.data;
}

// 팀 정보 수정 (팀장). 수정된 팀 상세를 돌려줘요
// 최대 팀원 수를 지금 팀원 수보다 작게 보내면 409예요
export async function updateTeam(teamId: number, request: UpdateTeamRequest) {
  const response = await apiClient.put<TeamDetail>(`${TEAMS_PATH}/${teamId}`, request);
  return response.data;
}

// 팀 삭제 (팀장). 서버는 팀을 보관 상태(ARCHIVED)로 바꾸고 대기 중인 지원을 취소해요
export async function deleteTeam(teamId: number) {
  await apiClient.delete(`${TEAMS_PATH}/${teamId}`);
}

// 팀원이 팀에서 탈퇴해요. 팀장은 탈퇴할 수 없어요 (409)
export async function leaveTeam(teamId: number) {
  await apiClient.post(`${TEAMS_PATH}/${teamId}/leave`);
}

export async function getTeamMembers(teamId: number, signal?: AbortSignal) {
  const response = await apiClient.get<{ members: TeamMember[] }>(
    `${TEAMS_PATH}/${teamId}/members`,
    { signal },
  );
  return response.data.members;
}

export async function getTeamInviteLinks(teamId: number, signal?: AbortSignal) {
  const response = await apiClient.get<TeamInviteLinkSummary[]>(
    `${TEAMS_PATH}/${teamId}/invite-links`,
    { signal },
  );
  return response.data;
}

export async function createTeamInviteLink(teamId: number, roleCode: string) {
  const response = await apiClient.post<TeamInviteLink>(`${TEAMS_PATH}/${teamId}/invite-links`, {
    roleCode,
  });
  return response.data;
}

export async function revokeTeamInviteLink(teamId: number, inviteLinkId: number) {
  await apiClient.delete(`${TEAMS_PATH}/${teamId}/invite-links/${inviteLinkId}`);
}

// 팀장이 다른 사람에게 팀 합류를 제안해요
export async function createTeamInvitation(teamId: number, request: CreateTeamInvitationRequest) {
  await apiClient.post(`${TEAMS_PATH}/${teamId}/invitations`, request);
}

// 초대 링크로 들어온 사람이 팀 이름·모집 분야·합류 가능 여부를 확인해요
// 토큰을 주소에 남기지 않으려고 본문으로 보내요
export async function previewTeamInvite(teamId: number, token: string, signal?: AbortSignal) {
  const response = await apiClient.post<TeamInvitePreview>(
    `${TEAMS_PATH}/${teamId}/invite-links/preview`,
    { token },
    { signal },
  );
  return response.data;
}

// 초대 링크의 모집 분야로 팀에 합류해요. 성공하면 링크는 사용 처리돼요
export async function acceptTeamInvite(teamId: number, token: string) {
  const response = await apiClient.post<TeamInviteJoin>(
    `${TEAMS_PATH}/${teamId}/invite-links/accept`,
    { token },
  );
  return response.data;
}

import { apiClient } from '../client';
import { emitScrapChange } from '../scrapEvents';

import type {
  ApplyTeamRequest,
  CompetitionTeamListParams,
  CreateTeamRequest,
  CreateTeamResponse,
  MyTeam,
  MyTeamApplication,
  ReceivedTeamApplication,
  TeamApplication,
  TeamDetail,
  TeamInviteLink,
  TeamInviteLinkSummary,
  TeamMember,
  TeamPage,
  TeamScrapResponse,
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

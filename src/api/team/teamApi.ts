import { apiClient } from '../client';

import type {
  ApplyTeamRequest,
  CompetitionTeamListParams,
  CreateTeamRequest,
  CreateTeamResponse,
  TeamApplication,
  TeamDetail,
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

export async function getTeamDetail(teamId: number, signal?: AbortSignal) {
  const response = await apiClient.get<TeamDetail>(`${TEAMS_PATH}/${teamId}`, { signal });
  return response.data;
}

export async function setTeamScrap(teamId: number, scrapped: boolean) {
  const url = `${TEAMS_PATH}/${teamId}/scrap`;
  const response = scrapped
    ? await apiClient.post<TeamScrapResponse>(url)
    : await apiClient.delete<TeamScrapResponse>(url);
  return response.data.scrapped;
}

export async function applyTeam(teamId: number, request: ApplyTeamRequest) {
  const response = await apiClient.post<TeamApplication>(
    `${TEAMS_PATH}/${teamId}/applications`,
    request,
  );
  return response.data;
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '../profile/profileQueries';

import { applyTeam, createTeam, getCompetitionTeams, getTeamDetail, setTeamScrap } from './teamApi';
import type { ApplyTeamRequest, TeamDetail, TeamSummary } from './types';

export const COMPETITION_TEAM_PAGE_SIZE = 10;

export const teamKeys = {
  all: ['team'] as const,
  competitionLists: () => [...teamKeys.all, 'competitionList'] as const,
  competitionList: (competitionId: number) =>
    [...teamKeys.competitionLists(), competitionId] as const,
  detail: (teamId: number) => [...teamKeys.all, 'detail', teamId] as const,
};

export type CompetitionTeam = {
  summary: TeamSummary;
  detail: TeamDetail | null;
};

export type CompetitionTeams = {
  teams: CompetitionTeam[];
  totalElements: number;
};

async function fetchCompetitionTeams(
  competitionId: number,
  signal?: AbortSignal,
): Promise<CompetitionTeams> {
  const page = await getCompetitionTeams(
    { competitionId, page: 0, size: COMPETITION_TEAM_PAGE_SIZE },
    signal,
  );
  const details = await Promise.allSettled(
    page.teams.map((team) => getTeamDetail(team.teamId, signal)),
  );

  return {
    totalElements: page.totalElements,
    teams: page.teams.map((summary, index) => {
      const result = details[index];
      return { summary, detail: result.status === 'fulfilled' ? result.value : null };
    }),
  };
}

export function useCompetitionTeams(
  competitionId: number,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: teamKeys.competitionList(competitionId),
    queryFn: ({ signal }) => fetchCompetitionTeams(competitionId, signal),
    enabled,
  });
}

export function useTeamDetail(teamId: number, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: teamKeys.detail(teamId),
    queryFn: ({ signal }) => getTeamDetail(teamId, signal),
    enabled,
  });
}

export function useCreateTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTeam,
    onSuccess: (team) => {
      void queryClient.invalidateQueries({
        queryKey: teamKeys.competitionList(team.competitionId),
      });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}

type SetTeamScrapVariables = { competitionId: number; teamId: number; scrapped: boolean };

function withScrapped(data: CompetitionTeams, teamId: number, scrapped: boolean) {
  return {
    ...data,
    teams: data.teams.map((team) =>
      team.summary.teamId === teamId
        ? {
            summary: { ...team.summary, scrapped },
            detail: team.detail && { ...team.detail, scrapped },
          }
        : team,
    ),
  };
}

export function useSetTeamScrap() {
  const queryClient = useQueryClient();

  const storeScrapped = (competitionId: number, teamId: number, scrapped: boolean) => {
    const queryKey = teamKeys.competitionList(competitionId);
    const current = queryClient.getQueryData<CompetitionTeams>(queryKey);
    if (current) queryClient.setQueryData(queryKey, withScrapped(current, teamId, scrapped));
  };

  return useMutation({
    mutationFn: ({ teamId, scrapped }: SetTeamScrapVariables) => setTeamScrap(teamId, scrapped),
    onMutate: ({ competitionId, teamId, scrapped }) =>
      storeScrapped(competitionId, teamId, scrapped),
    onError: (_error, { competitionId, teamId, scrapped }) =>
      storeScrapped(competitionId, teamId, !scrapped),
    onSuccess: (scrapped, { competitionId, teamId }) =>
      storeScrapped(competitionId, teamId, scrapped),
    onSettled: (_data, _error, { competitionId }) => {
      const queryKey = teamKeys.competitionList(competitionId);
      if (queryClient.isFetching({ queryKey }) > 0) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

type ApplyTeamVariables = { teamId: number; request: ApplyTeamRequest };

export function useApplyTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, request }: ApplyTeamVariables) => applyTeam(teamId, request),
    onSuccess: (_application, { teamId }) => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
    },
  });
}

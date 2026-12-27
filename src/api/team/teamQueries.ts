import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '../profile/profileQueries';

import {
  applyTeam,
  approveApplication,
  cancelApplication,
  createTeam,
  createTeamInviteLink,
  getCompetitionTeams,
  getMyApplications,
  getMyTeams,
  getTeamApplications,
  getTeamDetail,
  getTeamInviteLinks,
  getTeamMembers,
  rejectApplication,
  revokeTeamInviteLink,
  setTeamScrap,
} from './teamApi';
import type { ApplyTeamRequest, TeamDetail, TeamSummary } from './types';

export const COMPETITION_TEAM_PAGE_SIZE = 10;

export const teamKeys = {
  all: ['team'] as const,
  competitionLists: () => [...teamKeys.all, 'competitionList'] as const,
  competitionList: (competitionId: number) =>
    [...teamKeys.competitionLists(), competitionId] as const,
  detail: (teamId: number) => [...teamKeys.all, 'detail', teamId] as const,
  mine: () => [...teamKeys.all, 'mine'] as const,
  myApplications: () => [...teamKeys.all, 'myApplications'] as const,
  applications: (teamId: number) => [...teamKeys.all, 'applications', teamId] as const,
  members: (teamId: number) => [...teamKeys.all, 'members', teamId] as const,
  inviteLinks: (teamId: number) => [...teamKeys.all, 'inviteLinks', teamId] as const,
};

type QueryOptions = { enabled?: boolean };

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
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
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
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.myApplications() });
    },
  });
}

export function useMyTeams() {
  return useQuery({
    queryKey: teamKeys.mine(),
    queryFn: ({ signal }) => getMyTeams(signal),
  });
}

export function useMyApplications() {
  return useQuery({
    queryKey: teamKeys.myApplications(),
    queryFn: ({ signal }) => getMyApplications(signal),
  });
}

export function useTeamApplications(teamId: number, { enabled = true }: QueryOptions = {}) {
  return useQuery({
    queryKey: teamKeys.applications(teamId),
    queryFn: ({ signal }) => getTeamApplications(teamId, signal),
    enabled,
  });
}

export function useTeamMembers(teamId: number, { enabled = true }: QueryOptions = {}) {
  return useQuery({
    queryKey: teamKeys.members(teamId),
    queryFn: ({ signal }) => getTeamMembers(teamId, signal),
    enabled,
  });
}

export function useTeamInviteLinks(teamId: number, { enabled = true }: QueryOptions = {}) {
  return useQuery({
    queryKey: teamKeys.inviteLinks(teamId),
    queryFn: ({ signal }) => getTeamInviteLinks(teamId, signal),
    enabled,
  });
}

type CancelApplicationVariables = { teamId: number; applicationId: number };

export function useCancelApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, applicationId }: CancelApplicationVariables) =>
      cancelApplication(teamId, applicationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.myApplications() });
    },
  });
}

export type ApplicationDecision = 'approve' | 'reject';

type DecideApplicationVariables = {
  teamId: number;
  applicationId: number;
  roleCode: string;
  decision: ApplicationDecision;
};

export function useDecideApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, applicationId, roleCode, decision }: DecideApplicationVariables) =>
      decision === 'approve'
        ? approveApplication(teamId, applicationId, roleCode)
        : rejectApplication(teamId, applicationId),
    onSuccess: (_data, { teamId, decision }) => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      if (decision === 'approve') {
        void queryClient.invalidateQueries({ queryKey: teamKeys.members(teamId) });
        void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
      }
    },
  });
}

type InviteLinkVariables = { teamId: number; roleCode: string };

export function useCreateTeamInviteLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, roleCode }: InviteLinkVariables) =>
      createTeamInviteLink(teamId, roleCode),
    onSuccess: (_link, { teamId }) => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.inviteLinks(teamId) });
    },
  });
}

type RevokeInviteLinkVariables = { teamId: number; inviteLinkId: number };

export function useRevokeTeamInviteLink() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, inviteLinkId }: RevokeInviteLinkVariables) =>
      revokeTeamInviteLink(teamId, inviteLinkId),
    onSuccess: (_data, { teamId }) => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.inviteLinks(teamId) });
    },
  });
}

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';

import { getApiErrorStatus } from '../errors';
import { setTeamRequestStatus } from '../notification/notificationQueries';
import { profileKeys } from '../profile/profileQueries';

import {
  acceptInvitation,
  acceptTeamInvite,
  applyTeam,
  approveApplication,
  cancelApplication,
  closeTeam,
  createTeam,
  createTeamInvitation,
  createTeamInviteLink,
  deleteTeam,
  getCompetitionTeams,
  getMyApplications,
  getMyInvitations,
  getMyTeamScraps,
  getMyTeams,
  getTeamApplications,
  getTeamDetail,
  getTeamMembers,
  leaveTeam,
  previewTeamInvite,
  rejectApplication,
  rejectInvitation,
  setTeamScrap,
  updateTeam,
} from './teamApi';
import type {
  ApplyTeamRequest,
  CreateTeamInvitationRequest,
  TeamDetail,
  TeamSummary,
  UpdateTeamRequest,
} from './types';

export const COMPETITION_TEAM_PAGE_SIZE = 10;
// 스크랩 목록은 서버가 한 번에 최대 20개까지 줘요
export const TEAM_SCRAP_PAGE_SIZE = 20;

export const teamKeys = {
  all: ['team'] as const,
  competitionLists: () => [...teamKeys.all, 'competitionList'] as const,
  competitionList: (competitionId: number) =>
    [...teamKeys.competitionLists(), competitionId] as const,
  // 모집 중인 팀 전체보기 (페이지 단위). competitionLists() 아래라서 목록을 다시 받을 때 함께 받아요
  competitionPages: (competitionId: number) =>
    [...teamKeys.competitionLists(), 'pages', competitionId] as const,
  detail: (teamId: number) => [...teamKeys.all, 'detail', teamId] as const,
  mine: () => [...teamKeys.all, 'mine'] as const,
  myApplications: () => [...teamKeys.all, 'myApplications'] as const,
  myInvitations: () => [...teamKeys.all, 'myInvitations'] as const,
  applications: (teamId: number) => [...teamKeys.all, 'applications', teamId] as const,
  members: (teamId: number) => [...teamKeys.all, 'members', teamId] as const,
  invitePreview: (teamId: number, token: string) =>
    [...teamKeys.all, 'invitePreview', teamId, token] as const,
  scraps: () => [...teamKeys.all, 'scraps'] as const,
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

export type CompetitionTeamPage = CompetitionTeams & { page: number; hasNext: boolean };

// 팀 목록 응답에는 소개와 모집 현황이 없어서 팀마다 팀 상세를 함께 받아요 (실패한 팀은 detail이 null)
async function fetchCompetitionTeams(
  competitionId: number,
  signal?: AbortSignal,
  pageNumber = 0,
): Promise<CompetitionTeamPage> {
  const page = await getCompetitionTeams(
    { competitionId, page: pageNumber, size: COMPETITION_TEAM_PAGE_SIZE },
    signal,
  );
  const details = await Promise.allSettled(
    page.teams.map((team) => getTeamDetail(team.teamId, signal)),
  );

  return {
    page: page.page,
    hasNext: page.hasNext,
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
      void queryClient.invalidateQueries({
        queryKey: teamKeys.competitionPages(team.competitionId),
      });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
    },
  });
}

// 모집 중인 팀 전체보기: 아래로 내리면 다음 페이지를 이어서 받아요
export function useCompetitionTeamPages(competitionId: number) {
  return useInfiniteQuery({
    queryKey: teamKeys.competitionPages(competitionId),
    queryFn: ({ pageParam, signal }) => fetchCompetitionTeams(competitionId, signal, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
  });
}

type SetTeamScrapVariables = { competitionId: number; teamId: number; scrapped: boolean };

function withScrapped<T extends CompetitionTeams>(data: T, teamId: number, scrapped: boolean): T {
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

// 팀 저장 (북마크). 공모전 상세의 모집 팀 목록, 전체보기, 팀 상세를 함께 바꿔서 세 화면이 같은 값을 보여줘요
export function useSetTeamScrap() {
  const queryClient = useQueryClient();

  const storeScrapped = (competitionId: number, teamId: number, scrapped: boolean) => {
    const queryKey = teamKeys.competitionList(competitionId);
    const current = queryClient.getQueryData<CompetitionTeams>(queryKey);
    if (current) queryClient.setQueryData(queryKey, withScrapped(current, teamId, scrapped));

    const pagesKey = teamKeys.competitionPages(competitionId);
    const pages = queryClient.getQueryData<InfiniteData<CompetitionTeamPage>>(pagesKey);
    if (pages) {
      queryClient.setQueryData(pagesKey, {
        ...pages,
        pages: pages.pages.map((page) => withScrapped(page, teamId, scrapped)),
      });
    }

    const detail = queryClient.getQueryData<TeamDetail>(teamKeys.detail(teamId));
    if (detail) queryClient.setQueryData(teamKeys.detail(teamId), { ...detail, scrapped });
  };

  return useMutation({
    mutationFn: ({ teamId, scrapped }: SetTeamScrapVariables) => setTeamScrap(teamId, scrapped),
    onMutate: ({ competitionId, teamId, scrapped }) =>
      storeScrapped(competitionId, teamId, scrapped),
    onError: (_error, { competitionId, teamId, scrapped }) =>
      storeScrapped(competitionId, teamId, !scrapped),
    onSuccess: (scrapped, { competitionId, teamId }) =>
      storeScrapped(competitionId, teamId, scrapped),
    // 요청 중에 받던 목록이나 팀 상세는 바뀌기 전 값일 수 있어서 다시 받아요
    onSettled: (_data, _error, { competitionId, teamId }) => {
      [
        teamKeys.competitionList(competitionId),
        teamKeys.competitionPages(competitionId),
        teamKeys.detail(teamId),
      ].forEach((queryKey) => {
        if (queryClient.isFetching({ queryKey }) > 0) {
          void queryClient.invalidateQueries({ queryKey });
        }
      });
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

export function useMyApplications({ enabled = true }: QueryOptions = {}) {
  return useQuery({
    queryKey: teamKeys.myApplications(),
    queryFn: ({ signal }) => getMyApplications(signal),
    enabled,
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

// 모집 마감 (팀장). 받은 팀 상세로 바로 바꾸고, 이 팀이 나오는 목록을 다시 받아요
// 공모전 상세의 모집 팀 목록, 내 팀, 팀 스크랩 목록
export function useCloseTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: closeTeam,
    onSuccess: (detail) => {
      queryClient.setQueryData(teamKeys.detail(detail.teamId), detail);
      void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.scraps() });
    },
  });
}

// 팀 탈퇴 (팀원). 팀 상세의 인원과 팀원, 내 팀, 내 팀 수(내 프로필), 공모전 상세의 모집 팀 목록을 다시 받아요
// 팀 상세와 팀원은 탈퇴하자마자 떠날 화면이라 바로 받지 않고, 다음에 열 때 새로 받게 표시만 해둬요
export function useLeaveTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: leaveTeam,
    onSuccess: (_data, teamId) => {
      void queryClient.invalidateQueries({
        queryKey: teamKeys.detail(teamId),
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({
        queryKey: teamKeys.members(teamId),
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}

type UpdateTeamVariables = { teamId: number; request: UpdateTeamRequest };

// 팀 정보 수정 (팀장). 받은 팀 상세로 바로 바꾸고, 팀 이름과 정보가 보이는 곳을 다시 받아요
// 팀원 목록은 팀장 역할이 바뀌었을 수 있어서 함께 다시 받아요
export function useUpdateTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, request }: UpdateTeamVariables) => updateTeam(teamId, request),
    onSuccess: (detail) => {
      queryClient.setQueryData(teamKeys.detail(detail.teamId), detail);
      void queryClient.invalidateQueries({ queryKey: teamKeys.members(detail.teamId) });
      void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.scraps() });
    },
  });
}

// 팀 삭제 (팀장). 이 팀이 보이는 목록과 내 팀 수(내 프로필)를 다시 받아요
// 팀 상세와 팀원은 삭제하자마자 떠날 화면이라 바로 받지 않고 (받으면 404예요) 오래된 값으로만 표시해요
export function useDeleteTeam() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTeam,
    onSuccess: (_data, teamId) => {
      void queryClient.invalidateQueries({
        queryKey: teamKeys.detail(teamId),
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({
        queryKey: teamKeys.members(teamId),
        refetchType: 'none',
      });
      void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.scraps() });
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}

/** 다른 곳에서 먼저 처리돼 서버가 거절한 요청이에요. 화면의 목록이 오래됐다는 뜻이에요. */
function isOutdatedRequest(error: unknown) {
  const status = getApiErrorStatus(error);
  return status === 404 || status === 409;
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
    onError: (error) => {
      if (!isOutdatedRequest(error)) return;
      // 팀장이 먼저 수락했거나 거절했어요. 지원 중 카드를 지우고 바뀐 팀 목록을 받아와요.
      void queryClient.invalidateQueries({ queryKey: teamKeys.myApplications() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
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
    onSuccess: (_data, { teamId, applicationId, decision }) => {
      void setTeamRequestStatus(
        queryClient,
        { kind: 'application', id: applicationId },
        decision === 'approve' ? 'APPROVED' : 'REJECTED',
      );
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      if (decision === 'approve') {
        void queryClient.invalidateQueries({ queryKey: teamKeys.members(teamId) });
        void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
        // 공모전 상세와 모집 중인 팀 목록의 인원 수도 바뀌어요
        void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
      }
    },
    onError: (error) => {
      // 지원자 목록은 지원자 창을 닫을 때 새로 받아요. 여기서는 새 지원자 수만 맞춰요.
      if (isOutdatedRequest(error))
        void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
    },
  });
}

// 나에게 온 팀 합류 제안 (팀 상세에서 대기 중인 제안이 있는지 볼 때 써요)
export function useMyInvitations({ enabled = true }: QueryOptions = {}) {
  return useQuery({
    queryKey: teamKeys.myInvitations(),
    queryFn: ({ signal }) => getMyInvitations(signal),
    enabled,
  });
}

type DecideInvitationVariables = {
  teamId: number;
  invitationId: number;
  decision: 'accept' | 'reject';
};

// 팀 합류 제안 수락 / 거절
export function useDecideInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, invitationId, decision }: DecideInvitationVariables) =>
      decision === 'accept'
        ? acceptInvitation(teamId, invitationId)
        : rejectInvitation(teamId, invitationId),
    onSuccess: (_data, { teamId, invitationId, decision }) => {
      void setTeamRequestStatus(
        queryClient,
        { kind: 'invitation', id: invitationId },
        decision === 'accept' ? 'APPROVED' : 'REJECTED',
      );
      void queryClient.invalidateQueries({ queryKey: teamKeys.myInvitations() });
      if (decision === 'accept') {
        // 초대 링크로 합류할 때와 같아요. 내 팀, 팀원, 팀 상세, 공모전 팀 목록의 인원 수,
        // 같은 팀에 넣어 둔 지원서의 '지원 중' 표시가 바뀌어요
        void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
        void queryClient.invalidateQueries({ queryKey: teamKeys.members(teamId) });
        void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
        void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
        void queryClient.invalidateQueries({ queryKey: teamKeys.myApplications() });
        // 마이페이지의 협업 횟수도 하나 늘어요
        void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
      }
    },
    onError: (error) => {
      // 이미 처리했거나 취소된 제안이에요. 받은 제안 목록이 오래됐으니 다시 받아요
      if (isOutdatedRequest(error))
        void queryClient.invalidateQueries({ queryKey: teamKeys.myInvitations() });
    },
  });
}

type InviteLinkVariables = { teamId: number; roleCode: string };

export function useCreateTeamInviteLink() {
  return useMutation({
    mutationFn: ({ teamId, roleCode }: InviteLinkVariables) =>
      createTeamInviteLink(teamId, roleCode),
  });
}

type TeamInvitationVariables = { teamId: number; request: CreateTeamInvitationRequest };

export function useCreateTeamInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, request }: TeamInvitationVariables) =>
      createTeamInvitation(teamId, request),
    onError: (error, { teamId }) => {
      // 팀이 없어졌거나 자리가 바뀌었을 수 있어요. 다음에 고를 때 새 목록을 보여줘요
      if (!isOutdatedRequest(error)) return;
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
    },
  });
}

// 초대 미리보기. 링크 상태(만료·사용)는 실패 코드로 오니 다시 시도하지 않아요
export function useTeamInvitePreview(
  teamId: number,
  token: string,
  { enabled = true }: QueryOptions = {},
) {
  return useQuery({
    queryKey: teamKeys.invitePreview(teamId, token),
    queryFn: ({ signal }) => previewTeamInvite(teamId, token, signal),
    enabled,
    retry: false,
    // 들어올 때마다 합류 가능 여부를 새로 확인해요
    staleTime: 0,
    gcTime: 0,
  });
}

type AcceptTeamInviteVariables = { teamId: number; token: string };

export function useAcceptTeamInvite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ teamId, token }: AcceptTeamInviteVariables) => acceptTeamInvite(teamId, token),
    onSuccess: ({ teamId }) => {
      void queryClient.invalidateQueries({ queryKey: teamKeys.mine() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.members(teamId) });
      void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
      // 공모전 팀 목록의 인원 수와, 같은 팀에 넣어 둔 지원서의 '지원 중' 표시도 바뀌어요
      void queryClient.invalidateQueries({ queryKey: teamKeys.competitionLists() });
      void queryClient.invalidateQueries({ queryKey: teamKeys.myApplications() });
      // 마이페이지의 협업 횟수도 하나 늘어요 (팀 만들기와 같아요)
      void queryClient.invalidateQueries({ queryKey: profileKeys.me() });
    },
  });
}

// 마이페이지 스크랩 (팀 탭): 아래로 내리면 다음 페이지를 이어서 받아요
export function useMyTeamScraps({ enabled = true }: QueryOptions = {}) {
  return useInfiniteQuery({
    queryKey: teamKeys.scraps(),
    queryFn: ({ pageParam, signal }) =>
      getMyTeamScraps({ page: pageParam, size: TEAM_SCRAP_PAGE_SIZE }, signal),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.page + 1 : undefined),
    enabled,
  });
}

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useMyApplications, useMyTeams, type MyTeam } from '@/api/team';

import { FOCUS_REFRESH_INTERVAL_MS, MyTeamTab } from '../MyTeamTab';

jest.mock('@/api/profile', () => ({ useAllProfileRoles: jest.fn(), useMyProfile: jest.fn() }));
jest.mock('@/api/team', () => ({
  teamKeys: {
    all: ['team'],
    mine: () => ['team', 'mine'],
    myApplications: () => ['team', 'myApplications'],
  },
  useMyApplications: jest.fn(),
  useMyTeams: jest.fn(),
}));
// 탭에 다시 들어온 것처럼 포커스 콜백을 직접 불러요
let focusCallback: (() => void) | undefined;
jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void) => {
    focusCallback = callback;
    const { useEffect } = jest.requireActual<typeof import('react')>('react');
    useEffect(() => callback(), [callback]);
  },
}));
// 고른 팀 상세는 받은 지원서 쿼리 하나만 띄워 둬요 (당겨서 새로고침 때 함께 다시 받는지 보려고)
const mockLoadApplications = jest.fn(async () => []);
jest.mock('../SelectedTeamDetail', () => ({
  SelectedTeamDetail: ({ team }: { team: { name: string; teamId: number } }) => {
    const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
    const { useQuery } =
      jest.requireActual<typeof import('@tanstack/react-query')>('@tanstack/react-query');
    useQuery({
      queryKey: ['team', 'applications', team.teamId],
      queryFn: mockLoadApplications,
      retry: false,
    });
    return <MockText>{`상세: ${team.name}`}</MockText>;
  },
}));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const OPEN = '2999-01-01T00:00:00Z';
const OVER = '2000-01-01T00:00:00Z';

const team = (
  teamId: number,
  competitionId: number,
  name: string,
  competitionApplicationEndAt: string | null = OPEN,
): MyTeam => ({
  teamId,
  competitionId,
  leaderUserId: 1,
  name,
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  myRole: 'MEMBER',
  myRoleCode: 'BACKEND_DEVELOPER',
  competitionTitle: `공모전 ${competitionId}`,
  competitionApplicationEndAt,
  pendingApplicationCount: 0,
});

const refetchMyTeams = jest.fn(async () => ({ isError: false }));
const refetchMyApplications = jest.fn(async () => ({ isError: false }));

function setLists(teams: MyTeam[]) {
  jest
    .mocked(useMyTeams)
    .mockReturnValue({ data: teams, isError: false, refetch: refetchMyTeams } as never);
}

let queryClient = new QueryClient();

const screen = () => (
  <QueryClientProvider client={queryClient}>
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <MyTeamTab onBrowseContests={jest.fn()} onOpenTeam={jest.fn()} />
    </SafeAreaProvider>
  </QueryClientProvider>
);

beforeEach(() => {
  jest.clearAllMocks();
  focusCallback = undefined;
  queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  jest
    .mocked(useMyApplications)
    .mockReturnValue({ data: [], isError: false, refetch: refetchMyApplications } as never);
  jest.mocked(useAllProfileRoles).mockReturnValue({
    data: { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] },
    isError: false,
    refetch: jest.fn(),
  });
  jest.mocked(useMyProfile).mockReturnValue({ data: undefined } as never);
});

describe('MyTeamTab', () => {
  it('tells when the picked team cannot be refreshed by pulling', async () => {
    setLists([team(1, 10, '진행팀')]);
    const view = await render(screen());
    await waitFor(() => expect(mockLoadApplications).toHaveBeenCalledTimes(1));

    mockLoadApplications.mockRejectedValueOnce(new Error('server'));
    const refreshControl = view.getByTestId('my-team-scroll').props.refreshControl;
    await act(async () => {
      refreshControl.props.onRefresh();
    });

    expect(mockLoadApplications).toHaveBeenCalledTimes(2);
    expect(await view.findByText('새로고침하지 못했어요.')).toBeTruthy();
  });

  it('refetches my teams and applications when the tab is focused again', async () => {
    setLists([team(1, 10, '진행팀')]);
    await render(screen());

    // 처음 열릴 때는 쿼리가 이미 받고 있어서 다시 받지 않아요
    expect(refetchMyTeams).not.toHaveBeenCalled();
    expect(refetchMyApplications).not.toHaveBeenCalled();

    await act(async () => {
      focusCallback?.();
    });

    expect(refetchMyTeams).toHaveBeenCalledTimes(1);
    expect(refetchMyApplications).toHaveBeenCalledTimes(1);
  });

  it('skips refetching on focus when both lists were fetched less than 30 seconds ago', async () => {
    setLists([team(1, 10, '진행팀')]);
    await render(screen());

    // 내 팀은 방금, 내 지원은 30초 전보다 조금 덜 됐을 때 받았어요
    const now = Date.now();
    queryClient.setQueryData(['team', 'mine'], [], { updatedAt: now });
    queryClient.setQueryData(['team', 'myApplications'], [], {
      updatedAt: now - FOCUS_REFRESH_INTERVAL_MS + 5000,
    });
    await act(async () => {
      focusCallback?.();
    });
    expect(refetchMyTeams).not.toHaveBeenCalled();

    // 둘 중 하나라도 30초가 지났으면 다시 받아요
    queryClient.setQueryData(['team', 'myApplications'], [], {
      updatedAt: now - FOCUS_REFRESH_INTERVAL_MS - 1,
    });
    await act(async () => {
      focusCallback?.();
    });
    expect(refetchMyTeams).toHaveBeenCalledTimes(1);
    expect(refetchMyApplications).toHaveBeenCalledTimes(1);
  });

  it('hides teams of finished competitions without fetching each competition', async () => {
    setLists([team(1, 10, '진행팀'), team(2, 20, '지난팀', OVER), team(3, 30, '상시팀', null)]);
    const view = await render(screen());

    expect(view.getByText('상세: 진행팀')).toBeTruthy();
    expect(view.getByText('상시팀')).toBeTruthy();
    expect(view.queryByText('지난팀')).toBeNull();
  });

  it('hides a team once its deadline passes while the tab stays open', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-29T09:00:00Z'));
    try {
      setLists([team(1, 10, '진행팀'), team(2, 20, '곧마감팀', '2026-12-29T09:00:30Z')]);
      const view = await render(screen());
      expect(view.getByText('곧마감팀')).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(60 * 1000);
      });

      expect(view.queryByText('곧마감팀')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });
});

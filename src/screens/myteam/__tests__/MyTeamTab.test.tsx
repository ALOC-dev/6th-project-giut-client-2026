import { act, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useCompetitionSchedules, type CompetitionSchedule } from '@/api';
import { useAllProfileRoles, useMyProfile } from '@/api/profile';
import { useMyApplications, useMyTeams, type MyTeam } from '@/api/team';

import { MyTeamTab } from '../MyTeamTab';

jest.mock('@/api', () => ({ useCompetitionSchedules: jest.fn() }));
jest.mock('@/api/profile', () => ({ useAllProfileRoles: jest.fn(), useMyProfile: jest.fn() }));
jest.mock('@/api/team', () => ({ useMyApplications: jest.fn(), useMyTeams: jest.fn() }));
jest.mock('../SelectedTeamDetail', () => ({
  SelectedTeamDetail: ({ team }: { team: { name: string } }) => {
    const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
    return <MockText>{`상세: ${team.name}`}</MockText>;
  },
}));
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const team = (teamId: number, competitionId: number, name: string): MyTeam => ({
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
  pendingApplicationCount: 0,
});

const OPEN = { found: true as const, applicationEndAt: '2999-01-01T00:00:00Z' };
const OVER = { found: true as const, applicationEndAt: '2000-01-01T00:00:00Z' };

function setLists(teams: MyTeam[]) {
  jest.mocked(useMyTeams).mockReturnValue({ data: teams, isError: false } as never);
}

type ScheduleWithoutId = { found: true; applicationEndAt: string | null } | { found: false };

function setSchedules(entries: [number, ScheduleWithoutId][], settled: boolean) {
  const schedules = new Map<number, CompetitionSchedule>(
    entries.map(([competitionId, schedule]) => [
      competitionId,
      schedule.found
        ? { competitionId, deadline: null, title: '', ...schedule }
        : { competitionId, ...schedule },
    ]),
  );
  jest.mocked(useCompetitionSchedules).mockReturnValue({ schedules, settled });
}

const screen = () => (
  <SafeAreaProvider initialMetrics={SAFE_AREA}>
    <MyTeamTab onBrowseContests={jest.fn()} onOpenTeam={jest.fn()} />
  </SafeAreaProvider>
);

beforeEach(() => {
  jest.mocked(useMyApplications).mockReturnValue({ data: [], isError: false } as never);
  jest.mocked(useAllProfileRoles).mockReturnValue({
    data: { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] },
    isError: false,
    refetch: jest.fn(),
  });
  jest.mocked(useMyProfile).mockReturnValue({ data: undefined } as never);
});

describe('MyTeamTab', () => {
  it('waits for the deadlines on the first load, then hides finished competitions', async () => {
    setLists([team(1, 10, '진행팀'), team(2, 20, '지난팀')]);
    setSchedules([], false);
    const view = await render(screen());
    expect(view.getByLabelText('내 팀 불러오는 중')).toBeTruthy();

    setSchedules(
      [
        [10, OPEN],
        [20, OVER],
      ],
      true,
    );
    await view.rerender(screen());
    expect(view.getByText('상세: 진행팀')).toBeTruthy();
    expect(view.queryByText('지난팀')).toBeNull();
  });

  it('keeps the screen while the deadline of a new competition is loading', async () => {
    setLists([team(1, 10, '진행팀')]);
    setSchedules([[10, OPEN]], true);
    const view = await render(screen());

    // 다른 공모전 팀에 합류해서 마감일을 새로 받는 중이에요
    setLists([team(1, 10, '진행팀'), team(3, 30, '새팀')]);
    setSchedules([[10, OPEN]], false);
    await view.rerender(screen());

    expect(view.queryByLabelText('내 팀 불러오는 중')).toBeNull();
    expect(view.getByText('상세: 진행팀')).toBeTruthy();
    expect(view.getByText('새팀')).toBeTruthy();
  });

  it('hides a team once its deadline passes while the tab stays open', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-29T09:00:00Z'));
    try {
      setLists([team(1, 10, '진행팀'), team(2, 20, '곧마감팀')]);
      setSchedules(
        [
          [10, OPEN],
          [20, { found: true as const, applicationEndAt: '2026-12-29T09:00:30Z' }],
        ],
        true,
      );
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

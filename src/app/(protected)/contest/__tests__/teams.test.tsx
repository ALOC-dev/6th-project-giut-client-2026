import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { CompetitionTeamPage, TeamSummary } from '@/api/team';

import RecruitingTeamsRoute from '../[id]/teams';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const mockPush = jest.fn();
let mockParams: { id?: string; title?: string } = { id: '3', title: '기웃 해커톤' };
jest.mock('expo-router', () => ({
  router: { push: (href: unknown) => mockPush(href), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => mockParams,
}));

const summaryOf = (teamId: number, overrides: Partial<TeamSummary> = {}): TeamSummary => ({
  teamId,
  competitionId: 3,
  leaderUserId: 50 + teamId,
  name: `팀 ${teamId}`,
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
  ...overrides,
});

const pageOf = (page: number, summaries: TeamSummary[]): CompetitionTeamPage => ({
  page,
  hasNext: true,
  totalElements: 12,
  teams: summaries.map((summary) => ({ summary, detail: null })),
});

type PagesState = {
  data: { pages: CompetitionTeamPage[] } | undefined;
  isError: boolean;
  refetch: jest.Mock;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: jest.Mock;
};

const pagesOf = (overrides: Partial<PagesState> = {}): PagesState => ({
  data: {
    pages: [
      pageOf(0, [summaryOf(1), summaryOf(2, { leaderUserId: 7 })]),
      // 새 팀이 생겨서 2번 팀이 다음 페이지에 또 온 경우
      pageOf(1, [summaryOf(2, { leaderUserId: 7 }), summaryOf(3, { scrapped: true })]),
    ],
  },
  isError: false,
  refetch: jest.fn(),
  hasNextPage: true,
  isFetchingNextPage: false,
  isFetchNextPageError: false,
  fetchNextPage: jest.fn(),
  ...overrides,
});

let mockPages = pagesOf();
const mockUsePages = jest.fn((_competitionId: number) => mockPages);
const mockSetScrap = jest.fn<Promise<boolean>, [unknown]>();
let mockMyApplications: { teamId: number; status: string }[] | undefined = [];
jest.mock('@/api/team', () => ({
  useCompetitionTeamPages: (competitionId: number) => mockUsePages(competitionId),
  useSetTeamScrap: () => ({ mutateAsync: mockSetScrap }),
  useMyApplications: () => ({ data: mockMyApplications }),
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({ data: undefined, isError: true }),
  // 2번 팀의 팀장이에요
  useMyProfile: () => ({ data: { profile: { userId: 7 } } }),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const screen = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <RecruitingTeamsRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockPages = pagesOf();
  mockParams = { id: '3', title: '기웃 해커톤' };
  mockMyApplications = [];
});

describe('RecruitingTeamsRoute', () => {
  it('shows the passed contest title, the server count, and each team once', async () => {
    const { getByText, getAllByText } = await screen();

    expect(getByText('기웃 해커톤')).toBeTruthy();
    expect(getByText(' 12팀')).toBeTruthy();
    expect(getByText('팀 1')).toBeTruthy();
    expect(getAllByText('팀 2')).toHaveLength(1);
    expect(getByText('팀 3')).toBeTruthy();
  });

  it('loads the next page at the end of the list', async () => {
    const { getByTestId } = await screen();

    await fireEvent(getByTestId('recruiting-team-list'), 'endReached');

    expect(mockPages.fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it('opens the team, its application, and team creation', async () => {
    const { getByText, getByLabelText } = await screen();

    await fireEvent.press(getByText('팀 1'));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: '/team/[id]', params: { id: '1' } });

    await fireEvent.press(getByLabelText('팀 1 지원하기'));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/team/[id]/apply',
      params: { id: '1' },
    });

    await fireEvent.press(getByLabelText('팀 구성하기'));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/team/create',
      params: { contestId: '3' },
    });
  });

  it('marks a team I applied to and does not open the application again', async () => {
    mockMyApplications = [
      { teamId: 1, status: 'PENDING' },
      { teamId: 3, status: 'REJECTED' },
    ];
    const { getByLabelText, queryByLabelText } = await screen();

    expect(queryByLabelText('팀 1 지원하기')).toBeNull();
    const applied = getByLabelText('팀 1 지원 완료');
    expect(applied.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(applied);
    expect(mockPush).not.toHaveBeenCalledWith({
      pathname: '/team/[id]/apply',
      params: { id: '1' },
    });

    // 거절된 지원은 다시 지원할 수 있어요
    expect(getByLabelText('팀 3 지원하기')).toBeTruthy();
  });

  it('does not let a leader apply to their own team', async () => {
    const { getByLabelText, findByText } = await screen();

    await fireEvent.press(getByLabelText('팀 2 지원하기'));

    expect(await findByText('내가 만든 팀에는 지원할 수 없어요.')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('saves a team once per request and tells when it fails', async () => {
    let fail!: (error: Error) => void;
    mockSetScrap.mockReturnValue(new Promise((_done, reject) => (fail = reject)));
    const { getByLabelText, findByText } = await screen();

    await fireEvent.press(getByLabelText('팀 3 저장 취소'));
    await fireEvent.press(getByLabelText('팀 3 저장 취소'));
    expect(mockSetScrap).toHaveBeenCalledTimes(1);
    expect(mockSetScrap).toHaveBeenCalledWith({ competitionId: 3, teamId: 3, scrapped: false });

    await act(async () => fail(new Error('server')));
    expect(await findByText('팀 저장을 해제하지 못했어요.')).toBeTruthy();
  });

  it('lets the user retry when the first page fails', async () => {
    mockPages = pagesOf({ data: undefined, isError: true });
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText('모집 중인 팀 다시 불러오기'));

    expect(mockPages.refetch).toHaveBeenCalledTimes(1);
  });

  it.each(['abc', '0'])(
    'shows the not found screen for a bad contest id (%s) without asking the server',
    async (id) => {
      mockParams = { id };

      const { getByText } = await screen();

      expect(getByText('존재하지 않는 공모전이에요.')).toBeTruthy();
      expect(mockUsePages).not.toHaveBeenCalled();
    },
  );
});

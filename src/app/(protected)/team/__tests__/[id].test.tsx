import { AxiosError, AxiosHeaders } from 'axios';
import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { CompetitionSchedule } from '@/api';
import type { TeamDetail, TeamMember } from '@/api/team';

import TeamDetailRoute from '../[id]';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

let mockParams: { id?: string } = { id: '7' };
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: (href: unknown) => mockPush(href), back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => mockParams,
}));

type QueryState<T> = {
  data: T | undefined;
  error: unknown;
  isError: boolean;
  refetch: jest.Mock;
};

const query = <T,>(data: T | undefined, error: unknown = null): QueryState<T> => ({
  data,
  error,
  isError: error !== null,
  refetch: jest.fn(),
});

const detailOf = (overrides: Partial<TeamDetail> = {}): TeamDetail => ({
  teamId: 7,
  competitionId: 3,
  leaderUserId: 1,
  name: '기웃팀',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
  description: '함께 만들어요',
  weeklyMeetingCount: 2,
  meetingPlace: 'ANYWHERE',
  recruitments: [],
  applicationQuestions: [],
  leaderRoleCode: null,
  collaborationTools: [],
  ...overrides,
});

const memberOf = (overrides: Partial<TeamMember>): TeamMember => ({
  teamMemberId: 1,
  userId: 1,
  nickname: '김민재',
  role: 'LEADER',
  roleCode: null,
  roleName: '백엔드',
  primaryRole: 'DEVELOPMENT',
  primaryRoleName: '개발',
  status: 'ACTIVE',
  joinedAt: '2026-12-01T00:00:00Z',
  ...overrides,
});

const MEMBERS = [
  memberOf({}),
  memberOf({ teamMemberId: 2, userId: 2, nickname: '이서연', role: 'MEMBER', roleName: '디자인' }),
];

const FOUND: CompetitionSchedule = {
  competitionId: 3,
  found: true,
  applicationEndAt: '2099-01-01T14:59:59Z',
  deadline: '2099-01-01',
  title: '기웃 해커톤',
};

const notFound = () =>
  new AxiosError('not found', '404', undefined, undefined, {
    status: 404,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

let mockDetail = query(detailOf());
let mockMembers = query(MEMBERS);
type Schedules = { schedules: Map<number, CompetitionSchedule>; settled: boolean };
let mockSchedules: Schedules = { schedules: new Map([[3, FOUND]]), settled: true };
const mockUseSchedules = jest.fn((_ids: number[]) => mockSchedules);
const mockInvalidate = jest.fn();

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
jest.mock('@/api', () => ({
  competitionKeys: { schedule: (id: number) => ['competitions', 'schedule', id] },
  useCompetitionSchedules: (ids: number[]) => mockUseSchedules(ids),
}));
jest.mock('@/api/team', () => ({
  useTeamDetail: () => mockDetail,
  useTeamMembers: () => mockMembers,
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({ data: undefined, isError: true }),
  useMyProfile: () => ({ data: { profile: { userId: 2 } } }),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const screen = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <TeamDetailRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: '7' };
  mockDetail = query(detailOf());
  mockMembers = query(MEMBERS);
  mockSchedules = { schedules: new Map([[3, FOUND]]), settled: true };
});

describe('TeamDetailRoute', () => {
  it('shows the team from the server with its contest title and real members', async () => {
    const { getByText, queryByText } = await screen();

    expect(getByText('기웃팀')).toBeTruthy();
    expect(getByText('기웃 해커톤')).toBeTruthy();
    expect(getByText('김민재')).toBeTruthy();
    expect(getByText('이서연')).toBeTruthy();
    expect(getByText('함께 만들어요')).toBeTruthy();
    expect(queryByText('모집이 마감된 팀이에요')).toBeNull();
    // 공모전 상세는 팀의 공모전 하나만 받아요
    expect(mockUseSchedules).toHaveBeenLastCalledWith([3]);
  });

  it('opens the contest when its title is pressed', async () => {
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText('기웃 해커톤 공모전 보기'));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/contest/[id]', params: { id: '3' } });
  });

  it('marks a closed team by its status', async () => {
    mockDetail = query(detailOf({ status: 'CLOSED' }));

    const { getByText } = await screen();

    expect(getByText('모집이 마감된 팀이에요')).toBeTruthy();
  });

  it('still shows a team whose contest was deleted', async () => {
    mockSchedules = {
      schedules: new Map<number, CompetitionSchedule>([[3, { competitionId: 3, found: false }]]),
      settled: true,
    };

    const { getByText, getByLabelText, queryByRole } = await screen();

    expect(getByText('기웃팀')).toBeTruthy();
    expect(getByText('삭제된 공모전이에요')).toBeTruthy();
    expect(getByText('-')).toBeTruthy();
    expect(getByLabelText('공모전 마감 정보 없음')).toBeTruthy();
    // 지워진 공모전으로는 갈 수 없어요
    expect(queryByRole('link')).toBeNull();
  });

  it.each([
    ['a missing team', () => (mockDetail = query<TeamDetail>(undefined, notFound()))],
    // 삭제된 공모전의 팀은 팀원이 아니면 404예요
    [
      'a team hidden from non-members',
      () => (mockMembers = query<TeamMember[]>(undefined, notFound())),
    ],
    ['a bad id', () => (mockParams = { id: 'abc' })],
  ])('shows the not found screen for %s', async (_case, arrange) => {
    arrange();

    const { getByText } = await screen();

    expect(getByText('존재하지 않는 팀이에요.')).toBeTruthy();
  });

  it('waits until the team, members and contest have all arrived', async () => {
    mockSchedules = { schedules: new Map(), settled: false };

    const { getByLabelText, queryByText } = await screen();

    expect(getByLabelText('팀 정보를 불러오는 중')).toBeTruthy();
    expect(queryByText('기웃팀')).toBeNull();
  });

  it('retries only what failed', async () => {
    mockMembers = query<TeamMember[]>(undefined, new Error('network'));
    mockSchedules = { schedules: new Map(), settled: true };

    const { getByText, getByLabelText } = await screen();

    expect(getByText('팀 정보를 불러오지 못했어요')).toBeTruthy();
    await fireEvent.press(getByLabelText('다시 불러오기'));
    expect(mockMembers.refetch).toHaveBeenCalledTimes(1);
    expect(mockDetail.refetch).not.toHaveBeenCalled();
    expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['competitions', 'schedule', 3] });
  });
});

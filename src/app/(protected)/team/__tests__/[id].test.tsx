import { AxiosError, AxiosHeaders } from 'axios';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { CompetitionSchedule } from '@/api';
import type { TeamDetail, TeamMember } from '@/api/team';

import TeamDetailRoute from '../[id]';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

let mockParams: { id?: string } = { id: '7' };
// 1: 팀장, 2: 팀원, 99: 팀과 상관없는 사람
let mockMyUserId = 99;
const mockPush = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (href: unknown) => mockPush(href),
    back: () => mockBack(),
    replace: jest.fn(),
    canGoBack: () => true,
  },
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
type MutateOptions = { onSuccess?: () => void; onError?: () => void };
const mutation = () => ({ mutate: jest.fn<void, [number, MutateOptions]>(), isPending: false });
let mockClose = mutation();
let mockLeave = mutation();
const mockSetScrap = jest.fn<Promise<boolean>, [unknown]>();
let mockMyApplications: { data: { teamId: number; status: string }[] | undefined } = {
  data: [],
};
jest.mock('@/api/team', () => ({
  useTeamDetail: () => mockDetail,
  useTeamMembers: () => mockMembers,
  useCloseTeam: () => mockClose,
  useLeaveTeam: () => mockLeave,
  useSetTeamScrap: () => ({ mutateAsync: mockSetScrap }),
  useMyApplications: () => mockMyApplications,
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({ data: undefined, isError: true }),
  useMyProfile: () => ({ data: { profile: { userId: mockMyUserId } }, isPending: false }),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

// 확인 창에서 고른 버튼을 눌러요
function pressAlertButton(text: string) {
  const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] as AlertButton[];
  buttons.find((button) => button.text === text)?.onPress?.();
}

jest.spyOn(Alert, 'alert').mockImplementation(() => {});

const screen = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <TeamDetailRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: '7' };
  mockMyUserId = 99;
  mockClose = mutation();
  mockLeave = mutation();
  mockDetail = query(detailOf());
  mockMembers = query(MEMBERS);
  mockSchedules = { schedules: new Map([[3, FOUND]]), settled: true };
  mockMyApplications = { data: [] };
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

  describe('bottom buttons', () => {
    it('lets others ask and apply, and stops applying once closed', async () => {
      const { getByLabelText, queryByLabelText, rerender } = await screen();

      expect(getByLabelText('문의하기')).toBeTruthy();
      expect(queryByLabelText('팀 탈퇴하기')).toBeNull();
      expect(queryByLabelText('모집 마감하기')).toBeNull();
      await fireEvent.press(getByLabelText('지원하기'));
      expect(mockPush).toHaveBeenCalledWith({ pathname: '/team/[id]/apply', params: { id: '7' } });

      mockDetail = query(detailOf({ status: 'CLOSED' }));
      await rerender(
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
          <TeamDetailRoute />
        </SafeAreaProvider>,
      );
      expect(getByLabelText('모집 마감').props.accessibilityState).toMatchObject({
        disabled: true,
      });
    });

    it('stops applying again while my application to this team is waiting', async () => {
      mockMyApplications = {
        data: [
          { teamId: 7, status: 'PENDING' },
          { teamId: 8, status: 'PENDING' },
        ],
      };
      const { getByLabelText, queryByLabelText } = await screen();

      expect(queryByLabelText('지원하기')).toBeNull();
      expect(getByLabelText('지원 완료').props.accessibilityState).toMatchObject({
        disabled: true,
      });
    });

    it('lets me apply again after my application was rejected or canceled', async () => {
      mockMyApplications = {
        data: [
          { teamId: 7, status: 'REJECTED' },
          { teamId: 7, status: 'CANCELED' },
        ],
      };
      const { getByLabelText } = await screen();

      expect(getByLabelText('지원하기').props.accessibilityState).toMatchObject({
        disabled: false,
      });
    });

    it('lets the leader close recruiting after confirming', async () => {
      mockMyUserId = 1;
      const { getByLabelText, queryByLabelText } = await screen();

      expect(getByLabelText('팀 정보 수정하기')).toBeTruthy();
      expect(queryByLabelText('지원하기')).toBeNull();
      await fireEvent.press(getByLabelText('모집 마감하기'));
      expect(Alert.alert).toHaveBeenCalledWith(
        '모집을 마감할까요?',
        '마감하면 다시 모집할 수 없고, 새 지원도 받을 수 없어요.',
        expect.any(Array),
      );
      // 취소하면 아무것도 보내지 않아요
      pressAlertButton('취소');
      expect(mockClose.mutate).not.toHaveBeenCalled();

      await fireEvent.press(getByLabelText('모집 마감하기'));
      pressAlertButton('마감하기');
      expect(mockClose.mutate).toHaveBeenCalledWith(7, expect.anything());
    });

    it('tells the leader when closing fails', async () => {
      mockMyUserId = 1;
      mockClose.mutate.mockImplementation((_id, options) => options.onError?.());
      const { getByLabelText, findByText } = await screen();

      await fireEvent.press(getByLabelText('모집 마감하기'));
      pressAlertButton('마감하기');

      expect(await findByText('모집을 마감하지 못했어요.')).toBeTruthy();
    });

    it('shows a closed team to its leader without the close button', async () => {
      mockMyUserId = 1;
      mockDetail = query(detailOf({ status: 'CLOSED' }));
      const { getByLabelText } = await screen();

      expect(getByLabelText('모집 마감됨').props.accessibilityState).toMatchObject({
        disabled: true,
      });
      await fireEvent.press(getByLabelText('모집 마감됨'));
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('lets a member leave after confirming and goes back', async () => {
      mockMyUserId = 2;
      mockLeave.mutate.mockImplementation((_id, options) => options.onSuccess?.());
      const { getByLabelText, queryByLabelText } = await screen();

      expect(getByLabelText('팀장에게 문의')).toBeTruthy();
      expect(queryByLabelText('지원하기')).toBeNull();
      await fireEvent.press(getByLabelText('팀 탈퇴하기'));
      expect(Alert.alert).toHaveBeenCalledWith(
        '팀에서 탈퇴할까요?',
        '탈퇴하면 이 팀의 팀원 목록에서 빠져요.',
        expect.any(Array),
      );
      pressAlertButton('탈퇴하기');

      expect(mockLeave.mutate).toHaveBeenCalledWith(7, expect.anything());
      expect(mockBack).toHaveBeenCalledTimes(1);
    });

    it('stays and tells the member when leaving fails', async () => {
      mockMyUserId = 2;
      mockLeave.mutate.mockImplementation((_id, options) => options.onError?.());
      const { getByLabelText, findByText } = await screen();

      await fireEvent.press(getByLabelText('팀 탈퇴하기'));
      pressAlertButton('탈퇴하기');

      expect(await findByText('팀에서 탈퇴하지 못했어요.')).toBeTruthy();
      expect(mockBack).not.toHaveBeenCalled();
    });

    it('does not treat someone who already left as a member', async () => {
      mockMyUserId = 2;
      mockMembers = query([MEMBERS[0], { ...MEMBERS[1], status: 'LEFT' as const }]);
      const { getByLabelText, queryByLabelText } = await screen();

      expect(getByLabelText('지원하기')).toBeTruthy();
      expect(queryByLabelText('팀 탈퇴하기')).toBeNull();
    });
  });

  it('opens the edit screen for the leader', async () => {
    mockMyUserId = 1;
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText('팀 정보 수정하기'));

    expect(mockPush).toHaveBeenCalledWith({ pathname: '/team/[id]/edit', params: { id: '7' } });
  });

  it.each([
    [2, '팀장에게 문의'],
    [99, '문의하기'],
  ])('tells that %s is not ready yet', async (userId, label) => {
    mockMyUserId = userId;
    const { getByLabelText, findByText } = await screen();

    await fireEvent.press(getByLabelText(label));

    expect(await findByText('준비 중인 기능이에요.')).toBeTruthy();
  });

  describe('bookmark', () => {
    it('shows the saved state from the server and sends the next one', async () => {
      mockSetScrap.mockResolvedValue(false);
      mockDetail = query(detailOf({ scrapped: true }));
      const { getByLabelText } = await screen();

      await fireEvent.press(getByLabelText('저장 취소'));

      expect(mockSetScrap).toHaveBeenCalledWith({ competitionId: 3, teamId: 7, scrapped: false });
    });

    it('ignores another press until the request finishes', async () => {
      let finish!: (value: boolean) => void;
      mockSetScrap.mockReturnValue(new Promise((done) => (finish = done)));
      const { getByLabelText } = await screen();

      await fireEvent.press(getByLabelText('저장'));
      await fireEvent.press(getByLabelText('저장'));
      expect(mockSetScrap).toHaveBeenCalledTimes(1);

      await act(async () => finish(true));
      await fireEvent.press(getByLabelText('저장'));
      expect(mockSetScrap).toHaveBeenCalledTimes(2);
    });

    it('tells when saving fails', async () => {
      mockSetScrap.mockRejectedValue(new Error('server'));
      const { getByLabelText, findByText } = await screen();

      await fireEvent.press(getByLabelText('저장'));

      expect(await findByText('팀을 저장하지 못했어요.')).toBeTruthy();
    });
  });
});

import { AxiosError, AxiosHeaders } from 'axios';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert, type AlertButton } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { CompetitionSchedule } from '@/api';
import type { MyTeamApplication, TeamDetail, TeamMember } from '@/api/team';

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
  useNavigation: () => ({ isFocused: () => mockFocused }),
}));
let mockFocused = true;
const mockCreateRoom = jest.fn<Promise<{ chatRoomId: number }>, [number]>();
jest.mock('@/api/chatApi', () => ({
  createPersonalChatRoom: (userId: number) => mockCreateRoom(userId),
}));
jest.mock('@/screens/chat', () => jest.requireActual('@/screens/chat/chatModel'));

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
let mockInvitations: { data: MyTeamApplication[] | undefined; isPending: boolean } = {
  data: [],
  isPending: false,
};
const mockInvitationsEnabled = jest.fn();
type DecideOptions = {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
  onSettled?: () => void;
};
const mockDecide = jest.fn<void, [unknown, DecideOptions]>();
let mockMyApplications: { data: { teamId: number; status: string }[] | undefined } = {
  data: [],
};
jest.mock('@/api/team', () => ({
  useMyInvitations: ({ enabled }: { enabled: boolean }) => {
    mockInvitationsEnabled(enabled);
    return mockInvitations;
  },
  useDecideInvitation: () => ({ mutate: mockDecide }),
  useTeamDetail: () => mockDetail,
  useTeamMembers: () => mockMembers,
  useCloseTeam: () => mockClose,
  useLeaveTeam: () => mockLeave,
  useSetTeamScrap: () => ({ mutateAsync: mockSetScrap }),
  useMyApplications: () => mockMyApplications,
}));
type Roles = { data: unknown; isError: boolean };
let mockRoles: Roles = { data: undefined, isError: true };
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => mockRoles,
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
  mockFocused = true;
  mockClose = mutation();
  mockLeave = mutation();
  mockDetail = query(detailOf());
  mockMembers = query(MEMBERS);
  mockSchedules = { schedules: new Map([[3, FOUND]]), settled: true };
  mockInvitations = { data: [], isPending: false };
  mockRoles = { data: undefined, isError: true };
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

      expect(getByLabelText('팀장에게 문의하기')).toBeTruthy();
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

      expect(getByLabelText('팀장에게 문의하기')).toBeTruthy();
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
    [2, '팀장에게 문의하기'],
    [99, '팀장에게 문의하기'],
  ])('opens the chat with the leader for user %s', async (userId, label) => {
    mockMyUserId = userId;
    mockCreateRoom.mockResolvedValue({ chatRoomId: 5 });
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText(label));

    expect(mockCreateRoom).toHaveBeenCalledWith(1);
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: '5', name: '김민재', field: '개발', offer: 'false' },
    });
  });

  it('tells when the chat cannot be opened', async () => {
    mockCreateRoom.mockRejectedValue(new Error('server'));
    const { getByLabelText, findByText } = await screen();

    await fireEvent.press(getByLabelText('팀장에게 문의하기'));

    expect(await findByText('채팅방을 열지 못했어요.')).toBeTruthy();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('asks for the chat room once and stays put if I left meanwhile', async () => {
    let finish!: (room: { chatRoomId: number }) => void;
    mockCreateRoom.mockReturnValue(new Promise((done) => (finish = done)));
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText('팀장에게 문의하기'));
    await fireEvent.press(getByLabelText('팀장에게 문의하기'));
    expect(mockCreateRoom).toHaveBeenCalledTimes(1);

    mockFocused = false;
    await act(async () => finish({ chatRoomId: 5 }));
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('has no share button', async () => {
    const { queryByLabelText } = await screen();

    expect(queryByLabelText('공유')).toBeNull();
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

  describe('invitation from this team', () => {
    const invitationOf = (overrides: Partial<MyTeamApplication> = {}) =>
      ({
        applicationId: 5,
        teamId: 7,
        userId: 99,
        roleCode: 'BACKEND_DEVELOPER',
        message: '같이 하고 싶어요!',
        status: 'PENDING',
        ...overrides,
      }) as MyTeamApplication;

    const lastDecide = () => mockDecide.mock.calls.at(-1)!;

    beforeEach(() => {
      mockInvitations = { data: [invitationOf()], isPending: false };
      mockRoles = {
        data: {
          DEVELOPMENT: [{ code: 'BACKEND_DEVELOPER', name: '백엔드' }],
          DESIGN: [],
          PLANNING: [],
          MARKETING: [],
        },
        isError: false,
      };
    });

    it('shows the role and message, with reject and accept below', async () => {
      const { getByText, getByRole, queryByRole } = await screen();

      expect(getByText('합류 제안을 받았어요')).toBeTruthy();
      expect(getByText('제안 분야 · 백엔드')).toBeTruthy();
      expect(getByText('같이 하고 싶어요!')).toBeTruthy();
      mockCreateRoom.mockResolvedValue({ chatRoomId: 5 });
      await fireEvent.press(getByRole('button', { name: '팀장에게 문의하기' }));
      expect(mockCreateRoom).toHaveBeenCalledWith(1);
      expect(getByRole('button', { name: '거절하기' })).toBeTruthy();
      expect(getByRole('button', { name: '수락하기' })).toBeTruthy();
      expect(queryByRole('button', { name: '지원하기' })).toBeNull();
    });

    it.each([
      ['another team', invitationOf({ teamId: 8 })],
      ['an answered invitation', invitationOf({ status: 'REJECTED' })],
    ])('shows the usual buttons for %s', async (_label, invitation) => {
      mockInvitations = { data: [invitation], isPending: false };

      const { getByRole, queryByText } = await screen();

      expect(getByRole('button', { name: '지원하기' })).toBeTruthy();
      expect(queryByText('합류 제안을 받았어요')).toBeNull();
    });

    it.each([
      [1, '팀장'],
      [2, '팀원'],
    ])('does not look for invitations as the %s (%s)', async (userId) => {
      mockMyUserId = userId;

      await screen();

      expect(mockInvitationsEnabled).not.toHaveBeenCalledWith(true);
    });

    it('waits for my invitations before choosing the buttons', async () => {
      mockInvitations = { data: undefined, isPending: true };

      const { getByLabelText } = await screen();

      expect(getByLabelText('팀 정보를 불러오는 중')).toBeTruthy();
    });

    it('accepts right away and switches to the member buttons', async () => {
      const { getByRole, findByText, queryByText } = await screen();

      await fireEvent.press(getByRole('button', { name: '수락하기' }));

      expect(Alert.alert).not.toHaveBeenCalled();
      expect(lastDecide()[0]).toEqual({ teamId: 7, invitationId: 5, decision: 'accept' });
      await act(async () => {
        lastDecide()[1].onSuccess?.();
        lastDecide()[1].onSettled?.();
      });

      expect(await findByText('팀에 합류했어요.')).toBeTruthy();
      expect(getByRole('button', { name: '팀 탈퇴하기' })).toBeTruthy();
      expect(queryByText('합류 제안을 받았어요')).toBeNull();
    });

    it('rejects right away and goes back to the usual buttons', async () => {
      const { getByRole, findByText } = await screen();

      await fireEvent.press(getByRole('button', { name: '거절하기' }));

      expect(lastDecide()[0]).toEqual({ teamId: 7, invitationId: 5, decision: 'reject' });
      await act(async () => {
        lastDecide()[1].onSuccess?.();
        lastDecide()[1].onSettled?.();
      });

      expect(await findByText('제안을 거절했어요.')).toBeTruthy();
      expect(getByRole('button', { name: '지원하기' })).toBeTruthy();
    });

    it('tells when the invitation can no longer be answered and refreshes the team', async () => {
      const { getByRole, findByText } = await screen();

      await fireEvent.press(getByRole('button', { name: '수락하기' }));
      await act(async () => {
        lastDecide()[1].onError?.(
          new AxiosError('conflict', '409', undefined, undefined, {
            status: 409,
            statusText: '',
            data: {},
            headers: {},
            config: { headers: new AxiosHeaders() },
          }),
        );
        lastDecide()[1].onSettled?.();
      });

      expect(await findByText('더 이상 처리할 수 없는 제안이에요.')).toBeTruthy();
      expect(mockDetail.refetch).toHaveBeenCalled();
      expect(mockMembers.refetch).toHaveBeenCalled();
    });

    it('keeps the buttons and tells when answering fails', async () => {
      const { getByRole, findByText } = await screen();

      await fireEvent.press(getByRole('button', { name: '수락하기' }));
      await act(async () => {
        lastDecide()[1].onError?.(new Error('network'));
        lastDecide()[1].onSettled?.();
      });

      expect(await findByText('제안을 수락하지 못했어요.')).toBeTruthy();
      expect(getByRole('button', { name: '수락하기' })).toBeTruthy();
      expect(mockDetail.refetch).not.toHaveBeenCalled();
    });

    it('shows that the chat is opening, and can be pressed again after it fails', async () => {
      let fail!: (error: Error) => void;
      mockCreateRoom.mockReturnValue(new Promise((_done, reject) => (fail = reject)));
      const { getByRole } = await screen();
      const inquiry = () => getByRole('button', { name: '팀장에게 문의하기' });

      await fireEvent.press(inquiry());
      expect(inquiry().props.accessibilityState).toEqual({ disabled: true, busy: true });

      await act(async () => fail(new Error('server')));
      expect(inquiry().props.accessibilityState).toEqual({ disabled: false, busy: false });
    });

    it('ignores another press while answering', async () => {
      const { getByRole } = await screen();

      await fireEvent.press(getByRole('button', { name: '수락하기' }));
      await fireEvent.press(getByRole('button', { name: '거절하기' }));

      expect(mockDecide).toHaveBeenCalledTimes(1);
    });
  });
});

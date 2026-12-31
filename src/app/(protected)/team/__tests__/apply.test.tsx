import { fireEvent, render } from '@testing-library/react-native';

import type { TeamDetail } from '@/api/team';

import TeamApplyRoute from '../[id]/apply';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const mockDismissTo = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), dismissTo: (href: unknown) => mockDismissTo(href) },
  Stack: { Screen: () => null },
  useLocalSearchParams: () => ({ id: '7' }),
}));

const detail: TeamDetail = {
  teamId: 7,
  competitionId: 3,
  leaderUserId: 1,
  name: '기웃팀',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
  description: '',
  weeklyMeetingCount: 1,
  meetingPlace: null,
  recruitments: [
    {
      recruitmentId: 1,
      roleCode: 'BACKEND_DEVELOPER',
      requiredCount: 2,
      filledCount: 0,
    },
  ],
  applicationQuestions: [],
  leaderRoleCode: null,
  collaborationTools: [],
} as unknown as TeamDetail;

type ListQuery<T> = {
  data: T[] | undefined;
  isError: boolean;
  isFetching?: boolean;
  isPaused?: boolean;
};
let mockMyTeams: ListQuery<{ teamId: number }> = { data: [], isError: false };
let mockMyApplications: ListQuery<{ teamId: number; status: string }> = {
  data: [],
  isError: false,
};
const mockApply = jest.fn(async () => {});

jest.mock('@/api/team', () => ({
  useTeamDetail: () => ({ data: detail, error: null, isError: false, refetch: jest.fn() }),
  useApplyTeam: () => ({ mutateAsync: mockApply }),
  useMyTeams: () => mockMyTeams,
  useMyApplications: () => mockMyApplications,
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({
    data: { DEVELOPMENT: [], DESIGN: [], PLANNING: [], MARKETING: [] },
    isError: false,
  }),
  useMyProfile: () => ({ data: { profile: { userId: 99, nickname: '나' } }, isPending: false }),
}));
// 지원서 화면은 제출과 완료 버튼만 남겨요
jest.mock('@/screens/team-apply/TeamApplyScreen', () => ({
  TeamApplyScreen: ({
    onSubmit,
    onDone,
  }: {
    onSubmit: (draft: unknown) => Promise<void>;
    onDone: () => void;
  }) => {
    const { Pressable } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <>
        <Pressable accessibilityLabel="제출" onPress={() => void onSubmit({})} />
        <Pressable accessibilityLabel="완료" onPress={onDone} />
      </>
    );
  },
}));
jest.mock('@/screens/team-apply/applyRequest', () => ({
  ...jest.requireActual('@/screens/team-apply/applyRequest'),
  toApplyTeamRequest: () => ({}),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockMyTeams = { data: [], isError: false };
  mockMyApplications = { data: [], isError: false };
});

describe('TeamApplyRoute', () => {
  it('tells before writing when my application to this team is waiting', async () => {
    mockMyApplications = { data: [{ teamId: 7, status: 'PENDING' }], isError: false };
    const view = await render(<TeamApplyRoute />);

    expect(view.getByText('이미 지원한 팀이에요.')).toBeTruthy();
    expect(view.queryByLabelText('제출')).toBeNull();
  });

  it('tells when I am already in the team', async () => {
    mockMyTeams = { data: [{ teamId: 7 }], isError: false };
    const view = await render(<TeamApplyRoute />);

    expect(view.getByText('이미 참여 중인 팀이에요.')).toBeTruthy();
  });

  it('decides after the saved list is refreshed, not from the old one', async () => {
    // 받아 둔 목록에는 대기 중이지만, 새로 받는 동안 거절됐어요
    mockMyApplications = {
      data: [{ teamId: 7, status: 'PENDING' }],
      isError: false,
      isFetching: true,
    };
    const view = await render(<TeamApplyRoute />);
    expect(view.getByLabelText('팀 지원 준비 중')).toBeTruthy();

    mockMyApplications = { data: [{ teamId: 7, status: 'REJECTED' }], isError: false };
    await view.rerender(<TeamApplyRoute />);

    expect(view.queryByText('이미 지원한 팀이에요.')).toBeNull();
    expect(view.getByLabelText('제출')).toBeTruthy();
  });

  it('opens the form when the lists are paused offline instead of loading forever', async () => {
    // 오프라인이라 요청이 멈췄어요. 받은 적이 없어서 데이터도 오류도 없어요
    mockMyApplications = { data: undefined, isError: false, isPaused: true };
    const view = await render(<TeamApplyRoute />);

    expect(view.queryByLabelText('팀 지원 준비 중')).toBeNull();
    expect(view.getByLabelText('제출')).toBeTruthy();
  });

  it('waits for my teams and applications before opening the form', async () => {
    mockMyApplications = { data: undefined, isError: false };
    const view = await render(<TeamApplyRoute />);

    expect(view.getByLabelText('팀 지원 준비 중')).toBeTruthy();
  });

  it('still opens the form when my applications cannot be loaded', async () => {
    mockMyApplications = { data: undefined, isError: true };
    const view = await render(<TeamApplyRoute />);

    expect(view.getByLabelText('제출')).toBeTruthy();
  });

  it('keeps the form after submitting even though a waiting application appears', async () => {
    const view = await render(<TeamApplyRoute />);
    await fireEvent.press(view.getByLabelText('제출'));
    expect(mockApply).toHaveBeenCalledTimes(1);

    // 제출하면 내 지원 목록을 다시 받아 대기 중 지원이 생겨요
    mockMyApplications = { data: [{ teamId: 7, status: 'PENDING' }], isError: false };
    await view.rerender(<TeamApplyRoute />);

    expect(view.queryByText('이미 지원한 팀이에요.')).toBeNull();
    await fireEvent.press(view.getByLabelText('완료'));
    expect(mockDismissTo).toHaveBeenCalledWith('/team');
  });
});

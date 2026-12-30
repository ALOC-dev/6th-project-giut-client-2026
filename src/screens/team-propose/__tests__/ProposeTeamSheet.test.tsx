import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { MyTeam, TeamDetail } from '@/api/team';

import { ProposeTeamSheet } from '../ProposeTeamSheet';

jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({
    visible,
    children,
    footer,
  }: {
    visible: boolean;
    children: ReactNode;
    footer?: ReactNode;
  }) =>
    visible ? (
      <>
        {children}
        {footer}
      </>
    ) : null,
}));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('@/hooks/useNow', () => ({ useNow: () => new Date('2026-12-30T00:00:00+09:00') }));
jest.mock('@/api', () => ({
  useCompetitionSchedules: () => ({
    schedules: new Map([
      [10, { competitionId: 10, found: true, applicationEndAt: '2027-01-31T00:00:00' }],
      [20, { competitionId: 20, found: true, applicationEndAt: '2026-12-01T00:00:00' }],
    ]),
    settled: true,
  }),
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({
    data: {
      DEVELOPMENT: [{ code: 'BACKEND_DEVELOPER', name: '백엔드 개발자' }],
      DESIGN: [{ code: 'UI_UX_DESIGNER', name: 'UI/UX 디자이너' }],
      PLANNING: [],
      MARKETING: [],
    },
  }),
}));

const team = (overrides: Partial<MyTeam>): MyTeam => ({
  teamId: 1,
  competitionId: 10,
  leaderUserId: 1,
  name: '기웃',
  activityMode: 'ONLINE',
  maxMemberCount: 4,
  currentMemberCount: 1,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00',
  myRole: 'LEADER',
  myRoleCode: null,
  competitionTitle: '공모전',
  pendingApplicationCount: 0,
  ...overrides,
});

let mockTeams: MyTeam[] = [];
const mockSend = jest.fn();
jest.mock('@/api/team', () => ({
  useMyTeams: () => ({ data: mockTeams, isError: false, refetch: jest.fn() }),
  useTeamDetail: (teamId: number) => ({
    data: {
      teamId,
      status: 'RECRUITING',
      recruitments: [
        { recruitmentId: 1, roleCode: 'BACKEND_DEVELOPER', requiredCount: 2, filledCount: 1 },
        { recruitmentId: 2, roleCode: 'UI_UX_DESIGNER', requiredCount: 1, filledCount: 0 },
      ],
    } as Partial<TeamDetail>,
    isError: false,
    refetch: jest.fn(),
  }),
  useCreateTeamInvitation: () => ({ mutate: mockSend, isPending: false }),
}));

const renderSheet = (onSent = jest.fn()) =>
  render(
    <ProposeTeamSheet
      visible
      onClose={jest.fn()}
      inviteeUserId={3}
      nickname="김기웃"
      targetRoleCodes={['UI_UX_DESIGNER']}
      onSent={onSent}
    />,
  );

beforeEach(() => {
  mockSend.mockReset();
  mockTeams = [
    team({ teamId: 1, name: '기웃 팀' }),
    team({ teamId: 2, name: '마감 팀', competitionId: 20 }),
    team({ teamId: 3, name: '참여 팀', myRole: 'MEMBER' }),
  ];
});

describe('ProposeTeamSheet', () => {
  it("only offers open leader teams and picks the target's role", async () => {
    await renderSheet();

    expect(screen.getByText('기웃 팀')).toBeTruthy();
    expect(screen.queryByText('마감 팀')).toBeNull();
    expect(screen.queryByText('참여 팀')).toBeNull();
    expect(screen.getByLabelText('UI/UX 디자이너, 1자리 남음').props.accessibilityState).toEqual(
      expect.objectContaining({ checked: true }),
    );
  });

  it('sends the chosen team, role and message', async () => {
    const onSent = jest.fn();
    mockSend.mockImplementation((_variables, options: { onSuccess: () => void }) =>
      options.onSuccess(),
    );
    await renderSheet(onSent);

    await fireEvent.press(screen.getByLabelText('백엔드 개발자, 1자리 남음'));
    await fireEvent.changeText(screen.getByLabelText('제안 한마디'), '  같이 해요  ');
    await fireEvent.press(screen.getByText('제안 보내기'));

    expect(mockSend).toHaveBeenCalledWith(
      {
        teamId: 1,
        request: { inviteeUserId: 3, roleCode: 'BACKEND_DEVELOPER', message: '같이 해요' },
      },
      expect.anything(),
    );
    expect(onSent).toHaveBeenCalled();
  });

  it('shows why sending failed', async () => {
    mockSend.mockImplementation((_variables, options: { onError: (error: unknown) => void }) =>
      options.onError({ isAxiosError: true, response: { status: 403, data: {} } }),
    );
    await renderSheet();

    await fireEvent.press(screen.getByText('제안 보내기'));

    expect(screen.getByText('이 팀의 팀장만 제안할 수 있어요.')).toBeTruthy();
  });

  it('hides the failure once another team is picked after the list refreshes', async () => {
    mockSend.mockImplementation((_variables, options: { onError: (error: unknown) => void }) =>
      options.onError({ isAxiosError: true, response: { status: 404, data: {} } }),
    );
    const view = await renderSheet();
    await fireEvent.press(screen.getByText('제안 보내기'));
    expect(screen.getByText(/찾을 수 없어요/)).toBeTruthy();

    // 실패한 팀이 목록에서 사라져서 다른 팀이 골라져요
    mockTeams = [team({ teamId: 4, name: '새 팀' })];
    await view.rerender(
      <ProposeTeamSheet
        visible
        onClose={jest.fn()}
        inviteeUserId={3}
        nickname="김기웃"
        targetRoleCodes={['UI_UX_DESIGNER']}
        onSent={jest.fn()}
      />,
    );

    expect(screen.getByText('새 팀')).toBeTruthy();
    expect(screen.queryByText(/찾을 수 없어요/)).toBeNull();
  });

  it('explains when there is no team to propose with', async () => {
    mockTeams = [team({ myRole: 'MEMBER' })];
    await renderSheet();

    expect(screen.getByText('제안할 수 있는 팀이 없어요')).toBeTruthy();
    expect(screen.queryByText('제안 보내기')).toBeNull();
  });
});

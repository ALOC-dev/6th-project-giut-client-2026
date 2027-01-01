import { act, render } from '@testing-library/react-native';

import { getCompetitionDetail, setCompetitionScrap } from '@/api';

import ContestDetailRoute from '../[id]';

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useLocalSearchParams: () => ({ id: '3' }),
}));
jest.mock('@/api', () => ({ getCompetitionDetail: jest.fn(), setCompetitionScrap: jest.fn() }));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => ({ data: undefined, isError: true }),
  useMyProfile: () => ({ data: undefined }),
}));
let mockTeamsEnabled: boolean;
jest.mock('@/api/team', () => ({
  useCompetitionTeams: (_id: number, options: { enabled: boolean }) => {
    mockTeamsEnabled = options.enabled;
    return { data: undefined, isError: false };
  },
  useMyApplications: () => ({ data: [] }),
  useSetTeamScrap: () => ({ mutateAsync: jest.fn() }),
}));
let mockLocked = false;
jest.mock('@/verification', () => ({
  useVerificationStatus: () => (mockLocked ? 'locked' : 'open'),
}));
const mockShowToast = jest.fn();
jest.mock('@/components/ui', () => ({ useToast: () => ({ show: mockShowToast, props: {} }) }));
jest.mock('@/screens/team-apply', () => ({ hasPendingApplication: () => false }));

type ScreenProps = { bookmarked: boolean; scrapCount: number; onToggleBookmark: () => void };
let mockScreen: ScreenProps;
jest.mock('@/screens/contest-detail', () => ({
  ContestDetailLoadingScreen: () => null,
  ContestDetailErrorScreen: () => null,
  ContestNotFoundScreen: () => null,
  toRoleLookup: () => new Map(),
  ContestDetailScreen: (props: ScreenProps) => {
    mockScreen = props;
    return null;
  },
}));

const mockedDetail = jest.mocked(getCompetitionDetail);
const mockedScrap = jest.mocked(setCompetitionScrap);

async function renderWith(scraps: number, scrapped: boolean) {
  mockedDetail.mockResolvedValue({
    contest: { id: '3', scraps, participationType: 'individual' },
    scrapped,
  } as Awaited<ReturnType<typeof getCompetitionDetail>>);
  await render(<ContestDetailRoute />);
}
const shown = () => [mockScreen.bookmarked, mockScreen.scrapCount];

beforeEach(() => jest.clearAllMocks());

it.each([
  [true, false],
  [false, true],
])('학생 인증 전(%s)이면 팀 목록을 받지 않아요', async (locked, enabled) => {
  mockLocked = locked;
  mockedDetail.mockResolvedValue({
    contest: { id: '3', scraps: 1, participationType: 'both' },
    scrapped: false,
  } as Awaited<ReturnType<typeof getCompetitionDetail>>);
  await render(<ContestDetailRoute />);
  mockLocked = false;
  expect(mockTeamsEnabled).toBe(enabled);
});

describe('공모전 상세의 스크랩 수', () => {
  it('누르자마자 하나 늘고, 다시 누르면 줄어요', async () => {
    mockedScrap.mockImplementation(async (_id, scrapped) => scrapped);
    await renderWith(54, false);
    expect(shown()).toEqual([false, 54]);

    await act(async () => mockScreen.onToggleBookmark());
    expect(shown()).toEqual([true, 55]);
    await act(async () => mockScreen.onToggleBookmark());
    expect(shown()).toEqual([false, 54]);
  });

  it('이미 스크랩한 공모전은 내 것이 들어 있는 수에서 줄여요', async () => {
    mockedScrap.mockImplementation(async (_id, scrapped) => scrapped);
    await renderWith(1, true);
    expect(shown()).toEqual([true, 1]);

    await act(async () => mockScreen.onToggleBookmark());
    expect(shown()).toEqual([false, 0]);
  });

  it('서버 응답을 기다리지 않고 바꾸고, 실패하면 수도 되돌려요', async () => {
    let fail!: (error: Error) => void;
    mockedScrap.mockReturnValue(new Promise((_resolve, reject) => (fail = reject)));
    await renderWith(54, false);

    await act(async () => mockScreen.onToggleBookmark());
    expect(shown()).toEqual([true, 55]);

    await act(async () => fail(new Error('network')));
    expect(shown()).toEqual([false, 54]);
    expect(mockShowToast).toHaveBeenCalledWith('스크랩하지 못했어요.');
  });
});

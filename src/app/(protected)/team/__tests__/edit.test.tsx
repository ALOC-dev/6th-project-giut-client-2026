import { AxiosError, AxiosHeaders } from 'axios';
import { fireEvent, render } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { TeamDetail } from '@/api/team';
import type { TeamEditScreen } from '@/screens/team-edit';

import TeamEditRoute from '../[id]/edit';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

let mockParams: { id?: string } = { id: '7' };
const mockBack = jest.fn();
const mockDismiss = jest.fn();
const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    dismiss: (count: number) => mockDismiss(count),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => mockParams,
  Redirect: ({ href }: { href: unknown }) => {
    mockRedirect(href);
    return null;
  },
}));

// 수정 화면 자체는 따로 테스트해요. 여기서는 라우트가 넘기는 값과 동작만 봐요
type EditProps = ComponentProps<typeof TeamEditScreen>;
let mockEditProps: EditProps | undefined;
jest.mock('@/screens/team-edit', () => ({
  TeamEditScreen: (props: EditProps) => {
    mockEditProps = props;
    const { Text: MockText } = jest.requireActual('react-native');
    return <MockText>수정 화면</MockText>;
  },
}));

const TEAM = { teamId: 7, leaderUserId: 1, name: '기웃팀' } as TeamDetail;
const ROLES = {
  DEVELOPMENT: [{ code: 'BACKEND', name: '백엔드' }],
  DESIGN: [],
  PLANNING: [],
  MARKETING: [],
};

type QueryState<T> = { data: T | undefined; error: unknown; isError: boolean; refetch: jest.Mock };
const query = <T,>(data: T | undefined, error: unknown = null): QueryState<T> => ({
  data,
  error,
  isError: error !== null,
  refetch: jest.fn(),
});

const notFound = () =>
  new AxiosError('not found', '404', undefined, undefined, {
    status: 404,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

let mockDetail = query(TEAM);
let mockRoles = query(ROLES);
let mockMyUserId: number | null = 1;
let mockProfile = query({ profile: { userId: 1 } });
const mockUpdate = jest.fn();
const mockDelete = jest.fn();
jest.mock('@/api/team', () => ({
  useTeamDetail: () => mockDetail,
  useUpdateTeam: () => ({ mutateAsync: mockUpdate }),
  useDeleteTeam: () => ({ mutateAsync: mockDelete }),
}));
jest.mock('@/api/profile', () => ({
  useAllProfileRoles: () => mockRoles,
  useMyProfile: () =>
    mockProfile.data
      ? { ...mockProfile, data: { profile: { userId: mockMyUserId } } }
      : mockProfile,
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const screen = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <TeamEditRoute />
    </SafeAreaProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { id: '7' };
  mockDetail = query(TEAM);
  mockRoles = query(ROLES);
  mockMyUserId = 1;
  mockProfile = query({ profile: { userId: 1 } });
  mockEditProps = undefined;
});

describe('TeamEditRoute', () => {
  it('shows the edit screen with the team and the role choices', async () => {
    const { getByText } = await screen();

    expect(getByText('수정 화면')).toBeTruthy();
    expect(mockEditProps?.team).toBe(TEAM);
    expect(mockEditProps?.roleOptions.dev).toEqual([{ code: 'BACKEND', name: '백엔드' }]);
  });

  it('saves and deletes this team, and closes the right screens', async () => {
    await screen();
    const props = mockEditProps!;

    const request = { name: '새 이름' } as Parameters<EditProps['onSave']>[0];
    await props.onSave(request);
    expect(mockUpdate).toHaveBeenCalledWith({ teamId: 7, request });

    await props.onDelete();
    expect(mockDelete).toHaveBeenCalledWith(7);

    props.onClose();
    expect(mockBack).toHaveBeenCalledTimes(1);

    // 지운 팀의 상세로 돌아가지 않게 수정 화면과 팀 상세를 함께 닫아요
    props.onDeleted();
    expect(mockDismiss).toHaveBeenCalledWith(2);
  });

  it('sends someone who is not the leader back to the team', async () => {
    mockMyUserId = 99;

    const { queryByText } = await screen();

    expect(queryByText('수정 화면')).toBeNull();
    expect(mockRedirect).toHaveBeenCalledWith({ pathname: '/team/[id]', params: { id: '7' } });
  });

  it('shows the not found screen for a missing team', async () => {
    mockDetail = query<TeamDetail>(undefined, notFound());
    const { getByText } = await screen();
    expect(getByText('존재하지 않는 팀이에요.')).toBeTruthy();
  });

  it('shows the not found screen for a bad id', async () => {
    mockParams = { id: 'abc' };
    const { getByText } = await screen();
    expect(getByText('존재하지 않는 팀이에요.')).toBeTruthy();
  });

  it('waits while the team is loading', async () => {
    mockDetail = query<TeamDetail>(undefined);
    const { getByLabelText, queryByText } = await screen();
    expect(getByLabelText('팀 정보를 불러오는 중')).toBeTruthy();
    expect(queryByText('수정 화면')).toBeNull();
  });

  it('retries only the request that failed', async () => {
    mockRoles = query<typeof ROLES>(undefined, new Error('network'));
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText('다시 불러오기'));

    expect(mockRoles.refetch).toHaveBeenCalledTimes(1);
    expect(mockDetail.refetch).not.toHaveBeenCalled();
  });

  it('asks to retry instead of leaving when my profile fails to load', async () => {
    mockProfile = query<{ profile: { userId: number } }>(undefined, new Error('network'));
    const { getByLabelText } = await screen();

    await fireEvent.press(getByLabelText('다시 불러오기'));

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(mockProfile.refetch).toHaveBeenCalledTimes(1);
    expect(mockDetail.refetch).not.toHaveBeenCalled();
    expect(mockRoles.refetch).not.toHaveBeenCalled();
  });
});

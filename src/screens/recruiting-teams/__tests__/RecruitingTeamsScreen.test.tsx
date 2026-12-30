import { fireEvent, render } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { Team } from '@/screens/teams';

import { RecruitingTeamsScreen } from '../RecruitingTeamsScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: () => true } }));

const teamOf = (n: number, overrides: Partial<Team> = {}): Team => ({
  id: String(n),
  contestId: '3',
  name: `팀 ${n}`,
  capacity: 4,
  closed: false,
  contestDeadline: '2099-01-01',
  members: [{ id: `${n}-1`, name: '팀장', role: 'dev', position: '백엔드', isLeader: true }],
  recruitingRoles: [{ role: 'design', position: '디자인', count: 1 }],
  description: `팀 ${n} 소개`,
  operationMethod: 'online',
  activityFrequency: '주 1회',
  activityPlace: '상관 없음',
  cooperationTools: [],
  ...overrides,
});

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

type Props = ComponentProps<typeof RecruitingTeamsScreen>;

const baseProps = (): Props => ({
  contestTitle: '기웃 해커톤',
  teamCount: 2,
  teams: [teamOf(1), teamOf(2, { bookmarked: true })],
  isError: false,
  onRetry: jest.fn(),
  hasNextPage: true,
  isFetchingNextPage: false,
  loadMoreError: false,
  onLoadMore: jest.fn(),
  onPressTeam: jest.fn(),
  onToggleBookmark: jest.fn(),
  onPressApply: jest.fn(),
  onCreateTeam: jest.fn(),
});

const screen = (props: Props) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <RecruitingTeamsScreen {...props} />
    </SafeAreaProvider>,
  );

describe('RecruitingTeamsScreen', () => {
  it('shows the contest, the team count, and every team card', async () => {
    const { getByText } = await screen(baseProps());

    expect(getByText('기웃 해커톤')).toBeTruthy();
    expect(getByText(/모집 중인 팀/)).toBeTruthy();
    expect(getByText(' 2팀')).toBeTruthy();
    expect(getByText('팀 1')).toBeTruthy();
    expect(getByText('팀 2')).toBeTruthy();
  });

  it('passes the pressed team to each action', async () => {
    const props = baseProps();
    const { getByText, getByLabelText } = await screen(props);

    await fireEvent.press(getByText('팀 1'));
    expect(props.onPressTeam).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));

    await fireEvent.press(getByLabelText('팀 2 저장 취소'));
    expect(props.onToggleBookmark).toHaveBeenCalledWith(expect.objectContaining({ id: '2' }));

    await fireEvent.press(getByLabelText('팀 1 지원하기'));
    expect(props.onPressApply).toHaveBeenCalledWith(expect.objectContaining({ id: '1' }));

    await fireEvent.press(getByLabelText('팀 구성하기'));
    expect(props.onCreateTeam).toHaveBeenCalledTimes(1);
  });

  it('loads the next page at the end, but not while loading or after a failure', async () => {
    const props = baseProps();
    const { getByTestId, rerender } = await screen(props);

    await fireEvent(getByTestId('recruiting-team-list'), 'endReached');
    expect(props.onLoadMore).toHaveBeenCalledTimes(1);

    for (const state of [
      { isFetchingNextPage: true },
      { loadMoreError: true },
      { hasNextPage: false },
    ]) {
      await rerender(
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
          <RecruitingTeamsScreen {...props} {...state} />
        </SafeAreaProvider>,
      );
      await fireEvent(getByTestId('recruiting-team-list'), 'endReached');
    }
    expect(props.onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('retries the next page from the footer', async () => {
    const props = { ...baseProps(), loadMoreError: true };
    const { getByText, getByLabelText } = await screen(props);

    expect(getByText('더 불러오지 못했어요')).toBeTruthy();
    await fireEvent.press(getByLabelText('모집 중인 팀 더 불러오기'));
    expect(props.onLoadMore).toHaveBeenCalledTimes(1);
  });

  it('shows the title without a count while the first page loads', async () => {
    const { getByLabelText, getByText, queryByText } = await screen({
      ...baseProps(),
      teams: undefined,
      teamCount: undefined,
    });

    expect(getByLabelText('모집 중인 팀 불러오는 중')).toBeTruthy();
    expect(getByText('모집 중인 팀')).toBeTruthy();
    expect(queryByText(/\d+팀/)).toBeNull();
  });

  it('lets the user retry when the first page fails', async () => {
    const props = { ...baseProps(), teams: undefined, teamCount: undefined, isError: true };
    const { getByText, getByLabelText } = await screen(props);

    expect(getByText('모집 중인 팀을 불러오지 못했어요')).toBeTruthy();
    await fireEvent.press(getByLabelText('모집 중인 팀 다시 불러오기'));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('invites the user to make a team when there is none', async () => {
    const { getByText } = await screen({ ...baseProps(), teams: [], teamCount: 0 });

    expect(getByText('아직 모집 중인 팀이 없어요')).toBeTruthy();
  });
});

import { act, fireEvent, render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MyTeamScreen } from '../MyTeamScreen';
import type { Team } from '../types';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const team = (overrides: Partial<Team>): Team => ({
  id: '1',
  teamId: 1,
  kind: 'member',
  role: '팀원',
  name: '팀',
  contest: '공모전',
  filled: 2,
  total: 4,
  recruiting: true,
  ...overrides,
});

const memberTeam = team({ id: '2', teamId: 2, name: '팀원팀' });
const leaderTeam = (newCount?: number) =>
  team({ id: '1', teamId: 1, kind: 'leader', role: '팀장', name: '팀장팀', newCount });

const screen = (
  teams: Team[],
  onRefresh: () => Promise<{ isError: boolean }> = async () => ({ isError: false }),
  focus?: { teamId?: string; key?: string },
) => (
  <SafeAreaProvider initialMetrics={SAFE_AREA}>
    <MyTeamScreen
      teams={teams}
      focusTeamId={focus?.teamId}
      focusKey={focus?.key}
      onBrowseContests={jest.fn()}
      renderDetail={(selected) => <Text>{`상세: ${selected.name}`}</Text>}
      onRefresh={onRefresh}
    />
  </SafeAreaProvider>
);

describe('MyTeamScreen', () => {
  it('keeps showing the picked team after its order changes', async () => {
    // 새 지원자가 있는 팀장 팀이 맨 앞이라 자동으로 골라져요
    const view = await render(screen([memberTeam, leaderTeam(1)]));
    expect(view.getByText('상세: 팀장팀')).toBeTruthy();

    // 지원자를 처리해 새 지원자가 없어지면 순서가 바뀌어도 보던 팀이 남아요
    await view.rerender(screen([memberTeam, leaderTeam(undefined)]));
    expect(view.getByText('상세: 팀장팀')).toBeTruthy();
  });

  it('moves to the first team when the picked team leaves the list', async () => {
    const view = await render(screen([memberTeam, leaderTeam(1)]));

    await view.rerender(screen([memberTeam]));
    expect(view.getByText('상세: 팀원팀')).toBeTruthy();
  });

  it('shows a message when no team matches the filter', async () => {
    const view = await render(screen([memberTeam, leaderTeam(1)]));

    await fireEvent.press(view.getByLabelText('팀 필터, 현재 전체'));
    await fireEvent.press(view.getByText('지원 중인 팀'));

    expect(view.getByText('지원 중인 팀이 없어요')).toBeTruthy();
    expect(view.queryByText('상세: 팀장팀')).toBeNull();
  });

  describe('opening a team from a notification', () => {
    it('opens that team instead of the first one', async () => {
      const view = await render(
        screen([memberTeam, leaderTeam(1)], undefined, { teamId: '2', key: 'a' }),
      );

      expect(view.getByText('상세: 팀원팀')).toBeTruthy();
    });

    it('opens it again each time the notification is pressed', async () => {
      const view = await render(
        screen([memberTeam, leaderTeam(1)], undefined, { teamId: '1', key: 'a' }),
      );
      await fireEvent.press(view.getByText('팀원팀'));
      expect(view.getByText('상세: 팀원팀')).toBeTruthy();

      // 같은 키면 다시 바꾸지 않아요 (사용자가 고른 팀을 지켜요)
      await view.rerender(
        screen([memberTeam, leaderTeam(1)], undefined, { teamId: '1', key: 'a' }),
      );
      expect(view.getByText('상세: 팀원팀')).toBeTruthy();

      await view.rerender(
        screen([memberTeam, leaderTeam(1)], undefined, { teamId: '1', key: 'b' }),
      );
      expect(view.getByText('상세: 팀장팀')).toBeTruthy();
    });

    it('clears a filter that hides the team', async () => {
      const view = await render(screen([memberTeam, leaderTeam(1)]));
      await fireEvent.press(view.getByLabelText('팀 필터, 현재 전체'));
      await fireEvent.press(view.getByText('지원 중인 팀'));
      expect(view.queryByText('상세: 팀장팀')).toBeNull();

      await view.rerender(
        screen([memberTeam, leaderTeam(1)], undefined, { teamId: '1', key: 'a' }),
      );

      expect(view.getByText('상세: 팀장팀')).toBeTruthy();
    });

    it('keeps the usual team for a team that is not in my list', async () => {
      const view = await render(
        screen([memberTeam, leaderTeam(1)], undefined, { teamId: '99', key: 'a' }),
      );

      expect(view.getByText('상세: 팀장팀')).toBeTruthy();
    });
  });

  it('keeps the status bar space outside the scroll so the iOS spinner is not hidden', async () => {
    const view = await render(screen([memberTeam]));
    const scroll = view.getByTestId('my-team-scroll');

    expect(StyleSheet.flatten(scroll.parent?.props.style)).toMatchObject({ paddingTop: 47 });
    expect(StyleSheet.flatten(scroll.props.contentContainerStyle).paddingTop).toBeUndefined();
    expect(scroll.props.refreshControl.props.progressViewOffset).toBeUndefined();
  });

  it('refreshes when pulled and tells when it fails', async () => {
    const onRefresh = jest.fn(async () => ({ isError: true }));
    const view = await render(screen([memberTeam], onRefresh));

    // 테스트 환경의 RefreshControl은 속성을 그리지 않아서, 스크롤에 넘긴 요소의 속성을 봐요
    const refreshControl = view.getByTestId('my-team-scroll').props.refreshControl;
    await act(async () => {
      refreshControl.props.onRefresh();
    });

    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(view.getByText('새로고침하지 못했어요.')).toBeTruthy();
  });
});

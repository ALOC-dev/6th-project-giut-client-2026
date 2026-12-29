import { fireEvent, render } from '@testing-library/react-native';

import type { ProfileSummary } from '@/api/profile';

import type { Scrap } from '../scrap';
import { ScrapSection, type ScrapListState, type ScrapSectionState } from '../ScrapSection';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const summary: ProfileSummary = {
  portfolioCount: 0,
  showcaseCount: 0,
  myTeamCount: 0,
  scrapCount: 45,
  competitionScrapCount: 30,
  teamScrapCount: 15,
  receivedProposalCount: 0,
  receivedRecommendationCount: 0,
  collaborationCount: 0,
};

const post = (contestId: string, deadline: string | null = '2099-01-01', saved = true): Scrap => ({
  kind: 'post',
  contestId,
  activityType: 'COMPETITION',
  title: `공모전 ${contestId}`,
  org: '서울특별시',
  deadline,
  saved,
});

const team = (teamId: string, saved = true): Scrap => ({
  kind: 'team',
  teamId,
  name: `팀 ${teamId}`,
  contestTitle: '데이터 공모전',
  memberCount: 2,
  capacity: 4,
  closed: false,
  saved,
});

const list = (overrides: Partial<ScrapListState> = {}): ScrapListState => ({
  items: [],
  status: 'ready',
  hasNextPage: false,
  loadingMore: false,
  loadMoreError: false,
  ...overrides,
});

const state = (overrides: Partial<ScrapSectionState> = {}): ScrapSectionState => ({
  kind: 'post',
  lists: { post: list({ items: [post('1')] }), team: list({ items: [team('7')] }) },
  onChangeKind: jest.fn(),
  onRetry: jest.fn(),
  onLoadMore: jest.fn(),
  onToggleSaved: jest.fn(),
  ...overrides,
});

const renderSection = (scrap: ScrapSectionState) =>
  render(<ScrapSection scrap={scrap} summary={summary} onPressScrap={jest.fn()} />);

describe('ScrapSection', () => {
  it('has only post and team tabs with the counts from the profile', async () => {
    const { getByText, queryByText } = await renderSection(state());

    expect(getByText('게시물 30')).toBeTruthy();
    expect(getByText('팀 15')).toBeTruthy();
    expect(queryByText(/^전체/)).toBeNull();
  });

  it('shows the list of the open tab and switches tabs', async () => {
    const onChangeKind = jest.fn();
    const { getByText, queryByText } = await renderSection(state({ onChangeKind }));

    expect(getByText('공모전 1')).toBeTruthy();
    expect(queryByText('팀 7')).toBeNull();

    await fireEvent.press(getByText('팀 15'));
    expect(onChangeKind).toHaveBeenCalledWith('team');
  });

  it('keeps an unsaved card in the list and leaves it out of the counts', async () => {
    const onToggleSaved = jest.fn();
    const unsaved = post('2', '2099-01-01', false);
    const { getByText, getByRole } = await renderSection(
      state({
        lists: {
          post: list({ items: [post('1'), unsaved] }),
          team: list({ items: [team('7', false)] }),
        },
        onToggleSaved,
      }),
    );

    // 게시물 1개, 팀 1개를 해제해서 45 - 2
    expect(getByText('게시물 29')).toBeTruthy();
    expect(getByText('팀 14')).toBeTruthy();
    expect(getByText('43')).toBeTruthy();
    expect(getByRole('button', { name: '공모전 1 스크랩 해제' })).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: '공모전 2 스크랩' }));
    expect(onToggleSaved).toHaveBeenCalledWith(unsaved);
  });

  it('shows 상시 for a contest without a deadline, and 마감 for a past one', async () => {
    const { getByRole } = await renderSection(
      state({
        lists: { post: list({ items: [post('1', null), post('2', '2020-01-01')] }), team: list() },
      }),
    );

    expect(
      getByRole('button', { name: '게시물 · 공모전, 공모전 1, 상시, 서울특별시' }),
    ).toBeTruthy();
    expect(
      getByRole('button', { name: '게시물 · 공모전, 공모전 2, 마감, 서울특별시' }),
    ).toBeTruthy();
  });

  it('shows loading, then an error with retry for the open tab', async () => {
    const onRetry = jest.fn();
    const { getByLabelText, rerender, getByRole } = await renderSection(
      state({ kind: 'team', lists: { post: list(), team: list({ status: 'loading' }) } }),
    );
    expect(getByLabelText('스크랩한 팀 불러오는 중')).toBeTruthy();

    await rerender(
      <ScrapSection
        scrap={state({
          kind: 'team',
          lists: { post: list(), team: list({ status: 'error' }) },
          onRetry,
        })}
        summary={summary}
        onPressScrap={jest.fn()}
      />,
    );
    await fireEvent.press(getByRole('button', { name: '스크랩한 팀 다시 불러오기' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('shows the empty message of the open tab', async () => {
    const { getByText } = await renderSection(
      state({ kind: 'team', lists: { post: list(), team: list() } }),
    );

    expect(getByText('아직 스크랩한 팀이 없어요')).toBeTruthy();
  });

  it('shows a spinner while loading more, and a retry button when it failed', async () => {
    const onLoadMore = jest.fn();
    const { getByLabelText, rerender, getByRole } = await renderSection(
      state({ lists: { post: list({ items: [post('1')], loadingMore: true }), team: list() } }),
    );
    expect(getByLabelText('스크랩 더 불러오는 중')).toBeTruthy();

    await rerender(
      <ScrapSection
        scrap={state({
          lists: { post: list({ items: [post('1')], loadMoreError: true }), team: list() },
          onLoadMore,
        })}
        summary={summary}
        onPressScrap={jest.fn()}
      />,
    );
    await fireEvent.press(getByRole('button', { name: '스크랩한 게시물 더 불러오기' }));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

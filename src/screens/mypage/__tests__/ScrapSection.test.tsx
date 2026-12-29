import { render } from '@testing-library/react-native';

import type { ProfileSummary } from '@/api/profile';

import type { Scrap } from '../scrap';
import { ScrapSection } from '../ScrapSection';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const summary: ProfileSummary = {
  portfolioCount: 0,
  showcaseCount: 0,
  myTeamCount: 0,
  scrapCount: 2,
  competitionScrapCount: 2,
  teamScrapCount: 0,
  receivedProposalCount: 0,
  receivedRecommendationCount: 0,
  collaborationCount: 0,
};

const post = (contestId: string, deadline: string | null): Scrap => ({
  kind: 'post',
  contestId,
  activityType: 'COMPETITION',
  title: `공모전 ${contestId}`,
  org: '서울특별시',
  deadline,
});

describe('ScrapSection', () => {
  it('shows 상시 for a contest without a deadline, and 마감 for a past one', async () => {
    const { getByRole } = await render(
      <ScrapSection
        scraps={[post('1', null), post('2', '2020-01-01')]}
        summary={summary}
        onPressScrap={jest.fn()}
      />,
    );

    expect(
      getByRole('button', { name: '게시물 · 공모전, 공모전 1, 상시, 서울특별시' }),
    ).toBeTruthy();
    expect(
      getByRole('button', { name: '게시물 · 공모전, 공모전 2, 마감, 서울특별시' }),
    ).toBeTruthy();
  });
});

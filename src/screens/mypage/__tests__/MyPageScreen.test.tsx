import { fireEvent, render } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { color } from '@/theme';

import { MyPageScreen } from '../MyPageScreen';
import type { ActivityHistory, Profile } from '../myProfile';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const summary = {
  portfolioCount: 0,
  showcaseCount: 0,
  myTeamCount: 0,
  scrapCount: 0,
  competitionScrapCount: 0,
  teamScrapCount: 0,
  receivedProposalCount: 0,
  receivedRecommendationCount: 0,
  collaborationCount: 0,
};

describe('MyPageScreen', () => {
  it('refreshes by pulling down with the blue spinner', async () => {
    const onRefresh = jest.fn();
    const { getByTestId } = await render(
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <MyPageScreen
          myProfile={{ profileCompleted: false, universityVerified: false, profile: null, summary }}
          portfolioItems={[]}
          portfolioStatus="ready"
          onRetryPortfolio={jest.fn()}
          activityHistories={[]}
          activityStatus="ready"
          onRetryActivity={jest.fn()}
          scraps={[]}
          onPressMenu={jest.fn()}
          onPressCreateProfile={jest.fn()}
          onPressEditProfile={jest.fn()}
          onPressEditPortfolio={jest.fn()}
          onPressPortfolio={jest.fn()}
          onPressAddActivity={jest.fn()}
          onPressActivity={jest.fn()}
          onPressScrap={jest.fn()}
          refreshing
          onRefresh={onRefresh}
        />
      </SafeAreaProvider>,
    );

    // 테스트 환경의 RefreshControl은 속성을 그리지 않아서, 스크롤에 넘긴 요소의 속성을 봐요
    const refreshControl = getByTestId('mypage-scroll').props.refreshControl;
    expect(refreshControl.props).toMatchObject({
      refreshing: true,
      tintColor: color.brand,
      colors: [color.brand],
    });
    refreshControl.props.onRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  describe('activity histories', () => {
    const history = (id: number, title: string): ActivityHistory => ({
      id,
      category: 'AWARD',
      categoryName: '수상',
      title,
      organization: '서울특별시',
      startMonth: '2025-03',
      endMonth: '2025-03',
    });

    const profile: Profile = {
      userId: 1,
      nickname: '기웃',
      departmentName: '컴퓨터공학과',
      grade: 3,
      primaryRoles: [],
      activityStatus: 'LOOKING_FOR_TEAM',
      profileImageUrl: null,
      bio: null,
      searchable: true,
      roles: [],
      tags: [],
      portfolioItems: [],
      // 마이페이지는 이 값이 아니라 활동 이력 목록 API를 써요
      activityHistories: [history(9, '프로필 응답의 이력')],
    };

    const renderWithActivity = (props: Partial<ComponentProps<typeof MyPageScreen>>) =>
      render(
        <SafeAreaProvider initialMetrics={SAFE_AREA}>
          <MyPageScreen
            myProfile={{ profileCompleted: true, universityVerified: true, profile, summary }}
            portfolioItems={[]}
            portfolioStatus="ready"
            onRetryPortfolio={jest.fn()}
            activityHistories={[]}
            activityStatus="ready"
            onRetryActivity={jest.fn()}
            scraps={[]}
            onPressMenu={jest.fn()}
            onPressCreateProfile={jest.fn()}
            onPressEditProfile={jest.fn()}
            onPressEditPortfolio={jest.fn()}
            onPressPortfolio={jest.fn()}
            onPressAddActivity={jest.fn()}
            onPressActivity={jest.fn()}
            onPressScrap={jest.fn()}
            refreshing={false}
            onRefresh={jest.fn()}
            {...props}
          />
        </SafeAreaProvider>,
      );

    it('shows the histories from the activity history list', async () => {
      const { getByText, queryByText } = await renderWithActivity({
        activityHistories: [history(1, '데이터 공모전 우수상')],
      });

      expect(getByText('데이터 공모전 우수상')).toBeTruthy();
      expect(queryByText('프로필 응답의 이력')).toBeNull();
    });

    it('shows only the category name on the badge, without the count', async () => {
      const { getByText, queryByText, getByLabelText } = await renderWithActivity({
        activityHistories: [history(1, '우수상'), history(2, '대상')],
      });

      expect(getByText('수상')).toBeTruthy();
      expect(queryByText('수상 2')).toBeNull();
      // 화면 읽기에서는 개수까지 읽어줘요
      expect(getByLabelText('수상 2개')).toBeTruthy();
    });

    it('opens each history in a category card, including the hidden ones', async () => {
      const onPressActivity = jest.fn();
      const third = history(3, '장려상');
      const { getByRole } = await renderWithActivity({
        activityHistories: [history(1, '우수상'), history(2, '대상'), third],
        onPressActivity,
      });

      await fireEvent.press(getByRole('button', { name: '수상 1개 더보기' }));
      await fireEvent.press(getByRole('button', { name: /^장려상,/ }));

      expect(onPressActivity).toHaveBeenCalledWith(third);
    });

    it('shows an add button instead of edit for activity histories', async () => {
      const onPressAddActivity = jest.fn();
      const { getByRole, queryByRole } = await renderWithActivity({ onPressAddActivity });

      expect(queryByRole('button', { name: '활동 이력 편집' })).toBeNull();
      await fireEvent.press(getByRole('button', { name: '활동 이력 추가' }));
      expect(onPressAddActivity).toHaveBeenCalledTimes(1);
      // 포트폴리오는 그대로 편집이에요
      expect(getByRole('button', { name: '포트폴리오 편집' })).toBeTruthy();
    });

    it('shows loading while the list is loading', async () => {
      const { getByLabelText } = await renderWithActivity({ activityStatus: 'loading' });

      expect(getByLabelText('활동 이력 불러오는 중')).toBeTruthy();
    });

    it('retries when the list fails', async () => {
      const onRetryActivity = jest.fn();
      const { getByText, getByRole } = await renderWithActivity({
        activityStatus: 'error',
        onRetryActivity,
      });

      expect(getByText('활동 이력을 불러오지 못했어요')).toBeTruthy();
      await fireEvent.press(getByRole('button', { name: '활동 이력 다시 불러오기' }));
      expect(onRetryActivity).toHaveBeenCalledTimes(1);
    });
  });
});

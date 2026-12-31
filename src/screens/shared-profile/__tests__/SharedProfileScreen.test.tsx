import { fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { SharedProfile } from '@/api/profile';
import { getPrimaryRoleKey } from '@/screens/mypage/myProfile';

import { toSharedProfileCard } from '../sharedProfile';
import { SharedProfileScreen, type SharedProfileState } from '../SharedProfileScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const profile: SharedProfile = {
  nickname: '김민재',
  universityVerified: true,
  profileImageUrl: null,
  activityStatus: 'LOOKING_FOR_TEAM',
  activityStatusName: '팀 찾는 중',
  primaryRoles: [{ code: 'DESIGN', name: '디자인' }],
  departmentName: '컴퓨터과학부',
  grade: 3,
  bio: '반가워요',
  skills: [{ id: 1, type: 'SKILL', name: 'Figma' }],
};

const onPressProfile = jest.fn();
const onClose = jest.fn();
const renderScreen = (state: SharedProfileState) =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <SharedProfileScreen
        state={state}
        openingProfile={false}
        onPressProfile={onPressProfile}
        onClose={onClose}
        toast={{ message: '', visible: false }}
      />
    </SafeAreaProvider>,
  );

beforeEach(() => jest.clearAllMocks());

describe('SharedProfileScreen', () => {
  it('프로필 카드를 보여주고, 응답에 없는 추천과 협업 수는 숨겨요', async () => {
    const { getByText, getByRole, queryByText } = await renderScreen({ status: 'ready', profile });

    expect(getByText('김민재')).toBeTruthy();
    expect(getByText('#디자인')).toBeTruthy();
    expect(getByText('Figma')).toBeTruthy();
    expect(queryByText(/추천/)).toBeNull();
    expect(queryByText(/협업/)).toBeNull();

    await fireEvent.press(getByRole('button', { name: '전체 프로필 보기' }));
    expect(onPressProfile).toHaveBeenCalledTimes(1);
  });

  it('로그인 전에는 로그인하기를 보여줘요', async () => {
    const onPressLogin = jest.fn();
    const { getByRole } = await renderScreen({ status: 'login', onPressLogin });

    await fireEvent.press(getByRole('button', { name: '로그인하기' }));
    expect(onPressLogin).toHaveBeenCalledTimes(1);
  });

  it('만료된 링크는 다시 시도 없이 안내해요', async () => {
    const { getByText, getByRole, queryByText } = await renderScreen({ status: 'gone' });

    expect(getByText('볼 수 없는 링크예요')).toBeTruthy();
    expect(queryByText('다시 시도')).toBeNull();
    await fireEvent.press(getByRole('button', { name: '닫기' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('불러오지 못했으면 다시 시도할 수 있어요', async () => {
    const onRetry = jest.fn();
    const { getByText } = await renderScreen({ status: 'error', onRetry });

    await fireEvent.press(getByText('다시 시도'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('toSharedProfileCard', () => {
  it('큰 역할로 프로필 색을 정해요', () => {
    expect(getPrimaryRoleKey(toSharedProfileCard(profile))).toBe('design');
  });

  it('역할과 기술이 null이면 빈 목록으로 바꿔요', () => {
    expect(toSharedProfileCard({ ...profile, primaryRoles: null, skills: null })).toMatchObject({
      primaryRoles: [],
      roles: [],
      tags: [],
    });
  });
});

import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { TeamDetail, UpdateTeamRequest } from '@/api/team';
import type { RoleOptions } from '@/screens/profile-edit/roles';

import { TeamEditScreen } from '../TeamEditScreen';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

// 나가기 확인은 화면 이동 라이브러리가 하는 일이라, 걸려 있는지만 확인해요
const mockPreventRemove = jest.fn();
const mockDisablePrevention = jest.fn();
jest.mock('expo-router', () => ({
  usePreventRemove: (prevent: boolean) => {
    mockPreventRemove(prevent);
    return mockDisablePrevention;
  },
}));

const ROLE_OPTIONS: RoleOptions = {
  dev: [
    { code: 'FRONTEND', name: '프론트엔드' },
    { code: 'BACKEND', name: '백엔드' },
  ],
  design: [{ code: 'UI_UX', name: 'UI/UX' }],
  plan: [{ code: 'PM', name: 'PM' }],
  mkt: [{ code: 'CONTENT', name: '콘텐츠' }],
};

const TEAM: TeamDetail = {
  teamId: 7,
  competitionId: 3,
  leaderUserId: 1,
  name: '기웃 서버팀',
  activityMode: 'HYBRID',
  maxMemberCount: 4,
  currentMemberCount: 2,
  status: 'RECRUITING',
  createdAt: '2026-12-01T00:00:00Z',
  scrapped: false,
  description: '함께 준비해요',
  weeklyMeetingCount: 2,
  meetingPlace: 'SEOUL',
  recruitments: [],
  applicationQuestions: [],
  leaderRoleCode: 'BACKEND',
  collaborationTools: ['DISCORD', 'NOTION'],
};

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderScreen = async (onSave = jest.fn<Promise<void>, [UpdateTeamRequest]>()) => {
  const onClose = jest.fn();
  const screen = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <TeamEditScreen team={TEAM} roleOptions={ROLE_OPTIONS} onClose={onClose} onSave={onSave} />
    </SafeAreaProvider>,
  );
  return { ...screen, onSave, onClose };
};

const saveButton = (screen: Awaited<ReturnType<typeof renderScreen>>) =>
  screen.getByLabelText('수정 완료');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('TeamEditScreen', () => {
  it('starts with the current team and nothing to save', async () => {
    const screen = await renderScreen();

    expect(screen.getByDisplayValue('기웃 서버팀')).toBeTruthy();
    expect(screen.getByDisplayValue('함께 준비해요')).toBeTruthy();
    // 글자 수는 스크린리더가 읽지 않는 글씨예요 (입력 칸이 최대 글자 수를 알려줘요)
    expect(screen.getByText('6/12', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText('백엔드').props.accessibilityState).toMatchObject({
      checked: true,
    });
    expect(saveButton(screen).props.accessibilityState).toMatchObject({ disabled: true });
    expect(mockPreventRemove).toHaveBeenLastCalledWith(false);
  });

  it('saves the change, then closes', async () => {
    const screen = await renderScreen(jest.fn().mockResolvedValue(undefined));

    await fireEvent.changeText(screen.getByLabelText('팀 이름'), '새 이름');
    await fireEvent.press(screen.getByLabelText('프론트엔드'));
    // 바꾼 뒤에는 나가기 전에 물어봐요
    expect(mockPreventRemove).toHaveBeenLastCalledWith(true);

    await act(async () => {
      fireEvent.press(saveButton(screen));
    });

    expect(screen.onSave).toHaveBeenCalledWith({
      name: '새 이름',
      description: '함께 준비해요',
      activityMode: 'HYBRID',
      maxMemberCount: 4,
      weeklyMeetingCount: 2,
      meetingPlace: 'SEOUL',
      collaborationTools: ['DISCORD', 'NOTION'],
      leaderRoleCode: 'FRONTEND',
    });
    expect(mockDisablePrevention).toHaveBeenCalled();
    expect(screen.onClose).toHaveBeenCalledTimes(1);
  });

  it('cannot save while something required is missing', async () => {
    const screen = await renderScreen();

    // 다른 큰 역할로 바꾸면 세부 역할을 다시 골라야 해요
    await fireEvent.press(screen.getByLabelText('디자인'));
    expect(saveButton(screen).props.accessibilityState).toMatchObject({ disabled: true });

    await fireEvent.press(screen.getByLabelText('UI/UX'));
    expect(saveButton(screen).props.accessibilityState).toMatchObject({ disabled: false });

    await fireEvent.changeText(screen.getByLabelText('팀 이름'), '팀');
    expect(saveButton(screen).props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('stays and tells when saving fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const screen = await renderScreen(jest.fn().mockRejectedValue(new Error('server')));

    await fireEvent.changeText(screen.getByLabelText('팀 이름'), '새 이름');
    await act(async () => {
      fireEvent.press(saveButton(screen));
    });

    expect(alert).toHaveBeenCalledWith('저장하지 못했어요', '잠시 후 다시 시도해 주세요');
    expect(screen.onClose).not.toHaveBeenCalled();
    expect(saveButton(screen).props.accessibilityState).toMatchObject({ disabled: false });
  });

  it('does not count typing back the original as a change', async () => {
    const screen = await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('팀 이름'), '새 이름');
    await fireEvent.changeText(screen.getByLabelText('팀 이름'), '기웃 서버팀');

    expect(saveButton(screen).props.accessibilityState).toMatchObject({ disabled: true });
  });
});

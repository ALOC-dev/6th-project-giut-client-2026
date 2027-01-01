import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { MyTeamDetail } from '../MyTeamDetail';
import type { Applicant, Team } from '../types';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('@/components/application', () => ({ ApplicationCard: () => null }));
// 카드 목록은 지원자 상세를 여는 버튼만 남겨요
jest.mock('../TeamCards', () => {
  const { Pressable } = jest.requireActual('react-native');
  return {
    ApplicantCards: ({ onOpen }: { onOpen: (index: number) => void }) => (
      <Pressable accessibilityRole="button" accessibilityLabel="열기" onPress={() => onOpen(0)} />
    ),
    MemberStrip: () => null,
    NoApplicants: () => null,
  };
});

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const TEAM = { id: '4', teamId: 4, kind: 'leader', name: '모아이' } as Team;
const APPLICANT = { id: '3', applicationId: 3, name: '이하은' } as Applicant;

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const pressAlert = (label: string) =>
  act(async () => {
    alertSpy.mock.calls
      .at(-1)?.[2]
      ?.find((button) => button.text === label)
      ?.onPress?.();
  });

const openApplicant = async () => {
  const onDecide = jest.fn(() => Promise.resolve());
  const view = await render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <MyTeamDetail
        team={TEAM}
        applicants={[APPLICANT]}
        onDecide={onDecide}
        showToast={jest.fn()}
      />
    </SafeAreaProvider>,
  );
  await fireEvent.press(view.getByRole('button', { name: '열기' }));
  return { ...view, onDecide };
};

beforeEach(() => alertSpy.mockClear());

describe('MyTeamDetail applicant decision', () => {
  it.each([
    ['팀원으로 수락하기', '이하은님을 팀원으로 받을까요?', '수락', 'accepted'],
    ['거절하기', '이하은님의 지원을 거절할까요?', '거절', 'rejected'],
  ])('asks before sending when %s is pressed', async (button, title, confirm, decision) => {
    const { getByRole, onDecide } = await openApplicant();

    await fireEvent.press(getByRole('button', { name: button }));
    expect(alertSpy).toHaveBeenCalledWith(
      title,
      expect.any(String),
      expect.any(Array),
      expect.any(Object),
    );
    expect(onDecide).not.toHaveBeenCalled();

    await pressAlert(confirm);
    expect(onDecide).toHaveBeenCalledWith(APPLICANT, decision);
  });

  it('opens only one confirmation at a time', async () => {
    const { getByRole, onDecide } = await openApplicant();

    await fireEvent.press(getByRole('button', { name: '팀원으로 수락하기' }));
    await fireEvent.press(getByRole('button', { name: '거절하기' }));
    expect(alertSpy).toHaveBeenCalledTimes(1);

    await pressAlert('취소');
    await fireEvent.press(getByRole('button', { name: '거절하기' }));
    expect(alertSpy).toHaveBeenCalledTimes(2);

    await pressAlert('거절');
    expect(onDecide).toHaveBeenCalledTimes(1);
    expect(onDecide).toHaveBeenCalledWith(APPLICANT, 'rejected');
  });

  it('does nothing when canceled', async () => {
    const { getByRole, onDecide } = await openApplicant();

    await fireEvent.press(getByRole('button', { name: '팀원으로 수락하기' }));
    await pressAlert('취소');

    expect(onDecide).not.toHaveBeenCalled();
    expect(getByRole('button', { name: '팀원으로 수락하기' })).toBeTruthy();
  });
});

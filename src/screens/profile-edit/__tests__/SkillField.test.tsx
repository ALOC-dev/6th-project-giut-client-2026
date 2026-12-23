import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';

import type { ProfileTag } from '@/screens/mypage';

import { SkillField } from '../SkillField';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const react: ProfileTag = { id: 3, type: 'SKILL', name: 'React' };
const docker: ProfileTag = { id: 20, type: 'SKILL', name: 'Docker' };

async function renderField(onCreate: (name: string) => Promise<ProfileTag | null>) {
  const onChange = jest.fn();
  const screen = await render(
    <SkillField options={[react]} value={[]} onChange={onChange} onCreate={onCreate} />,
  );

  // 직접 입력 칸을 열고 이름을 적어요
  await fireEvent.press(screen.getByLabelText('기술 스택 직접 입력'));
  return { ...screen, onChange };
}

async function typeAndAdd(screen: Awaited<ReturnType<typeof renderField>>, name: string) {
  await fireEvent.changeText(screen.getByLabelText('추가할 기술 이름'), name);
  await act(async () => {
    fireEvent.press(screen.getByLabelText('기술 스택 추가'));
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('SkillField adding a skill', () => {
  it('creates a new skill on the server and selects the returned tag', async () => {
    const onCreate = jest.fn().mockResolvedValue(docker);
    const screen = await renderField(onCreate);

    await typeAndAdd(screen, ' Docker ');

    expect(onCreate).toHaveBeenCalledWith('Docker');
    expect(screen.onChange).toHaveBeenCalledWith([docker]);
    expect(screen.getByLabelText('Docker')).toBeTruthy();
  });

  it('selects an existing skill without creating it again', async () => {
    const onCreate = jest.fn();
    const screen = await renderField(onCreate);

    await typeAndAdd(screen, 'react');

    expect(onCreate).not.toHaveBeenCalled();
    expect(screen.onChange).toHaveBeenCalledWith([react]);
  });

  it('keeps the typed name and shows an alert when creating fails', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onCreate = jest.fn().mockRejectedValue(new Error('server'));
    const screen = await renderField(onCreate);

    await typeAndAdd(screen, 'Docker');

    expect(alert).toHaveBeenCalledWith(
      '기술 스택을 추가하지 못했어요',
      '잠시 후 다시 시도해 주세요',
    );
    expect(screen.onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('추가할 기술 이름').props.value).toBe('Docker');
  });

  it('keeps the typed name without an error alert when nothing was created', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onCreate = jest.fn().mockResolvedValue(null);
    const screen = await renderField(onCreate);

    await typeAndAdd(screen, 'Docker');

    expect(alert).not.toHaveBeenCalled();
    expect(screen.onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('추가할 기술 이름').props.value).toBe('Docker');
  });

  it('disables cancel while the skill is being created', async () => {
    let resolveCreate: (skill: ProfileTag) => void = () => {};
    const onCreate = jest.fn(() => new Promise<ProfileTag>((resolve) => (resolveCreate = resolve)));
    const screen = await renderField(onCreate);

    await typeAndAdd(screen, 'Docker');
    // 등록 중에 취소를 눌러도 입력 칸이 닫히지 않아요
    await fireEvent.press(screen.getByLabelText('직접 입력 취소'));
    expect(screen.getByLabelText('추가할 기술 이름')).toBeTruthy();

    await act(async () => resolveCreate(docker));
    expect(screen.onChange).toHaveBeenCalledWith([docker]);
  });
});

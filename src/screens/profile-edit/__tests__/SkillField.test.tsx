import { fireEvent, render } from '@testing-library/react-native';

import type { ProfileTag } from '@/screens/mypage';

import { SkillField } from '../SkillField';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const react: ProfileTag = { id: 3, type: 'SKILL', name: 'React' };
const mySkill: ProfileTag = { id: 20, type: 'SKILL', name: '예전에 직접 입력한 기술' };

describe('SkillField', () => {
  it('picks only from the list, without a way to type a new skill', async () => {
    const onChange = jest.fn();
    const { getByRole, queryByText } = await render(
      <SkillField options={[react]} value={[]} onChange={onChange} />,
    );

    expect(queryByText('직접 입력')).toBeNull();
    await fireEvent.press(getByRole('checkbox', { name: 'React' }));
    expect(onChange).toHaveBeenCalledWith([react]);
  });

  it('keeps a saved skill that is not in the list, and can remove it', async () => {
    const onChange = jest.fn();
    const { getByRole } = await render(
      <SkillField options={[react]} value={[mySkill]} onChange={onChange} />,
    );

    const chip = getByRole('checkbox', { name: mySkill.name });
    expect(chip.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(chip);
    expect(onChange).toHaveBeenCalledWith([]);
  });
});

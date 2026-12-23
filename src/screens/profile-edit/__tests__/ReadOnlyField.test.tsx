import { render } from '@testing-library/react-native';

import { ReadOnlyField } from '../ReadOnlyField';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

describe('ReadOnlyField', () => {
  it('shows the value and reads it with its label', async () => {
    const { getByText, getByLabelText } = await render(
      <ReadOnlyField value="컴퓨터과학부" label="학과" />,
    );

    expect(getByText('컴퓨터과학부')).toBeTruthy();
    expect(getByLabelText('학과, 컴퓨터과학부')).toBeTruthy();
  });

  it('is not editable or pressable', async () => {
    const { queryByRole, queryByDisplayValue } = await render(
      <ReadOnlyField value="김민재" label="이름" />,
    );

    // 입력 칸이면 값이 입력값으로 잡히고, 버튼이면 button 역할이 있어요
    expect(queryByDisplayValue('김민재')).toBeNull();
    expect(queryByRole('button')).toBeNull();
  });
});

import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { EMPTY_HUB_FILTER, type HubFilter } from '../../types';
import { HubFilterSheet } from '../HubFilterSheet';

jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({
    visible,
    children,
    headerAction,
    footer,
  }: {
    visible: boolean;
    children: ReactNode;
    headerAction?: ReactNode;
    footer?: ReactNode;
  }) =>
    visible ? (
      <>
        {headerAction}
        {children}
        {footer}
      </>
    ) : null,
}));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const applied: HubFilter = {
  role: '디자인',
  depts: ['경영학부'],
  grades: ['2학년'],
  status: '팀 찾는 중',
  query: 'Figma',
};

describe('HubFilterSheet', () => {
  it('applies the reset right away so the hub filter button clears too', async () => {
    const onApply = jest.fn();
    const onClose = jest.fn();
    await render(
      <HubFilterSheet
        visible
        value={applied}
        departments={['경영학부']}
        onClose={onClose}
        onApply={onApply}
      />,
    );

    await fireEvent.press(screen.getByLabelText('필터 전체 초기화'));

    expect(onApply).toHaveBeenCalledWith({ ...EMPTY_HUB_FILTER, query: 'Figma' });
    // 시트는 열어 둬서 이어서 새 조건을 고를 수 있어요
    expect(onClose).not.toHaveBeenCalled();
  });
});

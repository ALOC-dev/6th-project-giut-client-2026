import { render } from '@testing-library/react-native';

import { ActivityHistorySection } from '../ActivityHistorySection';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const item = {
  id: 1,
  category: 'CLUB' as const,
  categoryName: '동아리',
  title: 'ALOC',
  organization: '학교',
  startMonth: '2024-03',
  endMonth: '2025-02',
};

describe('ActivityHistorySection', () => {
  it('cannot open histories when nothing handles the press (other profiles)', async () => {
    const { getByLabelText, queryByRole } = await render(
      <ActivityHistorySection items={[item]} emptyMessage="" />,
    );

    expect(getByLabelText('ALOC, 학교, 2024.03 – 2025.02')).toBeTruthy();
    expect(queryByRole('button', { name: /^ALOC,/ })).toBeNull();
  });
});

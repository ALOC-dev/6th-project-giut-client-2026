import { render } from '@testing-library/react-native';

import { TeamInfoSection } from '../TeamInfoSection';
import type { Team } from '../team';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const team = (overrides: Partial<Team> = {}): Team => ({
  id: '7',
  contestId: '3',
  name: '기웃팀',
  capacity: 4,
  closed: false,
  contestDeadline: '2099-01-01',
  members: [{ id: '1', name: '김민재', role: 'dev', position: '백엔드', isLeader: true }],
  recruitingRoles: [],
  description: '',
  operationMethod: 'online',
  activityFrequency: '주 1회',
  activityPlace: '상관 없음',
  cooperationTools: [],
  ...overrides,
});

describe('TeamInfoSection', () => {
  it('shows the contest deadline under the 공모전 마감 label', async () => {
    const { getByText, queryByText } = await render(<TeamInfoSection team={team()} />);

    expect(getByText(/^공모전 마감/)).toBeTruthy();
    expect(queryByText(/^모집 마감/)).toBeNull();
    expect(getByText(/^1\.1/)).toBeTruthy();
  });

  it('shows 상시 when the contest has no deadline', async () => {
    const { getByLabelText, getByText } = await render(
      <TeamInfoSection team={team({ contestDeadline: null })} />,
    );

    expect(getByText('상시')).toBeTruthy();
    expect(getByLabelText('공모전 마감 상시')).toBeTruthy();
  });

  it('shows the closed badge by the status, even with time and room left', async () => {
    const { getByText, queryByText, rerender } = await render(
      <TeamInfoSection team={team({ closed: true })} />,
    );
    expect(getByText('모집이 마감된 팀이에요')).toBeTruthy();

    await rerender(
      <TeamInfoSection team={team({ closed: false, contestDeadline: '2020-01-01' })} />,
    );
    expect(queryByText('모집이 마감된 팀이에요')).toBeNull();
  });

  it('shows a deleted contest instead of its title and deadline', async () => {
    const { getByText, getByLabelText, queryByText } = await render(
      <TeamInfoSection team={team()} contestTitle="기웃 해커톤" contestDeleted />,
    );

    expect(getByText('삭제된 공모전이에요')).toBeTruthy();
    expect(queryByText('기웃 해커톤')).toBeNull();
    expect(getByText('-')).toBeTruthy();
    expect(queryByText(/^1\.1/)).toBeNull();
    expect(getByLabelText('공모전 마감 정보 없음')).toBeTruthy();
  });
});

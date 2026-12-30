import { fireEvent, render } from '@testing-library/react-native';

import { TeamActivityFields } from '../TeamActivityFields';
import type { TeamActivityValue } from '../teamActivity';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const HYBRID: TeamActivityValue = {
  mode: '온·오프 혼합',
  meetings: 2,
  place: '서울 전체',
  tools: ['디스코드'],
};

const renderFields = async (value: TeamActivityValue) => {
  const onChange = jest.fn();
  const screen = await render(<TeamActivityFields value={value} onChange={onChange} />);
  return { ...screen, onChange };
};

describe('TeamActivityFields', () => {
  it('clears what the new activity mode does not use', async () => {
    const { getByText, onChange } = await renderFields(HYBRID);

    await fireEvent.press(getByText('온라인'));
    expect(onChange).toHaveBeenLastCalledWith({ mode: '온라인', place: null });

    await fireEvent.press(getByText('오프라인'));
    expect(onChange).toHaveBeenLastCalledWith({ mode: '오프라인', tools: [] });
  });

  it('adds and removes a tool', async () => {
    const { getByText, onChange } = await renderFields(HYBRID);

    await fireEvent.press(getByText('노션'));
    expect(onChange).toHaveBeenLastCalledWith({ tools: ['디스코드', '노션'] });

    await fireEvent.press(getByText('디스코드'));
    expect(onChange).toHaveBeenLastCalledWith({ tools: [] });
  });

  it('shows the place only for offline and the tools only for online', async () => {
    const online = await renderFields({ ...HYBRID, mode: '온라인', place: null });
    expect(online.queryByText('주로 만나는 곳')).toBeNull();
    expect(online.getByText('주로 쓰는 협업 도구')).toBeTruthy();
  });

  it('turns a meeting count off when it is pressed again', async () => {
    const { getByText, onChange } = await renderFields(HYBRID);

    await fireEvent.press(getByText('주 2회'));

    expect(onChange).toHaveBeenLastCalledWith({ meetings: 0 });
  });
});

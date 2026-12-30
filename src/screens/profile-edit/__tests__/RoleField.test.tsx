import { fireEvent, render } from '@testing-library/react-native';

import { RoleField } from '../RoleField';
import type { RoleOptions, RoleSelection } from '../roles';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const OPTIONS: RoleOptions = {
  dev: [
    { code: 'FRONTEND', name: '프론트엔드' },
    { code: 'BACKEND', name: '백엔드' },
  ],
  design: [{ code: 'UI_UX', name: 'UI/UX' }],
  plan: [{ code: 'PM', name: 'PM' }],
  mkt: [{ code: 'CONTENT', name: '콘텐츠' }],
};

const renderField = (value: RoleSelection, single: boolean) => {
  const onChange = jest.fn();
  return render(
    <RoleField options={OPTIONS} value={value} onChange={onChange} single={single} />,
  ).then((screen) => ({ ...screen, onChange }));
};

describe('RoleField with one role (single)', () => {
  const picked: RoleSelection = { primaryKeys: ['dev'], roles: ['BACKEND'] };

  it('swaps the detail role for the pressed one', async () => {
    const { getByLabelText, onChange } = await renderField(picked, true);

    await fireEvent.press(getByLabelText('프론트엔드'));

    expect(onChange).toHaveBeenCalledWith({ primaryKeys: ['dev'], roles: ['FRONTEND'] });
  });

  it('moves to another group and asks for its detail role again', async () => {
    const { getByLabelText, onChange } = await renderField(picked, true);

    await fireEvent.press(getByLabelText('디자인'));

    expect(onChange).toHaveBeenCalledWith({ primaryKeys: ['design'], roles: [] });
  });

  it('keeps the picked group when it is pressed again', async () => {
    const { getByLabelText, onChange } = await renderField(picked, true);

    await fireEvent.press(getByLabelText('개발'));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('reads the choices as radio buttons', async () => {
    const { getByLabelText } = await renderField(picked, true);

    expect(getByLabelText('개발').props.accessibilityRole).toBe('radio');
    expect(getByLabelText('백엔드').props.accessibilityRole).toBe('radio');
  });
});

describe('RoleField with several roles (profile edit)', () => {
  it('still adds detail roles and opens more groups', async () => {
    const { getByLabelText, onChange } = await renderField(
      { primaryKeys: ['dev'], roles: ['BACKEND'] },
      false,
    );

    await fireEvent.press(getByLabelText('프론트엔드'));
    expect(onChange).toHaveBeenLastCalledWith({
      primaryKeys: ['dev'],
      roles: ['BACKEND', 'FRONTEND'],
    });

    await fireEvent.press(getByLabelText('디자인'));
    expect(onChange).toHaveBeenLastCalledWith({
      primaryKeys: ['dev', 'design'],
      roles: ['BACKEND'],
    });
  });
});

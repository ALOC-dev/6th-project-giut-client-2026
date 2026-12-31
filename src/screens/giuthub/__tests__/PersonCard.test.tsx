import { fireEvent, render, screen } from '@testing-library/react-native';

import { PersonCard } from '../PersonCard';
import type { Person } from '../types';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const person: Person = {
  id: '7',
  name: '김민재',
  dept: '컴퓨터과학부',
  imageUrl: 'https://cdn.giut.store/profile/7.jpg',
  bio: '',
  tags: [],
  role: '디자인',
  positions: [],
  grade: null,
  status: null,
};

describe('PersonCard', () => {
  it('shows the registered profile photo', async () => {
    await render(<PersonCard person={person} />);

    expect(screen.getByTestId('person-card-photo').props.source).toEqual([
      expect.objectContaining({ uri: person.imageUrl }),
    ]);
  });

  it('draws the default figure without a photo', async () => {
    await render(<PersonCard person={{ ...person, imageUrl: null }} />);

    expect(screen.queryByTestId('person-card-photo')).toBeNull();
  });

  it('falls back to the default figure when the photo fails to load', async () => {
    await render(<PersonCard person={person} />);

    await fireEvent(screen.getByTestId('person-card-photo'), 'error', {
      nativeEvent: { error: 'not found' },
    });

    expect(screen.queryByTestId('person-card-photo')).toBeNull();
  });

  it('reads the role, and leaves it out when the profile has none', async () => {
    const view = await render(<PersonCard person={person} onPress={jest.fn()} />);
    expect(screen.getByLabelText('김민재, 컴퓨터과학부, 디자인')).toBeTruthy();

    await view.rerender(<PersonCard person={{ ...person, role: null }} onPress={jest.fn()} />);
    expect(screen.getByLabelText('김민재, 컴퓨터과학부')).toBeTruthy();
  });
});

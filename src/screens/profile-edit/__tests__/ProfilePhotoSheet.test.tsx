import { fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ProfilePhotoSheet } from '../ProfilePhotoSheet';

// 실제 바텀시트는 제스처 라이브러리를 써서, 테스트에서는 열렸을 때 내용만 보여줘요
jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({ visible, children }: { visible: boolean; children: ReactNode }) =>
    visible ? children : null,
}));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

describe('ProfilePhotoSheet', () => {
  it('shows both choices when there is a photo', async () => {
    const onPressAlbum = jest.fn();
    const onPressDefault = jest.fn();
    const { getByRole } = await render(
      <ProfilePhotoSheet
        visible
        onClose={jest.fn()}
        onPressAlbum={onPressAlbum}
        onPressDefault={onPressDefault}
      />,
    );

    await fireEvent.press(getByRole('button', { name: '앨범에서 선택' }));
    await fireEvent.press(getByRole('button', { name: '기본 이미지로 변경' }));

    expect(onPressAlbum).toHaveBeenCalledTimes(1);
    expect(onPressDefault).toHaveBeenCalledTimes(1);
  });

  it('hides the default image choice when there is no photo', async () => {
    const { queryByRole, getByRole } = await render(
      <ProfilePhotoSheet visible onClose={jest.fn()} onPressAlbum={jest.fn()} />,
    );

    expect(getByRole('button', { name: '앨범에서 선택' })).toBeTruthy();
    expect(queryByRole('button', { name: '기본 이미지로 변경' })).toBeNull();
  });
});

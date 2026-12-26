import { fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';

import { pickProfilePhoto } from '../pickPhoto';
import { ProfilePhotoSheet } from '../ProfilePhotoSheet';

// 실제 바텀시트는 제스처 라이브러리를 써서, 테스트에서는 열렸을 때 내용만 보여줘요
jest.mock('@/components/ui/BottomSheet', () => ({
  BottomSheet: ({ visible, children }: { visible: boolean; children: ReactNode }) =>
    visible ? children : null,
}));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
// 사진 선택 화면은 네이티브라서 고른 결과만 흉내 내요
jest.mock('../pickPhoto', () => ({ pickProfilePhoto: jest.fn() }));

const mockedPick = pickProfilePhoto as jest.Mock;

function renderSheet(withDefault = true) {
  const handlers = { onClose: jest.fn(), onPick: jest.fn(), onPressDefault: jest.fn() };
  const result = render(
    <ProfilePhotoSheet
      visible
      onClose={handlers.onClose}
      onPick={handlers.onPick}
      onPressDefault={withDefault ? handlers.onPressDefault : undefined}
    />,
  );
  return { ...handlers, result };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ProfilePhotoSheet', () => {
  it('opens the album over the menu, then closes the menu with the picked photo', async () => {
    mockedPick.mockResolvedValue('file:///photos/picked.jpg');
    const { result, onPick, onClose } = renderSheet();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '앨범에서 선택' }));

    expect(onPick).toHaveBeenCalledWith('file:///photos/picked.jpg');
    // 고른 다음에 메뉴를 닫아요 (닫고 나서 앨범을 열면 iOS에서 무시돼요)
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mockedPick.mock.invocationCallOrder[0]).toBeLessThan(
      onClose.mock.invocationCallOrder[0],
    );
  });

  it('closes the menu without a photo when the album is cancelled', async () => {
    mockedPick.mockResolvedValue(null);
    const { result, onPick, onClose } = renderSheet();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '앨범에서 선택' }));

    expect(onPick).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('tells when the album cannot be opened', async () => {
    mockedPick.mockRejectedValue(new Error('native'));
    const { result, onClose } = renderSheet();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '앨범에서 선택' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      '사진을 불러오지 못했어요',
      '잠시 후 다시 시도해 주세요',
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('changes to the default image and closes the menu', async () => {
    const { result, onPressDefault, onClose } = renderSheet();
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '기본 이미지로 변경' }));

    expect(onPressDefault).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('hides the default image choice when there is no photo', async () => {
    const { result } = renderSheet(false);
    const { getByRole, queryByRole } = await result;

    expect(getByRole('button', { name: '앨범에서 선택' })).toBeTruthy();
    expect(queryByRole('button', { name: '기본 이미지로 변경' })).toBeNull();
  });
});

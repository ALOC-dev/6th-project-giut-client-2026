import { act, renderHook } from '@testing-library/react-native';
import { AxiosError, type AxiosResponse } from 'axios';
import { Share } from 'react-native';

import { getShareProfileErrorMessage, useShareProfile } from '../useShareProfile';

let mockFocused = true;
jest.mock('expo-router', () => ({
  useNavigation: () => ({ isFocused: () => mockFocused }),
}));
const mockCreateLink = jest.fn();
const mockUseCreateLink = jest.fn((_userId?: number) => ({ mutateAsync: mockCreateLink }));
jest.mock('@/api/profile', () => ({
  useCreateProfileShareLink: (userId?: number) => mockUseCreateLink(userId),
}));

const shareSpy = jest.spyOn(Share, 'share');

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = true;
  mockCreateLink.mockResolvedValue({ token: 'abc' });
  shareSpy.mockResolvedValue({ action: 'sharedAction', activityType: undefined });
});

describe('useShareProfile', () => {
  it('발급받은 링크를 문구와 함께 공유해요', async () => {
    const { result } = await renderHook(() => useShareProfile(7));
    await act(() => result.current('김기웃'));

    expect(mockUseCreateLink).toHaveBeenCalledWith(7);
    expect(shareSpy).toHaveBeenCalledWith({
      message: '김기웃님의 기웃 프로필\nhttps://invite.dev.giut.store/profiles/share#token=abc',
    });
  });

  it('발급하는 동안 다시 눌러도 한 번만 발급해요', async () => {
    const { result } = await renderHook(() => useShareProfile());
    await act(async () => {
      await Promise.all([result.current('김기웃'), result.current('김기웃')]);
    });

    expect(mockCreateLink).toHaveBeenCalledTimes(1);
    expect(shareSpy).toHaveBeenCalledTimes(1);
  });

  it('발급에 실패하면 공유 창을 열지 않고 던지고, 다시 누를 수 있어요', async () => {
    mockCreateLink.mockRejectedValueOnce(new Error('network'));
    const { result } = await renderHook(() => useShareProfile());

    await act(() => expect(result.current('김기웃')).rejects.toThrow('network'));
    expect(shareSpy).not.toHaveBeenCalled();

    await act(() => result.current('김기웃'));
    expect(shareSpy).toHaveBeenCalledTimes(1);
  });

  it('기다리는 사이 화면을 떠났으면 공유 창을 열지 않아요', async () => {
    const { result } = await renderHook(() => useShareProfile());
    mockFocused = false;
    await act(() => result.current('김기웃'));

    expect(shareSpy).not.toHaveBeenCalled();
  });
});

describe('getShareProfileErrorMessage', () => {
  const httpError = (status: number) =>
    new AxiosError('fail', undefined, undefined, undefined, { status } as AxiosResponse);

  it('공유할 수 없는 프로필과 그 밖의 실패를 나눠 안내해요', () => {
    expect(getShareProfileErrorMessage(httpError(403))).toBe('공유할 수 없는 프로필이에요');
    expect(getShareProfileErrorMessage(httpError(404))).toBe('공유할 수 없는 프로필이에요');
    expect(getShareProfileErrorMessage(httpError(500))).toBe('공유 링크를 만들지 못했어요');
    expect(getShareProfileErrorMessage(new Error('network'))).toBe('공유 링크를 만들지 못했어요');
  });
});

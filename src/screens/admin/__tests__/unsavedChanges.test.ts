import { renderHook } from '@testing-library/react-native';

import {
  UNSAVED_LEAVE_MESSAGE,
  confirmLeaveUnsaved,
  useUnsavedChangesGuard,
} from '../unsavedChanges';

type Listener = (event: { preventDefault: () => void; returnValue?: unknown }) => void;

// 테스트 환경에는 브라우저 창이 없어서 필요한 것만 만들어요
const listeners = new Map<string, Listener>();
const browser = {
  confirm: jest.fn(() => false),
  addEventListener: jest.fn((type: string, listener: Listener) => listeners.set(type, listener)),
  removeEventListener: jest.fn((type: string) => listeners.delete(type)),
};
const originalWindow = (globalThis as { window?: unknown }).window;

beforeEach(() => {
  jest.clearAllMocks();
  listeners.clear();
  (globalThis as { window?: unknown }).window = browser;
});

afterAll(() => {
  (globalThis as { window?: unknown }).window = originalWindow;
});

describe('unsavedChanges', () => {
  it('바뀐 내용이 없으면 묻지 않고 나가요', async () => {
    await renderHook(() => useUnsavedChangesGuard(false));

    expect(confirmLeaveUnsaved()).toBe(true);
    expect(browser.confirm).not.toHaveBeenCalled();
    expect(listeners.has('beforeunload')).toBe(false);
  });

  it('바뀐 내용이 있으면 나가기 전에 묻고, 고른 대로 따라요', async () => {
    await renderHook(() => useUnsavedChangesGuard(true));

    browser.confirm.mockReturnValueOnce(false);
    expect(confirmLeaveUnsaved()).toBe(false);
    browser.confirm.mockReturnValueOnce(true);
    expect(confirmLeaveUnsaved()).toBe(true);
    expect(browser.confirm).toHaveBeenCalledWith(UNSAVED_LEAVE_MESSAGE);
  });

  it('새로고침·탭 닫기도 브라우저 확인 창으로 막아요', async () => {
    await renderHook(() => useUnsavedChangesGuard(true));

    const event = { preventDefault: jest.fn(), returnValue: undefined as unknown };
    listeners.get('beforeunload')?.(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(event.returnValue).toBe('');
  });

  it('화면이 사라지면 더 묻지 않아요', async () => {
    const view = await renderHook(() => useUnsavedChangesGuard(true));
    await view.unmount();

    expect(confirmLeaveUnsaved()).toBe(true);
    expect(browser.confirm).not.toHaveBeenCalled();
    expect(listeners.has('beforeunload')).toBe(false);
  });
});
